// Abgleich mit GitHub: Änderungen zeigen, auf Geheimes prüfen, hochladen
import { geheimes, quizFehler } from '../../kern/kapitel.mjs';
import { S, h, ruf, laden, text, modul, kapitel, dialog, knopf, melde, fehler, kaputt, icon } from './basis.js';
import { dateiSeiten } from './suche.js';

const ART = { neu: 'neu', weg: 'gelöscht', anders: 'geändert' };
export async function standNeu() { if (!S.lage?.repo) return; try { S.stand = await ruf('stand'); S.standFehler = null; } catch (e) { S.stand = { aenderungen: [], wartet: [] }; S.standFehler = e.message; } melde('stand'); }

function benenne({ pfad }) {
  const [, m, ...r] = pfad.split('/'); if (!r.length) return { m: '', was: 'Aufbau der Webseite' };
  const M = modul(m).nummer, d = r.join('/');
  if (d === 'modul.json') return { m: M, was: 'Angaben und Reihenfolge' }; if (d === 'quiz.json') return { m: M, was: 'Quiz' };
  if (r[0] === 'grafiken') return { m: M, was: `Grafik ${r[1]}` }; if (r[0] === 'quellen') return { m: M, was: `Quelle ${r[1]}`, oeffentlich: true };
  const s = d.replace(/\.md$/, ''); return { m: M, was: kapitel(m, s)?.kopf.titel || s, kapitel: true };
}
export function vorschlag(aend) {
  const nach = new Map(); for (const a of aend) { const b = benenne(a); if (!nach.has(b.m)) nach.set(b.m, { neu: [], anders: [], weg: [], rest: new Set() }); const g = nach.get(b.m); if (b.kapitel) g[a.art].push(b.was); else g.rest.add(/^Grafik/.test(b.was) ? 'Grafiken' : /^Quelle/.test(b.was) ? 'Quellen' : b.was); }
  const teile = [...nach].map(([m, g]) => { const s = [g.neu.length && `${g.neu.join(', ')} neu`, g.anders.length && `${g.anders.join(', ')} überarbeitet`, g.weg.length && `${g.weg.join(', ')} entfernt`].filter(Boolean); if (!s.length) s.push(`${[...g.rest].join(', ')} angepasst`); return (m ? m + ': ' : '') + s.join(', '); });
  const alles = teile.join('; '); return alles.length > 90 ? [...nach.keys()].filter(Boolean).join(' und ') + `: ${aend.length} Dateien überarbeitet` : alles;
}
async function pruefe(aend) {
  const funde = [];
  for (const a of aend) {
    if (a.art === 'weg') continue;
    const t = text(a.pfad), wo = benenne(a), name = [wo.m, wo.was].filter(Boolean).join(' · ');
    if (/\.json$/.test(a.pfad) && kaputt(a.pfad)) funde.push({ schwer: true, t: `${name}: die Datei hat einen Tippfehler, die Webseite liesse sich nicht bauen` });
    if (t != null) geheimes(t).forEach((g) => funde.push({ schwer: true, t: `${name}: ${g}` }));
    else if (/\.(pdf|docx|pptx|txt)$/i.test(a.pfad)) try { for (const s of await dateiSeiten(a.pfad)) geheimes(s.text).forEach((g) => funde.push({ schwer: true, t: `${name}, Seite ${s.seite}: ${g}` })); } catch { funde.push({ t: `${name}: liess sich nicht prüfen` }); }
    if (/quiz\.json$/.test(a.pfad) && !kaputt(a.pfad)) { const m = a.pfad.split('/')[1]; quizFehler(JSON.parse(t), modul(m).kapitel).forEach((f) => funde.push({ t: `${name}, ${f}` })); }
  }
  return funde;
}

