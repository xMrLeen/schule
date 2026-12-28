import { baueIndex, suche, gefunden, zeigbar, auszug, web, woerter } from '../../../kern/suche.mjs';

type Quelle = { titel: string; ort?: string; url: string; text?: string };
const dialog = document.getElementById('fragen') as HTMLDialogElement;
const verlauf = dialog.querySelector('.verlauf') as HTMLElement, feld = dialog.querySelector('input')!, form = dialog.querySelector('form')!;
let index: ReturnType<typeof baueIndex> | undefined;

const holeIndex = async () => (index ??= baueIndex(await fetch(dialog.dataset.index!).then((r) => { if (!r.ok) throw new Error('Index'); return r.json(); })));
const el = (tag: string, klasse = '', text = '') => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text) e.textContent = text; return e; };
const unten = () => { verlauf.scrollTop = verlauf.scrollHeight; };

function link(q: Quelle) {
  const a = el('a') as HTMLAnchorElement; a.href = /^(https:|\/)/.test(q.url) ? q.url : '#';
  const s = el('span'); s.append(el('b', '', q.titel)); if (q.ort) s.append(el('small', '', q.ort)); a.append(s);
  a.addEventListener('click', () => dialog.close());
  return a;
}
function stufe(kasten: HTMLElement, wo: 'unterlagen' | 'web') {
  kasten.querySelector('.stufe')?.remove();
  kasten.prepend(el('p', 'stufe ' + wo, wo === 'web' ? 'Steht nicht in meinen Unterlagen. Aus dem Web:' : 'Aus meinen Unterlagen'));
}

/** Die passenden Stellen selbst, wörtlich, mit Link. */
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
  verlauf.querySelector('.leerlauf')?.remove();
  verlauf.append(el('p', 'ich', text));
  const kasten = el('div', 'antwort'); kasten.append(el('p', 'warten', 'Ich suche in den Unterlagen …')); verlauf.append(kasten); unten();
  try {
    await ausUnterlagen(text, kasten);
  } catch { kasten.append(el('p', '', 'Die Unterlagen liessen sich nicht laden. Prüf die Verbindung und frag noch einmal.')); }
  finally { kasten.querySelector('.warten')?.remove(); if (kasten.offsetHeight > verlauf.clientHeight - 90) verlauf.scrollTop += kasten.previousElementSibling!.getBoundingClientRect().top - verlauf.getBoundingClientRect().top - 8; else unten(); }
}

form.addEventListener('submit', (e) => { e.preventDefault(); const t = feld.value.trim(); if (t) { feld.value = ''; frage(t); } });
dialog.querySelectorAll('[data-beispiel]').forEach((b) => b.addEventListener('click', () => { feld.focus(); frage(b.textContent!); }));
dialog.querySelector('[data-schliessen]')!.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

export function oeffne() { if (!dialog.open) dialog.showModal(); feld.focus(); holeIndex().catch(() => {}); }
