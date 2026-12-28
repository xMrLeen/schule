// Die Kapitelseite: Titel, Text mit Vorschau, Quellen
import { schreib, ARTEN, geheimes, lies } from '../../kern/kapitel.mjs';
import { slug as alsSlug } from '../../kern/markdown.mjs';
import { S, h, ruf, text, modul, quiz, kapitel, knopf, nurIcon, icon, schalter, wahl, dialog, frage, fragText, fehler, sicher, meldung, menue, sortierbar, umordnen, schreibe, schreibJson, legeAb, dateiWaehlen, sauber, laden, zwei, melde } from './basis.js';
import { textfeld, vorschau, koppeln, block, ueberschriften } from './text.js';
import { dateiSeiten } from './suche.js';

export let offen = null;
const pfadVon = (o) => `inhalt/${o.modul}/${o.slug}.md`;

function schmutzig(o = offen) {
  if (!o || !S.darf) return;
  o.schmutz = true; melde('speicher', 'ungespeichert');
  clearTimeout(o.uhr); o.uhr = setTimeout(() => sichern().catch(fehler), 1400);
}
let laeuft = null;
export async function sichern() {
  while (laeuft) await laeuft.catch(() => {});
  const o = offen; if (!o?.schmutz) return true;
  clearTimeout(o.uhr); o.schmutz = false; melde('speicher', 'speichert');
  const neu = schreib({ kopf: o.kopf, text: o.view.state.doc.toString() });
  laeuft = (async () => {
    try { await schreibe(pfadVon(o), neu); melde('speicher', o.schmutz ? 'ungespeichert' : 'gespeichert'); return true; }
    catch (e) {
      o.schmutz = true; melde('speicher', 'fehler');
      if (e.message !== 'KONFLIKT') throw e;
      clearTimeout(o.uhr);
      const w = await dialog('Diese Datei wurde ausserhalb geändert', h('p.dialog-text', 'Jemand anderes (zum Beispiel ein Agent oder ein anderes Programm) hat dieses Kapitel gespeichert, während du daran geschrieben hast. Welche Fassung soll gelten?'), [{ text: 'Andere Fassung laden', wert: 'andere' }, { text: 'Meine behalten', wert: 'meine', art: 'los' }]);
      if (w === 'meine') { await schreibe(pfadVon(o), neu, { ueber: true }); o.schmutz = false; melde('speicher', 'gespeichert'); return true; }
      if (w === 'andere') { o.schmutz = false; await laden(); melde('neu'); return true; }
      return false;
    }
  })();
  try { return await laeuft; } finally { laeuft = null; }
}
export function schliessen() { offen?.view.destroy(); offen = null; }

/** Neuer Stand von der Platte (nach Fokus, Sync, Zurückholen). Ungespeichertes bleibt stehen. */
export function auffrischen() {
  const o = offen; if (!o) return true;
  const roh = text(pfadVon(o)); if (roh == null) return false;
  if (o.schmutz || roh === o.roh) { o.zeig(); return true; }
  if (schreib({ kopf: o.kopf, text: o.view.state.doc.toString() }) === schreib(lies(roh))) return true;
  melde('oeffne', { ...S.ort, oben: o.view.scrollDOM.scrollTop }); return true;
}

