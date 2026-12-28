// Start, Seitenleiste, Kopfzeile, Wechsel zwischen den Seiten
import { S, h, ruf, hoere, melde, laden, module, modul, kapitel, seite, quiz, knopf, nurIcon, icon, drachen, sicher, fehler, meldung, sortierbar, zwei } from './basis.js';
import { kapitelSeite, sichern as kapitelSichern, schliessen, auffrischen, offen, kapitelNeu, kapitelOrdnen } from './kapitel.js';
import { modulSeite, quizSeite, modulNeu, moduleOrdnen, formSichern } from './modul.js';
import { einstellungen, aussehen, anmelden, entsperren } from './einstellungen.js';
import { suchfenster } from './suche.js';
import { syncFenster, standNeu } from './sync.js';
import { claudeTafel, claudeAuf } from './claude.js';

const app = document.getElementById('app');
let huelle, zeichneLeiste, zeichneKopf, speicher = '';
const SEITEN = { kapitel: kapitelSeite, modul: modulSeite, quiz: quizSeite, einstellungen };
const sichern = async () => { await formSichern(); return kapitelSichern(); };

async function gehe(ort) {
  try { if (!(await sichern())) return; } catch (e) { return fehler(e); }
  zeig(ort);
}
function zeig(ort) {
  const gleich = JSON.stringify([ort.art, ort.modul, ort.slug]) === JSON.stringify([S.ort.art, S.ort.modul, S.ort.slug]), haupt = huelle.querySelector('main'), oben = haupt.scrollTop;
  schliessen(); S.ort = ort; speicher = '';
  let blatt; try { blatt = SEITEN[ort.art]?.(ort, gehe) || leer(); } catch (e) { console.error(e); blatt = h('div.seite', h('h1', 'Diese Seite liess sich nicht zeigen'), h('p.warnung', e.message)); }
  haupt.replaceChildren(blatt); haupt.scrollTop = gleich ? oben : 0; if (!gleich) blatt.classList.add('kommt');
  zeichneLeiste(); zeichneKopf(); document.body.classList.remove('leiste-auf');
  if (ort.art !== 'einstellungen') localStorage.ort = JSON.stringify({ art: ort.art, modul: ort.modul, slug: ort.slug });
}
const leer = () => h('div.seite.mitte', drachen(72), h('h1', 'Wähle links ein Kapitel'), h('p.leise', module().length ? 'Oder such mit Ctrl+K in allen Unterlagen.' : 'Oder leg dein erstes Modul an.'));