export async function syncFenster(sichern) {
  if (document.querySelector('dialog')) return;
  if (!(await sichern())) return;
  await laden(); await standNeu();
  if (S.standFehler) return fehler(S.standFehler);
  const { aenderungen: A, wartet } = S.stand, funde = await pruefe(A), schwer = funde.some((f) => f.schwer);
  let nachricht;
  const lauf = async (d, knopfLos) => {
    const koerper = d.querySelector('.sync'), alt = [...koerper.childNodes]; knopfLos.disabled = true; knopfLos.classList.add('laeuft'); knopfLos.textContent = 'Gleiche ab …';
    try {
      const r = await ruf('sync', { nachricht: nachricht?.value || 'Abgleich' });
      await laden(); melde('neu'); await standNeu(); if (!d.open) return;
      d.querySelector('h2').textContent = 'Alles auf GitHub';
      koerper.replaceChildren(h('p.dialog-text', S.lage.github ? 'GitHub baut jetzt die Webseite neu. Das dauert meist ein bis zwei Minuten.' : 'Der Stand ist hochgeladen.'), r.hinweis && h('p.warnung', r.hinweis));
      d.querySelector('.dialog-fuss').replaceChildren(...[S.lage.github && knopf('Bau ansehen', () => ruf('url', { url: `https://github.com/${S.lage.github}/actions` }), { art: 'still', ic: 'raus' }), knopf('Fertig', () => d.ende(true), { art: 'los' })].filter(Boolean)); d.querySelector('.knopf.los').focus();
    } catch (e) {
      await laden(); melde('neu'); await standNeu(); if (!d.open) return fehler(e);
      koerper.replaceChildren(h('p.warnung.vorformat', { role: 'alert' }, e.message), ...alt.filter((k) => !k.classList?.contains('vorformat'))); knopfLos.disabled = false; knopfLos.classList.remove('laeuft'); knopfLos.textContent = 'Nochmals versuchen';
    }
  };
  const nurHolen = !A.length && !wartet.length, bereit = S.darf && S.lage.login;
  dialog(nurHolen ? 'Nichts Neues auf diesem PC' : 'Auf GitHub bringen', (d) => h('div.sync',
    nurHolen && h('p.dialog-text', 'Du kannst trotzdem holen, was auf GitHub neu ist.'),
    A.length > 0 && h('ul.aenderungen', A.map((a) => { const b = benenne(a); return h('li', { class: a.art }, h('span.art', ART[a.art]), h('span', b.m && h('b', b.m + ' '), b.was), b.oeffentlich && a.art !== 'weg' && h('small', 'wird öffentlich')); })),
    wartet.length > 0 && h('p.leise', wartet.length === 1 ? `Ein früherer Stand wartet noch: «${wartet[0]}»` : `${wartet.length} frühere Stände warten noch, zuletzt «${wartet[0]}»`),
    funde.length > 0 && h('div.warnung', h('b', schwer ? 'Bitte zuerst anschauen' : 'Zum Anschauen'), h('ul', funde.map((f) => h('li', f.t))), schwer && h('label.haken-zeile', h('input', { type: 'checkbox', onchange: (e) => { d.querySelector('.knopf.los').disabled = !e.target.checked || !bereit; } }), 'Ich habe es geprüft, es darf öffentlich sein')),
    A.length > 0 && h('label.nachricht', h('span', 'Was hast du gemacht?'), (nachricht = h('input.feld', { value: vorschlag(A), maxLength: 200 }))),
    !bereit && h('p.warnung', S.lage.ohneNetz ? 'GitHub ist gerade nicht erreichbar. Deine Änderungen sind auf dem PC gespeichert.' : S.lage.faktor.gesperrt ? 'Der Editor ist gesperrt. Entsperre ihn zuerst.' : 'Melde dich zuerst bei GitHub an.')),
  [{ text: 'Schliessen', wert: null, art: 'still' }, { text: nurHolen ? 'Neues holen' : 'Hochladen', art: 'los', pruef: () => { const d = document.querySelector('dialog'); lauf(d, d.querySelector('.knopf.los')); return false; } }], { breit: true });
  nachricht?.setSelectionRange(0, 0);
  const los = document.querySelector('dialog .knopf.los'); if (los) los.disabled = schwer || !bereit;
}