export function kapitelSeite(ort, gehe) {
  const { modul: m, slug } = ort, k = kapitel(m, slug), M = modul(m), nr = M.kapitel.indexOf(slug) + 1;
  if (!k) return h('div.seite', h('h1', 'Dieses Kapitel gibt es nicht'), h('p.leise', `In inhalt/${m}/ liegt keine Datei ${slug}.md.`));
  const o = (offen = { modul: m, slug, kopf: k.kopf, roh: text(`inhalt/${m}/${slug}.md`), schmutz: false });
  if (!Array.isArray(o.kopf.quellen)) o.kopf.quellen = [];

  const vs = vorschau(m, (s, id) => gehe({ art: 'kapitel', modul: m, slug: s, anker: id }));
  let takt; o.zeig = () => vs.zeig(o.view.state.doc.toString(), o.kopf.quellen);
  const spaeter = () => { clearTimeout(takt); takt = setTimeout(() => { if (offen === o) o.zeig(); }, 70); };
  const bilder = sicher(async (l, stelle) => {
    for (const f of l) {
      const e = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif', 'image/svg+xml': '.svg' }[f.type];
      if (!e) throw new Error('Bilder gehen als PNG, JPG, WebP, GIF oder SVG.');
      const roh = f.name.replace(/\.[^.]*$/, ''), name = /^image$/i.test(roh) ? `${slug}-bild` : alsSlug(roh);
      const wo = await legeAb(`inhalt/${m}/grafiken/${name}${e}`, f); block(o.view, `![Beschreibung](${wo.replace(`inhalt/${m}/`, '')} "Bildunterschrift")`, { ort: stelle, waehl: 'Beschreibung' });
    }
  });
  const quellenDateien = sicher(async (l) => {
    for (const f of l) {
      const wo = await legeAb(`privat/${m}/${sauber(f.name)}`, f);
      if (o.kopf.quellen.some((q) => q.privat && `privat/${m}/${q.privat}` === wo)) { meldung('Diese Datei ist hier schon als Quelle eingetragen.'); continue; }
      o.kopf.quellen.push({ titel: f.name.replace(/\.[^.]*$/, '').replace(/_/g, ' '), art: 'unterricht', privat: wo.slice(`privat/${m}/`.length) });
    }
    schmutzig(); quellenNeu(); o.zeig(); if (l.length) { zeigTeil('quellen'); meldung(l.length > 1 ? `${l.length} Quellen hinzugefügt. Sie bleiben nur auf diesem PC.` : 'Quelle hinzugefügt. Sie bleibt nur auf diesem PC.'); }
  });
  const bildWaehlen = async () => {
    const da = [...S.dateien.keys()].filter((p) => p.startsWith(`inhalt/${m}/grafiken/`));
    const w = await dialog('Bild einfügen', (d) => h('div', da.length ? h('div.bilder', da.map((p) => h('button', { type: 'button', onclick: () => d.ende(p) }, h('span.bild-klein', bildchen(p)), h('small', p.split('/').pop())))) : h('p.dialog-text', 'Dieses Modul hat noch keine Grafiken.')), [{ text: 'Abbrechen', wert: null, art: 'still' }, { text: 'Datei wählen', wert: 'neu', art: 'los' }], { breit: true });
    if (w === 'neu') { const l = await dateiWaehlen('image/png,image/jpeg,image/webp,image/gif,image/svg+xml', true); if (l.length) bilder(l); }
    else if (w) block(o.view, `![Beschreibung](${w.replace(`inhalt/${m}/`, '')} "Bildunterschrift")`, { waehl: 'Beschreibung' });
  };
  const tf = textfeld({ inhalt: k.text.replace(/\s+$/, '\n'), darf: S.darf, beiAenderung: () => { schmutzig(); spaeter(); }, beiScroll: () => { if (!o.ruhe) koppeln(tf.view, vs.kiste); }, speichern: () => sichern().catch(fehler), bilder, dateien: quellenDateien, bildWaehlen, quellen: () => o.kopf.quellen });
  o.view = tf.view; o.setDarf = (d) => { tf.setDarf(d); titel.readOnly = kurz.readOnly = !d; quellenNeu(); };

  const titel = h('input.titel-feld', { value: o.kopf.titel || '', placeholder: 'Titel des Kapitels', 'aria-label': 'Titel', readOnly: !S.darf, spellcheck: true, oninput: () => { o.kopf.titel = titel.value; schmutzig(); melde('titel', { modul: m, slug, titel: titel.value }); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); kurz.focus(); } } });
  const kurz = h('textarea.kurz-feld', { value: o.kopf.kurz || '', rows: 1, placeholder: 'Worum geht es? Ein Satz für Listen und die Suche.', 'aria-label': 'Kurzbeschreibung', readOnly: !S.darf, oninput: () => { o.kopf.kurz = kurz.value.replace(/\n/g, ' '); schmutzig(); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); o.view.focus(); } } });

  const quellenBox = h('div.quellen');
  const quellenNeu = () => { quellenBox.replaceChildren(quellenListe(o, { neu: () => { schmutzig(); quellenNeu(); o.zeig(); }, still: () => { schmutzig(); o.zeig(); }, dateien: quellenDateien })); teil.children[1].textContent = `Quellen ${o.kopf.quellen.length || ''}`; };
  const teil = schalter({ text: 'Text', quellen: 'Quellen' }, 'text', (v) => zeigTeil(v), 'Teil des Kapitels');
  const mitte = h('div.pult', { 'data-ansicht': S.einst.ansicht || 'beides' }, h('div.schreibfeld', tf.view.dom), vs.kiste);
  const ansicht = schalter({ text: 'Text', beides: 'Beides', vorschau: 'Vorschau' }, S.einst.ansicht || 'beides', (v) => { S.einst.ansicht = mitte.dataset.ansicht = v; ruf('einstellen', { name: 'ansicht', wert: v }); tf.view.requestMeasure(); }, 'Ansicht');
  const zeigTeil = (v) => { teil.setz(v); quellenBox.hidden = v !== 'quellen'; mitte.hidden = tf.leiste.hidden = ansicht.hidden = v !== 'text'; };
  const wurzel = h('div.kapitel',
    h('header.kapitel-kopf', h('div.kapitel-titel', h('span.nummer', nr ? zwei(nr) : '–'), titel, nurIcon('mehr', 'Mehr zu diesem Kapitel', (e) => menue(e.currentTarget, [
      { ic: 'link', text: 'Adresse ändern', neben: slug, aus: !S.darf, tun: () => umbenennen(m, slug, gehe) }, { ic: 'quelle', text: 'Datei öffnen', tun: () => sicher(ruf)('oeffne', { pfad: pfadVon(o) }) }, '-', { ic: 'korb', text: 'Kapitel löschen', gefahr: true, aus: !S.darf, tun: () => kapitelLoeschen(m, slug, gehe) }]))), kurz),
    h('div.kapitel-leiste', teil, tf.leiste, h('span.luecke'), ansicht), mitte, quellenBox);
  wurzel.addEventListener('drop', (e) => { const l = [...(e.dataTransfer?.files || [])]; if (l.length && S.darf) { const b = l.filter((f) => f.type.startsWith('image/')); if (mitte.hidden) quellenDateien(l); else { if (b.length) bilder(b); if (b.length < l.length) quellenDateien(l.filter((f) => !b.includes(f))); } } });
  quellenNeu(); zeigTeil('text'); o.zeig();
  requestAnimationFrame(() => {
    if (offen !== o) return;
    const u = ort.anker && ueberschriften(tf.view.state.doc).find((x) => x.id === ort.anker);
    if (u) { const p = tf.view.state.doc.line(u.n).from; tf.view.dispatch({ selection: { anchor: p }, effects: [] }); tf.view.scrollDOM.scrollTop = tf.view.lineBlockAt(p).top; }
    else if (ort.oben) tf.view.scrollDOM.scrollTop = ort.oben;
  });
  return wurzel;
}
function bildchen(p) { return h('img', { src: '/repo/' + p.split('/').map(encodeURIComponent).join('/'), alt: '', loading: 'lazy' }); }