function leiste() {
  const nav = h('nav', { 'aria-label': 'Module' }), zeiger = drachen(16); zeiger.classList.add('zeiger');
  const konto = h('div.konto');
  zeichneLeiste = () => {
    const o = S.ort, fokus = document.activeElement?.closest?.('nav') ? document.activeElement.dataset.k : null;
    const liste = h('div.module', module().map((m) => {
      const M = modul(m), an = o.modul === m;
      const kap = an && h('div.kapitel-nav', M.kapitel.map((s, i) => h('button.eintrag', { type: 'button', 'data-zeile': s, 'data-k': `${m}/${s}`, 'aria-current': o.slug === s ? 'page' : null, title: S.darf ? 'Ziehen oder Alt+Pfeil verschiebt' : null, onclick: () => gehe({ art: 'kapitel', modul: m, slug: s }) }, h('span.nummer', zwei(i + 1)), h('span.titel', (offen?.modul === m && offen.slug === s ? offen.kopf.titel : kapitel(m, s)?.kopf.titel) || s))));
      if (kap) sortierbar(kap, sicher(async (von, nach, taste) => { if (!S.darf || !(await sichern())) return; await kapitelOrdnen(m, von, nach); const f = taste && `${m}/${modul(m).kapitel[nach]}`; if (S.ort.art === 'modul') zeig(S.ort); else { zeichneLeiste(); const n = document.querySelector('.kapitel-titel .nummer'); if (n && S.ort.slug) n.textContent = zwei(modul(m).kapitel.indexOf(S.ort.slug) + 1); zeichneKopf(); } if (f) nav.querySelector(`[data-k="${f}"]`)?.focus(); }));
      return h('div.modul', { 'data-zeile': m, class: an ? 'auf' : '' }, h('button.modul-kopf', { type: 'button', 'data-k': m, 'aria-current': o.art === 'modul' && an ? 'page' : null, onclick: () => gehe({ art: 'modul', modul: m }) }, h('b', M.nummer), h('span.titel', M.titel)),
        an && kap, an && h('button.eintrag', { type: 'button', 'data-k': m + '//quiz', 'aria-current': o.art === 'quiz' ? 'page' : null, onclick: () => gehe({ art: 'quiz', modul: m }) }, icon('quiz'), h('span.titel', 'Quiz'), h('small', quiz(m).fragen.length || '')), an && S.darf && h('button.eintrag.neu', { type: 'button', 'data-k': m + '//neu', onclick: () => kapitelNeu(m, gehe) }, icon('plus'), h('span.titel', 'Kapitel')));
    }));
    sortierbar(liste, sicher(async (von, nach, taste) => { if (!S.darf) return; const m = module()[von]; if (Math.max(von, nach) >= seite().module.length) return; await moduleOrdnen(von, nach); zeichneLeiste(); if (taste) nav.querySelector(`[data-k="${m}"]`)?.focus(); }), '.modul-kopf');
    const oben = nav.scrollTop, vorher = zeiger.style.transform;
    nav.replaceChildren(liste, h('button.eintrag.neu.modul-neu', { type: 'button', 'data-k': 'neu', disabled: !S.darf, onclick: () => modulNeu(gehe) }, icon('plus'), h('span.titel', 'Modul')), zeiger); nav.scrollTop = oben;
    const akt = nav.querySelector('[aria-current]'); zeiger.style.transform = vorher; zeiger.toggleAttribute('hidden', !akt);
    if (akt) { zeiger.getBoundingClientRect(); zeiger.style.transform = `translateY(${akt.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop + akt.offsetHeight / 2 - 8}px)`; }
    if (fokus) nav.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
    const L = S.lage, zu = L.faktor.gesperrt && (L.login || L.ohneNetz);
    konto.replaceChildren(h('button.konto-knopf', { type: 'button', 'aria-current': o.art === 'einstellungen' ? 'page' : null, onclick: () => gehe({ art: 'einstellungen' }) }, icon('rad'), h('span', h('b', 'Einstellungen'), h('small', S.pruefe ? 'Prüfe Anmeldung …' : L.login || (L.ohneNetz ? `${L.ohneNetz}, ohne Netz` : 'Nicht angemeldet')))), ...(zu ? [nurIcon('schloss', 'Entsperren', entsperren)] : []));
  };
  hoere('titel', ({ modul: m, slug, titel }) => { const e = nav.querySelector(`[data-k="${m}/${slug}"] .titel`); if (e) e.textContent = titel || slug; });
  return h('aside.leiste.glas', h('div.marke', drachen(26), h('b', 'Kite School Editor')), h('button.suchknopf', { type: 'button', onclick: () => suchfenster(gehe) }, icon('suche'), h('span', 'Suchen'), h('kbd', 'Ctrl K')), nav, konto);
}

function kopf() {
  const wo = h('div.wo'), stand = h('span.speicher', { role: 'status' }), nur = h('span'), los = h('button.knopf.los', { type: 'button', title: 'Ctrl+Umschalt+S', onclick: () => sicher(syncFenster)(sichern) }, icon('sync'), h('span', 'Hochladen'), h('i.zahl'));
  const cl = h('button.knopf', { type: 'button', title: 'Ctrl+J', onclick: () => claudeAuf() }, icon('chat'), h('span', 'Claude')), clStand = () => cl.setAttribute('aria-pressed', document.body.classList.contains('claude-an')); hoere('claude', clStand); clStand();
  zeichneKopf = () => {
    const o = S.ort, M = o.modul && modul(o.modul), L = S.lage;
    wo.replaceChildren(...(M ? [h('b', M.nummer), h('span', o.art === 'quiz' ? 'Quiz' : o.art === 'kapitel' ? 'Kapitel ' + zwei(M.kapitel.indexOf(o.slug) + 1) : M.titel)] : [h('b', o.art === 'einstellungen' ? 'Einstellungen' : '')]));
    stand.dataset.s = speicher; stand.textContent = { ungespeichert: 'Ungespeichert', speichert: 'Speichert …', gespeichert: 'Gespeichert', fehler: 'Nicht gespeichert' }[speicher] || '';
    const n = S.stand.aenderungen.length + (S.stand.wartet.length ? 1 : 0); los.lastChild.textContent = n || ''; los.lastChild.hidden = !n; los.setAttribute('aria-label', n ? `Hochladen, ${n} Änderungen` : 'Hochladen');
    const angemeldet = L.login || L.ohneNetz;
    nur.replaceChildren(...(S.darf || S.pruefe ? [] : [knopf(angemeldet ? 'Gesperrt' : 'Nur lesen, anmelden', () => (angemeldet ? entsperren() : sicher(anmelden)(false)), { ic: 'schloss' })]));
  };
  return h('header.kopf', nurIcon('leiste', 'Seitenleiste', () => document.body.classList.toggle(innerWidth < 900 ? 'leiste-auf' : 'leiste-zu')), wo, stand, h('span.luecke'), nur, cl, los);
}

