// Chat mit Claude Code, das im Hintergrund in diesem Ordner läuft. Man sieht jeden Schritt: was es liest, sucht und ändert.
import { S, h, ruf, icon, nurIcon, knopf, laden, melde, hoere, module, modul, kapitel, schreibe, fehler, meldung, sicher } from './basis.js';
import { render } from '../../kern/markdown.mjs';

let feldText, verlauf, los, kasten, sitzung = null, lauf = null, gehe, sichern;

const kurz = (p) => (p || '').replace(/\\/g, '/').replace(new RegExp('^' + (S.lage.repo || '').replace(/\\/g, '/').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/?', 'i'), '');
function benenne(p) {
  const m = /^inhalt\/([^/]+)\/(.+)$/.exec(p); if (!m) return p.replace(/^privat\/[^/]+\//, '');
  const M = modul(m[1]).nummer, s = m[2].replace(/\.md$/, '');
  return M + ' ' + (m[2] === 'quiz.json' ? 'Quiz' : m[2] === 'modul.json' ? 'Angaben' : m[2].endsWith('.md') ? kapitel(m[1], s)?.kopf.titel || s : m[2]);
}
const TUN = {
  Read: ['quelle', (e) => 'Liest ' + benenne(kurz(e.file_path))], Glob: ['suche', () => 'Schaut, welche Dateien es gibt'], Grep: ['suche', (e) => `Sucht «${e.pattern || ''}» in den Kapiteln`],
  Edit: ['stift', (e) => 'Ändert ' + benenne(kurz(e.file_path))], Write: ['stift', (e) => 'Schreibt ' + benenne(kurz(e.file_path))],
  WebSearch: ['web', (e) => `Sucht im Web nach «${e.query || ''}»`], WebFetch: ['web', (e) => { try { return 'Liest ' + new URL(e.url).hostname.replace(/^www\./, ''); } catch { return 'Liest eine Webseite'; } }],
};
const unten = () => { verlauf.scrollTop = verlauf.scrollHeight; };
const nahe = () => verlauf.scrollHeight - verlauf.scrollTop - verlauf.clientHeight < 90;

function schritt(b) {
  const [ic, text] = TUN[b.name] || ['mehr', () => b.name];
  const z = h('li', { 'data-id': b.id }, icon(ic), h('span', text(b.input || {})));
  if (/^(Edit|Write)$/.test(b.name)) lauf.pfade.add(kurz(b.input?.file_path).toLowerCase());
  lauf.schritte.append(z); lauf.schritte.hidden = false;
}
function zeigText() {
  if (!lauf.block) { lauf.block = h('div.inhalt'); lauf.antwort.append(lauf.block); }
  lauf.block.innerHTML = render(lauf.text).html;
  lauf.block.querySelectorAll('a[href]').forEach((a) => { const u = a.getAttribute('href'); a.addEventListener('click', (e) => { e.preventDefault(); if (/^https?:/.test(u)) ruf('url', { url: u }).catch(fehler); else oeffneDatei(u); }); });
}
function oeffneDatei(p) {
  const m = /^(?:inhalt\/)?([^/]+)\/([^/#]+?)(?:\.md)?(?:#.*)?$/.exec(kurz(p)); if (!m || !module().includes(m[1])) return;
  if (m[2] === 'quiz.json') gehe({ art: 'quiz', modul: m[1] }); else if (kapitel(m[1], m[2])) gehe({ art: 'kapitel', modul: m[1], slug: m[2] });
}

window.__claude = (zeile, ende, fehlerText) => {
  if (!lauf) return; if (ende) return fertig(fehlerText);
  let d; try { d = JSON.parse(zeile); } catch { return; }
  const mit = nahe();
  if (d.session_id && d.type !== 'result') sitzung = d.session_id;
  if (d.type === 'stream_event') {
    const e = d.event;
    if (e.type === 'content_block_start' && e.content_block.type === 'text') { lauf.text = ''; lauf.block = null; }
    if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') { lauf.text += e.delta.text; if (!lauf.bild) lauf.bild = requestAnimationFrame(() => { if (!lauf) return; lauf.bild = 0; const m = nahe(); zeigText(); if (m) unten(); }); }
    stand(e.type === 'content_block_start' ? { thinking: 'Denkt nach …', text: 'Schreibt …', tool_use: 'Arbeitet …' }[e.content_block.type] : null);
  } else if (d.type === 'assistant') {
    for (const b of d.message.content) { if (b.type === 'tool_use' || b.type === 'server_tool_use') schritt(b); if (b.type === 'text') { lauf.text = b.text; zeigText(); } }
  } else if (d.type === 'user' && Array.isArray(d.message?.content)) {
    for (const b of d.message.content) if (b.type === 'tool_result') { const z = lauf.schritte.querySelector(`[data-id="${CSS.escape(b.tool_use_id)}"]`); z?.classList.add(b.is_error ? 'nein' : 'ja'); if (b.is_error) z?.append(h('small', /permission|denied/i.test(JSON.stringify(b.content)) ? 'nicht erlaubt' : 'ging nicht')); }
  } else if (d.type === 'result') {
    sitzung = d.session_id || sitzung;
    if (d.is_error) lauf.fehler = d.result || (d.errors || []).join('\n') || 'Claude Code meldet einen Fehler.';
  }
  if (mit) unten();
};
const stand = (t) => { if (t && lauf) lauf.stand.lastChild.textContent = t; };

async function fertig(fehlerText) {
  const l = lauf; if (!l) return; if (l.bild) { cancelAnimationFrame(l.bild); zeigText(); }
  lauf = null; l.stand.remove(); knopfStand();
  const f = l.gestoppt ? null : l.fehler || (fehlerText && !l.text ? fehlerText : null);
  if (l.gestoppt) l.antwort.append(h('p.leise', 'Angehalten.'));
  else if (f) l.antwort.append(h('p.warnung.vorformat', /log ?in|authenticat|api key|unauthorized|401/i.test(f) ? 'Claude Code ist nicht angemeldet. Öffne ein Terminal, gib «claude» ein und melde dich mit «/login» an. Danach geht es hier.' : /limit/i.test(f) ? 'Dein Claude-Kontingent ist gerade aufgebraucht:\n' + f : f));
  try { await geaendert(l); } catch (e) { fehler(e); }
  unten();
}
/** Was hat sich während des Laufs in inhalt/ geändert? Zeigen, öffnen und zurücknehmen können. */
async function geaendert(l) {
  await laden();
  const jetzt = new Map([...S.dateien].filter(([p, d]) => p.startsWith('inhalt/') && d.text != null).map(([p, d]) => [p, d.text]));
  // nur, was Claude selbst angefasst hat; anderes kann in der Zwischenzeit von Hand geändert worden sein
  const neu = [...jetzt].filter(([p, t]) => l.pfade.has(p.toLowerCase()) && l.vorher.get(p) !== t).map(([p, t]) => ({ p, t }));
  if (!neu.length) return; melde('neu'); melde('geschrieben');
  const zeile = h('div.geaendert', h('b', neu.length === 1 ? 'Eine Datei geändert' : `${neu.length} Dateien geändert`),
    h('div.reihe', neu.map(({ p }) => h('button.dateiname', { type: 'button', onclick: () => oeffneDatei(p) }, icon('stift'), h('span', benenne(p))))),
    S.darf && knopf('Rückgängig', sicher(async (e) => {
      const k = e.target.closest('button'); if (!(await sichern())) return; await laden();
      const spaeter = neu.filter(({ p, t }) => (S.dateien.get(p)?.text ?? null) !== t); if (spaeter.length) throw new Error(`${spaeter.map((x) => benenne(x.p)).join(', ')}: seither weiter geändert. Nimm es dort von Hand zurück.`);
      for (const { p } of neu) { const v = l.vorher.get(p); if (v == null) await ruf('loesch', { pfad: p }); else await schreibe(p, v); }
      await laden(); melde('neu'); melde('geschrieben'); k.replaceWith(h('span.leise', 'Zurückgenommen')); meldung('Der Stand von vorher ist wieder da.');
    }), { ic: 'zurueck', art: 'still' }));
  l.antwort.append(zeile);
}

function knopfStand() { los.replaceChildren(lauf ? h('i.stopp') : icon('sync')); los.setAttribute('aria-label', lauf ? 'Anhalten' : 'Senden'); los.title = lauf ? 'Anhalten' : 'Senden'; }

async function sende(text) {
  if (lauf) { lauf.gestoppt = true; return ruf('claudeHalt'); }
  text = text.trim(); if (!text) return;
  if (!(await sichern())) return;                              // Claude soll den Stand lesen, den man gerade sieht
  verlauf.querySelector('.claude-leer')?.remove(); feldText.value = ''; hoehe();
  const schritte = h('ol.schritte', { hidden: true }), standZeile = h('p.claude-stand', h('i'), h('span', 'Startet …')), antwort = h('div.claude-antwort', schritte, standZeile);
  verlauf.append(h('p.claude-ich', text), antwort); unten();
  await laden();
  const vorher = new Map([...S.dateien].filter(([, d]) => d.text != null).map(([p, d]) => [p, d.text])), pfade = new Set();
  lauf = { antwort: h('div.claude-text'), schritte, stand: standZeile, text: '', block: null, vorher, pfade };
  antwort.insertBefore(lauf.antwort, standZeile);
  knopfStand();
  const o = S.ort, offen = o.art === 'kapitel' ? `inhalt/${o.modul}/${o.slug}.md` : o.art === 'quiz' ? `inhalt/${o.modul}/quiz.json` : o.modul ? `inhalt/${o.modul}/modul.json` : null;
  try { await ruf('claude', { text: (offen ? `(Im Editor offen: ${offen})\n\n` : '') + text, sitzung }); }
  catch (e) { lauf.fehler = e.message; fertig(); }
}
const hoehe = () => { feldText.style.height = 'auto'; feldText.style.height = Math.min(feldText.scrollHeight, 180) + 'px'; };
const LEER = ['Erklär mir dieses Kapitel in fünf Sätzen', 'Stimmt alles in diesem Kapitel mit den Unterlagen überein?', 'Schreib drei neue Quizfragen zu diesem Kapitel'];
const leer = () => h('div.claude-leer', h('p', 'Claude Code läuft hier im Hintergrund mit deiner Anmeldung. Es liest zuerst deine Unterlagen, auch die privaten, und sucht erst danach im Web.'), h('ul', LEER.map((t) => h('li', h('button', { type: 'button', onclick: () => sicher(sende)(t) }, t)))));

export function claudeTafel(g, s) {
  gehe = g; sichern = s;
  verlauf = h('div.claude-verlauf', { 'aria-live': 'polite' }, leer());
  feldText = h('textarea.feld', { rows: 1, placeholder: 'Frag oder gib einen Auftrag', 'aria-label': 'Nachricht an Claude', oninput: hoehe, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!lauf) sicher(sende)(feldText.value); } } });
  los = h('button.knopf.los.nur', { type: 'button', onclick: () => sicher(sende)(feldText.value) }); knopfStand();
  kasten = h('aside.claude.glas', { 'aria-label': 'Claude' },
    h('div.claude-kopf', h('b', 'Claude'), h('span.luecke'), nurIcon('plus', 'Neues Gespräch', () => { if (lauf) return meldung('Claude arbeitet noch. Halte es zuerst an.'); sitzung = null; verlauf.replaceChildren(leer()); feldText.focus(); }), nurIcon('zu', 'Schliessen', () => claudeAuf(false))),
    verlauf, h('div.claude-form', feldText, los));
  return kasten;
}
export function claudeAuf(an = !document.body.classList.contains('claude-an')) {
  document.body.classList.toggle('claude-an', an); localStorage.claude = an ? '1' : ''; melde('claude');
  if (an) feldText.focus();
}
hoere('ordner', () => { if (lauf) { lauf.gestoppt = true; ruf('claudeHalt'); } sitzung = null; });
