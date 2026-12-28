// Modulseite: Angaben, Reihenfolge der Kapitel, löschen; dazu das Quiz
import { quizFehler } from '../../kern/kapitel.mjs';
import { slug as alsSlug } from '../../kern/markdown.mjs';
import { S, h, ruf, text, seite, modul, kapitel, quiz, lose, knopf, nurIcon, icon, feld, wahl, schalter, fragText, frage, sicher, meldung, sortierbar, umordnen, schreibJson, zwei, melde, fehler, laden, kaputt } from './basis.js';
import { modulRoh, kapitelNeu, kapitelOrdnen } from './kapitel.js';

/* Formulare speichern kurz nach der letzten Eingabe */
let uhr = null, aus = null;
function spaeter(tun) { aus = tun; melde('speicher', 'ungespeichert'); clearTimeout(uhr); uhr = setTimeout(() => formSichern().catch(fehler), 900); }
export async function formSichern() { clearTimeout(uhr); const t = aus; aus = null; if (!t) return; melde('speicher', 'speichert'); try { await t(); melde('speicher', 'gespeichert'); } catch (e) { melde('speicher', 'fehler'); throw e; } }

export const modulNeu = sicher(async (gehe) => {
  const a = await fragText('Neues Modul', [{ name: 'Nummer', platz: 'M123' }, { name: 'Titel', platz: 'Serverdienste in Betrieb nehmen' }], 'Anlegen'); if (!a) return;
  const id = alsSlug(a[0]); if (S.dateien.has(`inhalt/${id}/modul.json`)) throw new Error(`Das Modul ${a[0]} gibt es schon.`);
  await schreibJson(`inhalt/${id}/modul.json`, { nummer: a[0].toUpperCase(), titel: a[1], kurz: '', lehrjahr: 2, semester: 1, lehrperson: '', status: 'geplant', kapitel: [] });
  const s = seite(); if (!s.module.includes(id)) await schreibJson('inhalt/seite.json', { ...s, module: [...s.module, id] });
  gehe({ art: 'modul', modul: id });
});
export const moduleOrdnen = (von, nach) => { const s = seite(); return schreibJson('inhalt/seite.json', { ...s, module: umordnen(s.module, von, nach) }); };

const modulLoeschen = sicher(async (m, gehe) => {
  const M = modul(m), s = seite(), n = s.module.indexOf(m);
  if (!(await frage(`${M.nummer} löschen?`, `${M.kapitel.length === 1 ? 'Ein Kapitel' : `${M.kapitel.length} Kapitel`}, Quiz, Grafiken und veröffentlichte Quellen dieses Moduls verschwinden von der Webseite, sobald du abgleichst. Du kannst es bis zu 60 Tage lang aus dem Papierkorb zurückholen. Deine privaten Unterlagen bleiben liegen.`, 'Modul löschen', { gefahr: true }))) return;
  const id = await ruf('loesch', { pfad: `inhalt/${m}` }); await schreibJson('inhalt/seite.json', { ...s, module: s.module.filter((x) => x !== m) }); await laden(); gehe({ art: 'leer' });
  meldung(`${M.nummer} gelöscht.`, { was: 'Rückgängig', tun: sicher(async () => { await ruf('zurueck', { id }); await laden(); const j = seite(), l = [...j.module]; l.splice(n < 0 ? l.length : n, 0, m); await schreibJson('inhalt/seite.json', { ...j, module: l }); gehe({ art: 'modul', modul: m }); }) });
});