/* ── Quellen ── */
const alleMit = (m, feld, name) => modul(m).kapitel.filter((s) => (offen?.modul === m && offen.slug === s ? offen.kopf : kapitel(m, s)?.kopf)?.quellen?.some((q) => q[feld] === name));
async function eintragUeberall(m, von, name, nach, neuName) {
  for (const s of modul(m).kapitel) {
    if (offen?.modul === m && offen.slug === s) continue;
    const k = kapitel(m, s); if (!k?.kopf.quellen.some((q) => q[von] === name)) continue;
    k.kopf.quellen.forEach((q) => { if (q[von] === name) { delete q[von]; q[nach] = neuName; } });
    await schreibe(`inhalt/${m}/${s}.md`, schreib(k));
  }
}
const freierPfad = (basis) => { if (!S.dateien.has(basis)) return basis; const [, a, e] = /^(.*)(\.[^.]*)$/.exec(basis); let n = 2; while (S.dateien.has(`${a}-${n}${e}`)) n++; return `${a}-${n}${e}`; };
async function umziehen(m, von, name, nach) {
  const alt = von === 'privat' ? `privat/${m}/${name}` : `inhalt/${m}/${name}`, blatt = name.split('/').pop();
  const ziel = freierPfad(nach === 'privat' ? `privat/${m}/${blatt}` : `inhalt/${m}/quellen/${blatt}`), neu = nach === 'privat' ? ziel.slice(`privat/${m}/`.length) : ziel.slice(`inhalt/${m}/`.length);
  await ruf('verschieb', { von: alt, nach: ziel });
  S.dateien.set(ziel, S.dateien.get(alt) || {}); S.dateien.delete(alt);
  offen?.kopf.quellen.forEach((q) => { if (q[von] === name) { delete q[von]; q[nach] = neu; } });
  await eintragUeberall(m, von, name, nach, neu);
  return neu;
}
async function veroeffentlichen(o, q) {
  const p = `privat/${o.modul}/${q.privat}`; let befund = [], geprueft = true;
  if (!S.dateien.has(p)) throw new Error(`Die Datei ${q.privat} liegt nicht in privat/${o.modul}/.`);
  try { const s = await dateiSeiten(p); geprueft = s.length > 0; befund = s.flatMap((x) => geheimes(x.text).map((w) => `Seite ${x.seite}: ${w}`)); } catch { geprueft = false; }
  const mit = alleMit(o.modul, 'privat', q.privat).length;
  const ja = await dialog('Für alle veröffentlichen?', h('div.dialog-text',
    h('p', `«${q.privat}» kommt mit dem nächsten Abgleich ins öffentliche Repo. Jeder kann die Datei dann herunterladen, und sie bleibt auch nach dem Löschen im Verlauf des Repos.`),
    h('p', 'Skripte, Arbeitsblätter und Folien gehören meist der Lehrperson oder der Schule, Gruppenarbeiten auch deinen Kolleginnen und Kollegen. Veröffentliche nur, was von dir ist oder wofür du die Erlaubnis hast.'),
    befund.length > 0 && h('div.warnung', h('b', 'In der Datei steht etwas, das nicht öffentlich sein sollte:'), h('ul', befund.map((b) => h('li', b)))),
    !geprueft && h('p.warnung', 'Ich konnte in dieser Datei keinen Text lesen, also auch nicht nach Passwörtern suchen. Schau sie selbst durch.'),
    mit > 1 && h('p', `Die Datei ist in ${mit} Kapiteln als Quelle eingetragen, alle werden angepasst.`)),
  [{ text: 'Privat lassen', wert: false, art: befund.length ? 'los' : 'still' }, { text: befund.length ? 'Trotzdem veröffentlichen' : 'Veröffentlichen', wert: true, art: befund.length ? 'gefahr' : 'los' }]);
  if (ja) { await umziehen(o.modul, 'privat', q.privat, 'datei'); return true; }
}

