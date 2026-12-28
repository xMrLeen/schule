// Suche über Kapitel, Quiz und alle Unterlagen, auch die privaten. Alles bleibt auf diesem PC.
import { baueIndex, suche, auszug } from '../../kern/suche.mjs';
import { abschnitte } from '../../kern/markdown.mjs';
import { dateiText } from '../../kern/auszug-datei.mjs';
import { S, h, icon, module, modul, kapitel, quiz, ruf, sicher, zwei, dialog } from './basis.js';

let pdf; const pdfjs = () => (pdf ||= import('/pdf.js').then((p) => { p.GlobalWorkerOptions.workerSrc = '/pdf.worker.js'; return p; }));
// gelesene Texte merken, damit der zweite Start nicht alle PDFs nochmals öffnet
const lager = new Promise((ja) => { const a = indexedDB.open('unterlagen', 1); a.onupgradeneeded = () => a.result.createObjectStore('text'); a.onsuccess = () => ja(a.result); a.onerror = () => ja(null); });
const db = async (art, tun) => { const l = await lager; if (!l) return; return new Promise((ja) => { const r = tun(l.transaction('text', art).objectStore('text')); r.onsuccess = () => ja(r.result); r.onerror = () => ja(); }); };

export async function dateiSeiten(pfad) {
  const d = S.dateien.get(pfad), marke = `${S.lage.repo}|${pfad}|${d?.groesse}|${d?.zeit}`, da = await db('readonly', (s) => s.get(marke)); if (da) return da;
  const a = await fetch('/repo/' + pfad.split('/').map(encodeURIComponent).join('/')); if (!a.ok) throw new Error('Die Datei liess sich nicht lesen.');
  const seiten = await dateiText(pfad, new Uint8Array(await a.arrayBuffer()), /\.pdf$/i.test(pfad) ? await pdfjs() : null);
  await db('readwrite', (s) => s.put(seiten, marke)); return seiten;
}

const LESBAR = /\.(pdf|pptx|docx|txt|md)$/i;
let gebaut = null, stempel = '';
async function index(fortschritt) {
  const neu = [...S.dateien].map(([p, d]) => p + d.zeit + (d.text?.length ?? '')).join(); if (gebaut && neu === stempel) return gebaut;
  const E = [];
  for (const m of module()) {
    const M = modul(m);
    M.kapitel.forEach((s, i) => { const k = kapitel(m, s); if (!k) return; const ort = `${M.nummer} · ${zwei(i + 1)} ${k.kopf.titel}`; abschnitte(k.text).forEach((a) => E.push({ art: 'kapitel', ort, titel: a.titel || k.kopf.titel, text: a.text, ziel: { art: 'kapitel', modul: m, slug: s, anker: a.id } })); });
    quiz(m).fragen.forEach((f, i) => E.push({ art: 'quiz', ort: `${M.nummer} · Quiz`, titel: f.frage || '', text: [...(f.antworten || f.loesung || []), f.erklaerung || ''].join('\n'), ziel: { art: 'quiz', modul: m, frage: i } }));
  }
  const D = [...S.dateien.keys()].filter((p) => LESBAR.test(p) && (p.startsWith('privat/') || p.includes('/quellen/')));
  for (const [i, p] of D.entries()) {
    fortschritt?.(i, D.length);
    try { for (const s of await dateiSeiten(p)) E.push({ art: 'quelle', ort: `${p.split('/')[1].toUpperCase()} · ${p.startsWith('privat/') ? 'nur auf diesem PC' : 'öffentliche Quelle'}`, titel: `${p.split('/').pop()}, Seite ${s.seite}`, text: s.text, datei: p }); } catch (e) { console.warn('nicht lesbar:', p, e.message); }
  }
  stempel = neu; return (gebaut = baueIndex(E));
}

export function suchfenster(gehe) {
  if (document.querySelector('dialog')) return;
  let treffer = [], wahl = 0, ix;
  dialog('', (d) => {
    const liste = h('div.treffer', { role: 'listbox', id: 'treffer' }), stand = h('p.such-stand', 'Lese Unterlagen …');
    const ein = h('input', { type: 'text', autofocus: true, placeholder: 'In Kapiteln, Quiz und allen Unterlagen suchen', 'aria-label': 'Suche', role: 'combobox', 'aria-controls': 'treffer', 'aria-expanded': 'true', spellcheck: false, oninput: () => such() });
    const nimm = (t) => { d.ende(null); if (t.ziel) gehe(t.ziel); else sicher(ruf)('oeffne', { pfad: t.datei }); };
    const zeig = () => { [...liste.children].forEach((k, i) => k.setAttribute('aria-selected', i === wahl)); liste.children[wahl]?.scrollIntoView({ block: 'nearest' }); };
    const such = () => {
      if (!ix) return; const q = ein.value.trim(); wahl = 0; treffer = q ? suche(ix, q, { anzahl: 12 }) : [];
      stand.textContent = q && !treffer.length ? 'Nichts gefunden. Versuch ein anderes Wort.' : q ? '' : `${ix.docs.length} Stellen durchsuchbar. Unterlagen auf diesem PC verlassen ihn nicht.`; stand.hidden = !stand.textContent;
      liste.replaceChildren(...treffer.map((t) => h('button', { type: 'button', role: 'option', tabIndex: -1, onclick: () => nimm(t) }, icon(t.art === 'kapitel' ? 'stift' : t.art === 'quiz' ? 'quiz' : 'quelle'), h('span', h('b', t.titel), h('span', auszug(ix, q, t.text, 170)), h('small', t.ort))))); zeig();
    };
    ein.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (treffer.length) { wahl = (wahl + (e.key === 'ArrowDown' ? 1 : -1) + treffer.length) % treffer.length; zeig(); } } else if (e.key === 'Enter') { e.preventDefault(); if (treffer[wahl]) nimm(treffer[wahl]); } });
    index((i, n) => { stand.textContent = `Lese Unterlagen … ${i + 1} von ${n}`; }).then((x) => { ix = x; such(); });
    return h('div', h('div.such-feld', icon('suche'), ein), stand, liste);
  }, [], { breit: true, klasse: 'such-dialog' });
}