export function modulSeite({ modul: m }, gehe) {
  if (kaputt(`inhalt/${m}/modul.json`)) return h('div.seite', h('h1', m.toUpperCase()), h('p.warnung', 'modul.json hat einen Tippfehler und lässt sich nicht lesen. Öffne die Datei, korrigiere sie und komm hierher zurück.'), knopf('modul.json öffnen', () => sicher(ruf)('oeffne', { pfad: `inhalt/${m}/modul.json` })));
  const M = modulRoh(m), darf = S.darf;
  const setz = (k, v) => { M[k] = v; spaeter(async () => schreibJson(`inhalt/${m}/modul.json`, { ...modulRoh(m), ...Object.fromEntries(Object.entries(M).filter(([x]) => x !== 'kapitel')) })); melde('modul'); };
  const ein = (k, eig = {}) => { const e = h('input.feld', { value: M[k] ?? '', readOnly: !darf, oninput: () => setz(k, eig.type === 'number' ? +e.value || 1 : e.value), ...eig }); return e; };
  const kurz = h('textarea.feld', { value: M.kurz || '', rows: 2, readOnly: !darf, oninput: () => setz('kurz', kurz.value.replace(/\n/g, ' ')) });
  const status = schalter({ aktiv: 'Aktiv', geplant: 'Geplant' }, M.status || 'geplant', (v) => setz('status', v), 'Status'); status.inert = !darf;
  const liste = h('div.kapitel-liste.glas', (M.kapitel || []).map((s, i) => { const k = kapitel(m, s); return h('div.kapitel-zeile', { 'data-zeile': s }, h('button.griff', { type: 'button', title: 'Ziehen oder Alt+Pfeil', 'aria-label': 'Verschieben, Alt und Pfeiltasten', disabled: !darf }, icon('griff')), h('button.kapitel-knopf', { type: 'button', onclick: () => gehe({ art: 'kapitel', modul: m, slug: s }) }, h('span.nummer', zwei(i + 1)), h('span', h('b', k ? k.kopf.titel || 'Ohne Titel' : s), h('small', k ? k.kopf.kurz || 'Noch ohne Kurzbeschreibung' : 'Die Datei fehlt')))); }));
  sortierbar(liste, sicher(async (von, nach, taste) => { await formSichern(); await kapitelOrdnen(m, von, nach); gehe(S.ort); if (taste) document.querySelectorAll('.kapitel-zeile .griff')[nach]?.focus(); }), '.griff');
  const L = lose(m), Z = quiz(m).fragen.length;
  return h('div.seite',
    h('header.seiten-kopf', h('h1', M.nummer || m.toUpperCase()), h('p.leise', M.titel)),
    h('section', h('div.reihe.zwischen', h('h2', 'Kapitel'), knopf('Neues Kapitel', () => kapitelNeu(m, gehe), { ic: 'plus', disabled: !darf })), M.kapitel?.length ? liste : h('p.leise.leer', 'Noch keine Kapitel. Leg das erste an.'),
      L.length > 0 && h('div.lose', h('p.leise', 'Diese Dateien liegen im Ordner, stehen aber nicht in der Liste und erscheinen nicht auf der Webseite:'), L.map((s) => h('div.reihe', h('span', kapitel(m, s)?.kopf.titel || s), knopf('Einreihen', sicher(async () => { await schreibJson(`inhalt/${m}/modul.json`, { ...modulRoh(m), kapitel: [...modulRoh(m).kapitel, s] }); gehe(S.ort); }), { disabled: !darf }))))),
    h('button.quiz-zeile.glas', { type: 'button', onclick: () => gehe({ art: 'quiz', modul: m }) }, icon('quiz'), h('b', 'Quiz'), h('span.leise', Z ? (Z === 1 ? 'eine Frage' : `${Z} Fragen`) : 'noch keine Fragen'), icon('rechts')),
    h('section', h('h2', 'Angaben'), h('div.felder.zweispaltig', feld('Nummer', ein('nummer')), feld('Titel', ein('titel')), h('div.ganz', feld('Kurz', kurz, 'Ein Satz für die Startseite.')), feld('Lehrjahr', ein('lehrjahr', { type: 'number', min: 1, max: 4 })), feld('Semester', ein('semester', { type: 'number', min: 1, max: 2 })), feld('Lehrperson', ein('lehrperson'), 'Nur das Kürzel, die Seite ist öffentlich.'), h('div.zeile', h('span.name', 'Status'), status, h('p.hilfe', 'Geplante Module stehen nur auf der Startseite.')))),
    h('section.gefahrzone', knopf('Modul löschen', () => modulLoeschen(m, gehe), { art: 'still', ic: 'korb', disabled: !darf })));
}