function verweiseNeu(o, neuerPlatz) {
  const doc = o.view.state.doc.toString(), aend = [];
  for (const m of doc.matchAll(/\[Q(\d{1,2})\](?!\()/g)) { const n = neuerPlatz(+m[1] - 1); if (n === +m[1] - 1) continue; aend.push({ from: m.index, to: m.index + m[0].length, insert: n == null ? '' : `[Q${n + 1}]` }); }
  if (aend.length) o.view.dispatch({ changes: aend });
}

function quellenListe(o, { neu, still, dateien }) {
  const Q = o.kopf.quellen, darf = S.darf;
  const ordne = (von, nach, taste) => { const plan = umordnen(Q.map((_, i) => i), von, nach); o.kopf.quellen = umordnen(Q, von, nach); verweiseNeu(o, (alt) => (alt < plan.length ? plan.indexOf(alt) : alt)); neu(); if (taste) document.querySelectorAll('.quelle')[nach]?.querySelector('.griff')?.focus(); };
  const liste = h('div.quellen-liste', Q.map((q, i) => {
    const datei = q.privat ? `privat/${o.modul}/${q.privat}` : q.datei ? `inhalt/${o.modul}/${q.datei}` : null, fehlt = datei && !S.dateien.has(datei);
    const t = h('input.feld', { value: q.titel || '', placeholder: 'Titel der Quelle', 'aria-label': 'Titel der Quelle', readOnly: !darf, oninput: () => { q.titel = t.value; still(); } });
    const art = wahl(ARTEN, q.art || 'web', (v) => { q.art = v; still(); }); art.disabled = !darf; art.setAttribute('aria-label', 'Art der Quelle');
    const ort = datei
      ? h('div.quelle-ort', h('button.dateiname', { type: 'button', title: 'Datei öffnen', disabled: fehlt, onclick: () => sicher(ruf)('oeffne', { pfad: datei }) }, icon('quelle'), h('span', datei.split('/').pop())), h('span.zustand', { class: fehlt ? 'fehlt' : q.datei ? 'offen' : '' }, fehlt ? 'Datei fehlt auf diesem PC' : q.datei ? 'Öffentlich' : 'Nur auf diesem PC'),
        !fehlt && (q.privat ? knopf('Veröffentlichen', sicher(async () => { if (await veroeffentlichen(o, q)) { neu(); await sichern(); meldung('Die Datei ist beim nächsten Abgleich dabei.'); } }), { disabled: !darf }) : knopf('Zurückziehen', sicher(async () => { await umziehen(o.modul, 'datei', q.datei, 'privat'); neu(); await sichern(); meldung('Wieder nur auf diesem PC. War die Datei schon auf GitHub, bleibt sie dort im Verlauf.'); }), { disabled: !darf })))
      : h('div.quelle-ort', (() => { const u = h('input.feld', { type: 'url', value: q.url || '', placeholder: 'https://', 'aria-label': 'Adresse', readOnly: !darf, spellcheck: false, oninput: () => { const v = u.value.trim(); if (v) q.url = v; else delete q.url; u.setCustomValidity(!v || /^https?:\/\/\S+$/.test(v) ? '' : 'x'); still(); } }); return u; })(), nurIcon('raus', 'Link öffnen', () => sicher(ruf)('url', { url: q.url || '' }), { disabled: !q.url }));
    return h('div.quelle.glas', { 'data-zeile': i }, h('button.griff', { type: 'button', title: 'Ziehen oder Alt+Pfeil', 'aria-label': `Quelle ${i + 1} verschieben, Alt und Pfeiltasten`, disabled: !darf }, icon('griff'), `Q${i + 1}`), h('div.quelle-felder', t, art, ort),
      nurIcon('korb', 'Quelle entfernen', sicher(async () => {
        const weg = q, davor = o.view.state.doc.toString(), alt = [...Q]; Q.splice(i, 1); verweiseNeu(o, (n) => (n === i ? null : n > i ? n - 1 : n)); neu();
        const allein = weg.datei && !alleMit(o.modul, 'datei', weg.datei).length && S.dateien.has(`inhalt/${o.modul}/${weg.datei}`);
        if (allein) { const n = await umziehen(o.modul, 'datei', weg.datei, 'privat'); delete weg.datei; weg.privat = n; }
        meldung(allein ? 'Quelle entfernt, die Datei ist wieder nur auf diesem PC.' : 'Quelle entfernt.', { was: 'Rückgängig', tun: () => { if (offen !== o) return; o.kopf.quellen = alt; o.view.dispatch({ changes: { from: 0, to: o.view.state.doc.length, insert: davor } }); neu(); } });
      }), { disabled: !darf }));
  }));
  sortierbar(liste, ordne, '.griff');
  return h('div', !Q.length && h('p.leise.leer', 'Noch keine Quellen. Zieh ein PDF, eine Präsentation oder Notizen hierher, oder füge einen Link hinzu.'), liste,
    h('div.reihe', knopf('Datei hinzufügen', async () => { const l = await dateiWaehlen('.pdf,.pptx,.docx,.txt,.md,.xlsx,.png,.jpg,.jpeg,.webp,.json', true); if (l.length) dateien(l); }, { ic: 'plus', disabled: !darf }), knopf('Link hinzufügen', () => { Q.push({ titel: '', art: 'web', url: '' }); neu(); [...document.querySelectorAll('.quelle')].pop()?.querySelector('input')?.focus(); }, { ic: 'web', disabled: !darf })),
    h('p.hilfe', 'Dateien bleiben zuerst nur auf diesem PC, im Ordner privat. Die Webseite nennt sie, verlinkt sie aber nicht.'));
}

/* ── Kapitel anlegen, umbenennen, löschen ── */
const modulPfad = (m) => `inhalt/${m}/modul.json`;
export const modulRoh = (m) => JSON.parse(text(modulPfad(m)));
const slugFrei = (m, s) => { if (!s) throw new Error('Die Adresse darf nicht leer sein.'); if (S.dateien.has(`inhalt/${m}/${s}.md`)) throw new Error(`Ein Kapitel mit der Adresse «${s}» gibt es in diesem Modul schon.`); if (['quiz', 'grafiken', 'quellen'].includes(s)) throw new Error(`«${s}» ist schon vergeben. Nimm eine andere Adresse.`); };
export const kapitelNeu = sicher(async (m, gehe) => {
  let eigen = false;
  const a = await fragText('Neues Kapitel', [{ name: 'Titel', platz: 'z.B. VLAN und Trunks', beim: ([t, s]) => { if (!eigen) s.value = alsSlug(t.value); } }, { name: 'Adresse', platz: 'vlan-und-trunks', hilfe: `Steht in der Webadresse: /${m}/…/`, beim: () => { eigen = true; } }], 'Anlegen');
  if (!a) return; const s = alsSlug(a[1]); slugFrei(m, s);
  await schreibe(`inhalt/${m}/${s}.md`, schreib({ kopf: { titel: a[0], kurz: '' }, text: '' }));
  const M = modulRoh(m); await schreibJson(modulPfad(m), { ...M, kapitel: [...(M.kapitel || []), s] });
  gehe({ art: 'kapitel', modul: m, slug: s });
});
export const umbenennen = sicher(async (m, alt, gehe) => {
  const a = await fragText('Adresse ändern', [{ name: 'Adresse', wert: alt, hilfe: 'Links von anderen Webseiten auf die alte Adresse gehen danach nicht mehr. Links in deinen Kapiteln und im Quiz passe ich an.' }], 'Ändern');
  if (!a) return; const neu = alsSlug(a[0]); if (neu === alt) return; slugFrei(m, neu);
  if (!(await sichern())) return;
  await ruf('verschieb', { von: `inhalt/${m}/${alt}.md`, nach: `inhalt/${m}/${neu}.md` });
  S.dateien.set(`inhalt/${m}/${neu}.md`, S.dateien.get(`inhalt/${m}/${alt}.md`)); S.dateien.delete(`inhalt/${m}/${alt}.md`);
  const M = modulRoh(m); await schreibJson(modulPfad(m), { ...M, kapitel: M.kapitel.map((s) => (s === alt ? neu : s)) });
  const Z = quiz(m); if (Z.fragen.some((f) => f.kapitel === alt)) await schreibJson(`inhalt/${m}/quiz.json`, { ...Z, fragen: Z.fragen.map((f) => (f.kapitel === alt ? { ...f, kapitel: neu } : f)) });
  const link = new RegExp(`(\\]\\((?:\\./)?)${alt}(\\.md[#)])`, 'g');
  for (const s of M.kapitel.map((x) => (x === alt ? neu : x))) { const p = `inhalt/${m}/${s}.md`, t = text(p); if (t && link.test(t)) await schreibe(p, t.replace(link, `$1${neu}$2`)); link.lastIndex = 0; }
  gehe({ art: 'kapitel', modul: m, slug: neu }); meldung('Adresse geändert.');
});
export const kapitelLoeschen = sicher(async (m, s, gehe) => {
  if (!(await sichern())) return;
  const M = modulRoh(m), n = M.kapitel.indexOf(s), titel = kapitel(m, s)?.kopf.titel || s;
  const id = await ruf('loesch', { pfad: `inhalt/${m}/${s}.md` }), alt = S.dateien.get(`inhalt/${m}/${s}.md`); S.dateien.delete(`inhalt/${m}/${s}.md`);
  await schreibJson(modulPfad(m), { ...M, kapitel: M.kapitel.filter((x) => x !== s) });
  gehe({ art: 'modul', modul: m });
  meldung(`«${titel}» gelöscht.`, { was: 'Rückgängig', tun: sicher(async () => {
    await ruf('zurueck', { id }); S.dateien.set(`inhalt/${m}/${s}.md`, alt);
    const J = modulRoh(m), l = [...J.kapitel]; l.splice(n < 0 ? l.length : n, 0, s); await schreibJson(modulPfad(m), { ...J, kapitel: l }); gehe({ art: 'kapitel', modul: m, slug: s });
  }) });
});
export const kapitelOrdnen = (m, von, nach) => { const M = modulRoh(m); return schreibJson(modulPfad(m), { ...M, kapitel: umordnen(M.kapitel, von, nach) }); };