const darfNeu = () => { const L = S.lage; S.darf = !!(L.login || L.ohneNetz) && !L.faktor.gesperrt; };
hoere('speicher', (s) => { speicher = s; zeichneKopf(); });
hoere('lage', () => { const alt = S.darf; darfNeu(); if (!huelle) return; if (S.ort.art === 'kapitel') { if (alt !== S.darf) offen?.setDarf(S.darf); zeichneLeiste(); zeichneKopf(); } else if (alt !== S.darf || S.ort.art === 'einstellungen') zeig(S.ort); else { zeichneLeiste(); zeichneKopf(); } });
hoere('stand', () => huelle && zeichneKopf());
hoere('modul', () => {});
hoere('oeffne', (o) => zeig(o));
hoere('neu', () => { if (!huelle) return; if (S.ort.modul && !module().includes(S.ort.modul)) return zeig({ art: 'leer' }); if (S.ort.art === 'kapitel') { if (auffrischen()) zeichneLeiste(); else zeig({ art: 'modul', modul: S.ort.modul }); } else zeig(S.ort); });
let standUhr; hoere('geschrieben', () => { clearTimeout(standUhr); standUhr = setTimeout(standNeu, 500); });
hoere('ordner', sicher(async (befehl) => { if (huelle && !(await sichern())) return; const l = await ruf(befehl); if (!l) return; schliessen(); S.lage = l; S.ort = { art: 'leer' }; darfNeu(); await oeffnen(); }));

// Dateien, die ein anderes Programm geändert hat, kommen beim Zurückkehren herein
let zuletzt = 0;
addEventListener('focus', sicher(async () => {
  if (!huelle || Date.now() - zuletzt < 1500 || document.querySelector('dialog')) return; zuletzt = Date.now();
  if (speicher === 'ungespeichert' || speicher === 'speichert') return;
  const alt = JSON.stringify([...S.dateien].map(([p, d]) => [p, d.text ?? d.zeit])); await laden();
  if (alt !== JSON.stringify([...S.dateien].map(([p, d]) => [p, d.text ?? d.zeit]))) melde('neu'); standNeu();
}));
addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = S.darf ? 'copy' : 'none'; } });
addEventListener('drop', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (!huelle || !(e.ctrlKey || e.metaKey)) return; const t = e.key.toLowerCase();
  if (t === 'k') { e.preventDefault(); suchfenster(gehe); } else if (t === 'j') { e.preventDefault(); claudeAuf(); } else if (t === 's') { e.preventDefault(); if (e.shiftKey) sicher(syncFenster)(sichern); else sichern().catch(fehler); }
}, true);
window.__schliessen = async () => { try { if (huelle && !(await sichern())) return; } catch (e) { return fehler(new Error(`${e.message} Schliess das Fenster nochmals, um ohne Speichern zu beenden.`)); } ruf('ende'); };
window.addEventListener('error', (e) => { if (!/ResizeObserver/.test(e.message)) fehler(e.message); });
window.addEventListener('unhandledrejection', (e) => fehler(e.reason));

async function oeffnen() {
  await laden(); await standNeu();
  huelle = h('div.huelle', leiste(), h('div.rechts', kopf(), h('main')), claudeTafel(gehe, sichern)); document.body.classList.toggle('claude-an', localStorage.claude === '1' && innerWidth > 1180); app.replaceChildren(huelle, h('div.schleier', { onclick: () => document.body.classList.remove('leiste-auf') }));
  let o = null; try { o = JSON.parse(localStorage.ort); } catch { /* erster Start */ }
  if (!o || !SEITEN[o.art] || !module().includes(o.modul) || (o.art === 'kapitel' && !kapitel(o.modul, o.slug))) o = module()[0] ? { art: 'modul', modul: module()[0] } : { art: 'leer' };
  zeig(o);
  if (!S.lage.login && !S.lage.abgemeldet) { await anmelden(true); }
}
function willkommen() {
  app.replaceChildren(h('div.willkommen', drachen(84), h('h1', 'Kite School Editor'), h('p', 'Hier schreibst du die Module deiner Schulwebseite. Dafür braucht der Editor den Ordner mit dem Repo «schule».'), h('div.reihe', knopf('Ordner öffnen', () => melde('ordner', 'ordner'), { art: 'los', ic: 'ordner' }), knopf('Von GitHub holen', () => { meldung('Hole das Repo von GitHub …'); melde('ordner', 'klonen'); }))));
}
(async () => {
  const s = await ruf('start'); S.lage = s.lage; S.einst = s.einstellungen; S.version = s.version; darfNeu(); aussehen();
  try { if (S.lage.repo) await oeffnen(); else willkommen(); } catch (e) { fehler(e); } finally { ruf('bereit'); }
})();
setTimeout(() => ruf('bereit'), 2500);
