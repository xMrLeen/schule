import { baueIndex, suche, gefunden, zeigbar, auszug, web, woerter } from '../../../kern/suche.mjs';
import { render } from '../../../kern/markdown.mjs';

type Quelle = { titel: string; ort?: string; url: string; text?: string };
const dialog = document.getElementById('fragen') as HTMLDialogElement;
const verlauf = dialog.querySelector('.verlauf') as HTMLElement, feld = dialog.querySelector('input')!, form = dialog.querySelector('form')!;
const CHAT = dialog.dataset.chat;
let index: ReturnType<typeof baueIndex> | undefined, laeuft: AbortController | undefined;
const gespraech: { rolle: 'ich' | 'ki'; text: string }[] = [];

const holeIndex = async () => (index ??= baueIndex(await fetch(dialog.dataset.index!).then((r) => { if (!r.ok) throw new Error('Index'); return r.json(); })));
const el = (tag: string, klasse = '', text = '') => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text) e.textContent = text; return e; };
const unten = () => { verlauf.scrollTop = verlauf.scrollHeight; };

function link(q: Quelle, n?: number) {
  const a = el('a') as HTMLAnchorElement; a.href = /^(https:|\/)/.test(q.url) ? q.url : '#';
  if (n) a.append(el('span', 'nr', String(n)));
  const s = el('span'); s.append(el('b', '', q.titel)); if (q.ort) s.append(el('small', '', q.ort)); a.append(s);
  a.addEventListener('click', () => dialog.close());
  return a;
}
function stufe(kasten: HTMLElement, wo: 'unterlagen' | 'web') {
  kasten.querySelector('.stufe')?.remove();
  kasten.prepend(el('p', 'stufe ' + wo, wo === 'web' ? 'Steht nicht in meinen Unterlagen. Aus dem Web:' : 'Aus meinen Unterlagen'));
}

/** Mit Sprachmodell: der Worker sucht in denselben Unterlagen und schreibt die Antwort Stück für Stück. */
async function mitModell(frage: string, kasten: HTMLElement, signal: AbortSignal) {
  const r = await fetch(CHAT!, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ frage, verlauf: gespraech.slice(-6) }), signal });
  if (r.status === 429) throw Object.assign(new Error('Zu viele Fragen auf einmal. Warte eine Minute.'), { zeigen: true });
  if (!r.ok || !r.body) throw new Error('Worker ' + r.status);
  const leser = r.body.pipeThrough(new TextDecoderStream()).getReader(), text = el('div', 'inhalt');
  let rest = '', antwort = '', quellen: Quelle[] = [], fertig = false;
  const zeig = () => { text.innerHTML = render(antwort).html; text.querySelectorAll('p,li').forEach((p) => { p.innerHTML = p.innerHTML.replace(/\[(\d+)\]/g, (g, n) => (quellen[+n - 1] ? `<sup class="qv">${+n}</sup>` : g)); }); };
  for (;;) {
    const { done, value } = await leser.read(); if (done) break;
    rest += value; const zeilen = rest.split('\n'); rest = zeilen.pop()!;
    for (const z of zeilen.filter(Boolean)) {
      const m = JSON.parse(z);
      if (m.typ === 'stufe') { stufe(kasten, m.stufe); quellen = m.quellen || []; antwort = ''; kasten.querySelector('.warten')?.remove(); kasten.append(text); }
      if (m.typ === 'text') { antwort += m.text; zeig(); unten(); }
      if (m.typ === 'quellen') quellen = m.quellen;
      if (m.typ === 'fehler') throw new Error(m.text);
      if (m.typ === 'ende') fertig = true;
    }
  }
  if (!fertig || !antwort.trim()) throw new Error('abgebrochen');
  zeig();
  if (quellen.length) { const l = el('div', 'belege'); quellen.forEach((q, i) => l.append(link(q, i + 1))); kasten.append(l); }
  gespraech.push({ rolle: 'ich', text: frage }, { rolle: 'ki', text: antwort });
}

/** Ohne Sprachmodell: die passenden Stellen selbst, wörtlich, mit Link. */
async function ausUnterlagen(frage: string, kasten: HTMLElement) {
  const ix = await holeIndex(), treffer = suche(ix, frage, { anzahl: 8 });
  if (gefunden(treffer)) {
    stufe(kasten, 'unterlagen');
    zeigbar(treffer).forEach((t) => { const d = el('div', 'stelle'); d.append(link(t as Quelle), el('p', '', auszug(ix, frage, t.text))); kasten.append(d); });
    return;
  }
  let netz: Quelle[] = [];
  try { netz = await web(frage); } catch { /* unten gesagt */ }
  if (netz.length) {
    stufe(kasten, 'web');
    netz.filter((t, i) => i === 0 || woerter(t.titel).some((w) => woerter(frage).includes(w))).slice(0, 2).forEach((t) => { const d = el('div', 'stelle'); d.append(link({ ...t, ort: 'Wikipedia' }), el('p', '', t.text!.length > 420 ? t.text!.slice(0, 420).replace(/\s+\S*$/, ' …') : t.text!)); kasten.append(d); });
  } else kasten.append(el('p', '', 'Dazu steht nichts in meinen Unterlagen, und im Web fand ich auch nichts Passendes. Versuch es mit einem Fachbegriff.'));
  if (treffer.length) { const l = el('div', 'belege'); l.append(el('p', '', 'Am nächsten kommt in meinen Unterlagen:')); treffer.slice(0, 2).forEach((t) => l.append(link(t as Quelle))); kasten.append(l); }
}

async function frage(text: string) {
  laeuft?.abort(); const ab = (laeuft = new AbortController());
  verlauf.querySelector('.leerlauf')?.remove();
  verlauf.append(el('p', 'ich', text));
  const kasten = el('div', 'antwort'); kasten.append(el('p', 'warten', 'Ich suche in den Unterlagen …')); verlauf.append(kasten); unten();
  try {
    if (CHAT) {
      try { await mitModell(text, kasten, ab.signal); return; }
      catch (e: any) { if (ab.signal.aborted) { kasten.remove(); return; } if (e.zeigen) { kasten.replaceChildren(el('p', '', e.message)); return; } console.warn('Chat ohne Sprachmodell:', e); kasten.replaceChildren(); }
    }
    await ausUnterlagen(text, kasten);
  } catch { kasten.append(el('p', '', 'Die Unterlagen liessen sich nicht laden. Prüf die Verbindung und frag noch einmal.')); }
  finally { kasten.querySelector('.warten')?.remove(); if (kasten.offsetHeight > verlauf.clientHeight - 90) verlauf.scrollTop += kasten.previousElementSibling!.getBoundingClientRect().top - verlauf.getBoundingClientRect().top - 8; else unten(); }
}

form.addEventListener('submit', (e) => { e.preventDefault(); const t = feld.value.trim(); if (t) { feld.value = ''; frage(t); } });
dialog.querySelectorAll('[data-beispiel]').forEach((b) => b.addEventListener('click', () => { feld.focus(); frage(b.textContent!); }));
dialog.querySelector('[data-schliessen]')!.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

export function oeffne() { if (!dialog.open) dialog.showModal(); feld.focus(); if (!CHAT) holeIndex().catch(() => {}); }