/* ── Quiz ── */
let offenF = -1;
export function quizSeite({ modul: m, frage: zu }) {
  const pfad = `inhalt/${m}/quiz.json`; if (kaputt(pfad)) return h('div.seite', h('h1', 'Quiz'), h('p.warnung', 'quiz.json hat einen Tippfehler und lässt sich nicht lesen.'), knopf('quiz.json öffnen', () => sicher(ruf)('oeffne', { pfad })));
  const M = modul(m), Z = structuredClone(quiz(m)), F = (Z.fragen ||= []), darf = S.darf; offenF = zu ?? -1;
  const kisten = h('div.fragen'), kopf = h('p.leise');
  const fehlerVon = (i) => quizFehler({ fragen: [F[i]] }, M.kapitel).map((t) => t.replace(/^Frage 1: /, ''));
  const auf = () => { const n = quizFehler(Z, M.kapitel).length; kopf.textContent = `${F.length === 1 ? 'Eine Frage' : `${F.length} Fragen`}${n ? `, ${n === 1 ? 'eine Stelle' : `${n} Stellen`} noch unvollständig` : ''}`; };
  const speich = () => { auf(); spaeter(() => schreibJson(pfad, Z)); };
  const neu = () => { auf(); kisten.replaceChildren(...F.map(karte)); };
  const ordne = (von, nach, taste) => { const o = F[offenF]; F.splice(nach, 0, ...F.splice(von, 1)); offenF = F.indexOf(o); speich(); neu(); if (taste) kisten.children[nach].querySelector('.griff').focus(); };
  const karte = (q, i) => {
    const an = i === offenF, warn = h('ul.warnung.klein'), zeichen = h('span.punkt', { title: 'Unvollständig' });
    const pruef = () => { const f = fehlerVon(i); warn.replaceChildren(...f.map((t) => h('li', t))); warn.hidden = zeichen.hidden = !f.length; };
    const ae = () => { pruef(); speich(); };
    const kopfText = h('b', q.frage || 'Neue Frage');
    const k = h('article.frage.glas', { 'data-zeile': i, class: an ? 'auf' : '' }, h('header', h('button.griff', { type: 'button', title: 'Ziehen oder Alt+Pfeil', 'aria-label': 'Frage verschieben, Alt und Pfeiltasten', disabled: !darf }, icon('griff')),
      h('button.frage-kopf', { type: 'button', 'aria-expanded': String(an), onclick: () => { offenF = an ? -1 : i; neu(); if (!an) kisten.children[i].querySelector('textarea')?.focus({ preventScroll: true }); } }, h('span.nummer', zwei(i + 1)), kopfText, zeichen, h('small', kapitel(m, q.kapitel)?.kopf.titel || ''), icon('ab')),
      nurIcon('korb', 'Frage löschen', () => { const [w] = F.splice(i, 1); offenF = -1; speich(); neu(); meldung('Frage gelöscht.', { was: 'Rückgängig', tun: () => { F.splice(i, 0, w); speich(); neu(); } }); }, { disabled: !darf })));
    if (an) {
      const ft = h('textarea.feld', { value: q.frage || '', rows: 2, readOnly: !darf, oninput: () => { q.frage = ft.value; kopfText.textContent = q.frage || 'Neue Frage'; ae(); } });
      const erk = h('textarea.feld', { value: q.erklaerung || '', rows: 2, readOnly: !darf, oninput: () => { q.erklaerung = erk.value; ae(); } });
      const kap = wahl({ '': 'Ganzes Modul', ...Object.fromEntries(M.kapitel.map((s, n) => [s, `${zwei(n + 1)} ${kapitel(m, s)?.kopf.titel || s}`])) }, q.kapitel || '', (v) => { if (v) q.kapitel = v; else delete q.kapitel; ae(); }); kap.disabled = !darf;
      const art = schalter({ klick: 'Anklicken', tipp: 'Eintippen' }, q.antworten ? 'klick' : 'tipp', (v) => { if (v === 'klick') { q.antworten = q.loesung?.length ? [...q.loesung, ''] : ['', '']; q.richtig = [0]; delete q.loesung; } else { q.loesung = q.antworten.filter((_, n) => q.richtig?.includes(n) && _); delete q.antworten; delete q.richtig; } speich(); neu(); }, 'Art der Antwort'); art.inert = !darf;
      const al = q.antworten
        ? h('div.antworten', q.antworten.map((a, n) => { const e = h('input.feld', { value: a, 'aria-label': `Antwort ${n + 1}`, placeholder: `Antwort ${n + 1}`, readOnly: !darf, oninput: () => { q.antworten[n] = e.value; ae(); } }), c = h('input', { type: 'checkbox', checked: q.richtig?.includes(n), disabled: !darf, 'aria-label': `Antwort ${n + 1} ist richtig`, onchange: () => { q.richtig = c.checked ? [...(q.richtig || []), n].sort((x, y) => x - y) : q.richtig.filter((x) => x !== n); ae(); } });
          return h('div.antwort', h('label.haken', { title: 'Richtig' }, c, icon('ok')), e, nurIcon('zu', `Antwort ${n + 1} entfernen`, () => { q.antworten.splice(n, 1); q.richtig = (q.richtig || []).filter((x) => x !== n).map((x) => (x > n ? x - 1 : x)); speich(); neu(); }, { disabled: !darf || q.antworten.length < 3 })); }),
          h('div.reihe', knopf('Antwort', () => { q.antworten.push(''); speich(); neu(); [...kisten.children[i].querySelectorAll('.antwort .feld')].pop().focus(); }, { ic: 'plus', art: 'still', disabled: !darf }), h('span.hilfe', 'Haken = richtig. Mehrere Haken machen eine Mehrfachauswahl.')))
        : (() => { const e = h('input.feld', { value: (q.loesung || []).join(' | '), placeholder: '/26 | 26', readOnly: !darf, spellcheck: false, oninput: () => { q.loesung = e.value.split('|').map((x) => x.trim()).filter(Boolean); ae(); } }); return feld('Richtige Eingaben', e, 'Mehrere Schreibweisen mit | trennen. Gross und klein ist egal.'); })();
      k.append(h('div.frage-innen', feld('Frage', ft), h('div.felder.zweispaltig', feld('Kapitel', kap), h('div.zeile', h('span.name', 'Antwort'), art)), al, feld('Erklärung', erk, 'Steht nach dem Beantworten da.'), warn));
    }
    pruef(); return k;
  };
  sortierbar(kisten, ordne, '.griff'); neu();
  if (zu != null) requestAnimationFrame(() => kisten.children[zu]?.scrollIntoView({ block: 'center' }));
  return h('div.seite', h('header.seiten-kopf', h('div.reihe.zwischen', h('h1', `Quiz ${M.nummer}`), knopf('Neue Frage', () => { F.push({ frage: '', antworten: ['', '', ''], richtig: [0], erklaerung: '' }); offenF = F.length - 1; speich(); neu(); kisten.lastElementChild.scrollIntoView({ block: 'center' }); kisten.lastElementChild.querySelector('textarea').focus({ preventScroll: true }); }, { ic: 'plus', disabled: !darf })), kopf), kisten, !F.length && h('p.leise.leer', 'Leg die erste Frage an.'));
}
