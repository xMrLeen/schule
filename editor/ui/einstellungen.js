// Einstellungen: Ordner, Konto, zweiter Faktor, Aussehen, Papierkorb
import qrcode from 'qrcode-generator';
import { S, h, ruf, knopf, schalter, dialog, sicher, meldung, laden, melde, seite, schreibJson, feld, icon } from './basis.js';

export function aussehen(w = S.einst.aussehen || 'system') {
  const hell = w === 'hell' || (w === 'system' && matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.classList.toggle('hell', hell); window.ipc.postMessage(JSON.stringify({ id: 0, cmd: 'aussehen', args: { hell } }));
}
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => aussehen());

export async function anmelden(still) {
  S.pruefe = true; melde('lage');
  try { S.lage = await ruf('anmelden', { still }); S.anmeldeFehler = null; } catch (e) { S.lage = await ruf('lage'); S.anmeldeFehler = e.message; if (!still) throw e; } finally { S.pruefe = false; melde('lage'); }
}
const lage = (l) => { S.lage = l; melde('lage'); };

const codeFeld = () => h('input.feld.code', { inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 7, placeholder: '000000', 'aria-label': 'Sechsstelliger Code', spellcheck: false });
/** Dialog für einen Code; bleibt offen, bis er stimmt. */
async function codeDialog(titel, davor, ja, befehl) {
  const c = codeFeld(), f = h('p.warnung', { role: 'alert', hidden: true });
  const ok = await dialog(titel, h('div', davor, c, f), [{ text: 'Abbrechen', wert: false, art: 'still' }, { text: ja, art: 'los', pruef: () => {
    const d = c.closest('dialog'); ruf(befehl, { code: c.value }).then((l) => { lage(l); d.ende(true); }).catch((e) => { f.textContent = e.message; f.hidden = false; c.select(); c.focus(); }); return false;
  } }]);
  return ok;
}
export const entsperren = () => codeDialog('Editor entsperren', h('p.dialog-text', 'Gib den Code aus deiner Authenticator-App ein.'), 'Entsperren', 'entsperren');
const einschalten = sicher(async () => {
  const { geheim, uri } = await ruf('faktorNeu'), q = qrcode(0, 'M'); q.addData(uri); q.make();
  const n = q.getModuleCount(); let p = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`;
  const t = document.createElement('template'); t.innerHTML = `<svg class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="QR-Code für die Authenticator-App"><path d="${p}"/></svg>`;
  if (await codeDialog('Zweiten Faktor einrichten', h('div', h('p.dialog-text', 'Scanne den Code mit einer Authenticator-App (Microsoft, Google, Apple Passwörter) und gib die sechs Ziffern ein, die sie zeigt.'), t.content.firstChild, h('p.hilfe', 'Geht das Scannen nicht, tipp diesen Schlüssel ein:'), h('code.schluessel', geheim.match(/.{4}/g).join(' '))), 'Einschalten', 'faktorEin')) meldung('Der zweite Faktor ist eingeschaltet.');
});

export function einstellungen(_, gehe) {
  const L = S.lage, F = L.faktor, korb = h('div');
  const block = (titel, ...k) => h('section', h('h2', titel), k);
  sicher(async () => {
    const l = await ruf('papierkorb');
    korb.replaceChildren(...(l.length ? l.map((x) => h('div.korb-zeile', h('span', h('b', x.pfad.replace(/^inhalt\//, '')), h('small', new Date(x.zeit).toLocaleString('de-CH', { dateStyle: 'medium', timeStyle: 'short' }))), knopf('Zurückholen', sicher(async () => {
      const p = await ruf('zurueck', { id: x.id }); await laden(); const [, m, d] = p.split('/');
      if (!d) { const s = seite(); if (!s.module.includes(m)) await schreibJson('inhalt/seite.json', { ...s, module: [...s.module, m] }); }
      gehe({ art: 'modul', modul: m }); meldung(d ? 'Zurückgeholt. Reihe das Kapitel hier wieder ein.' : 'Modul zurückgeholt.');
    }), { ic: 'zurueck', disabled: !S.darf }))) : [h('p.leise', 'Der Papierkorb ist leer.')]));
  })();
  return h('div.seite', h('header.seiten-kopf', h('h1', 'Einstellungen')),
    block('GitHub', h('p', L.login ? ['Angemeldet als ', h('b', L.login), L.github && `, schreibt in ${L.github}.`] : L.ohneNetz ? `GitHub ist nicht erreichbar. Du kannst als ${L.ohneNetz} weiterschreiben, hochladen geht erst wieder mit Internet.` : 'Nicht angemeldet. Du kannst alles lesen, aber nichts ändern.'), S.anmeldeFehler && !L.login && h('p.leise', S.anmeldeFehler),
      h('div.reihe', L.login || L.ohneNetz ? knopf('Abmelden', sicher(async () => lage(await ruf('abmelden')))) : null, !L.login && knopf(S.pruefe ? 'Warte auf GitHub …' : L.ohneNetz ? 'Nochmals verbinden' : 'Bei GitHub anmelden', sicher(() => anmelden(false)), { art: 'los', disabled: S.pruefe })),
      h('p.hilfe', 'Die Anmeldung läuft über GitHub im Browser, mit deinem Passwort und deinem zweiten Faktor dort. Der Editor bekommt dein Passwort nie zu sehen. Abmelden gilt nur für diesen Editor, git auf diesem PC bleibt angemeldet.')),
    block('Zweiter Faktor für diesen Editor', h('p', F.an ? F.gesperrt ? 'Eingeschaltet, gerade gesperrt.' : 'Eingeschaltet. Nach jedem Start fragt der Editor nach dem Code, bevor er etwas ändert.' : 'Ausgeschaltet.'),
      h('div.reihe', F.an ? [F.gesperrt ? knopf('Entsperren', entsperren, { art: 'los' }) : knopf('Jetzt sperren', sicher(async () => lage(await ruf('sperren'))), { ic: 'schloss' }), knopf('Ausschalten', () => codeDialog('Zweiten Faktor ausschalten', h('p.dialog-text', 'Zur Sicherheit braucht es nochmals einen Code.'), 'Ausschalten', 'faktorAus'), { art: 'still' })] : knopf('Einrichten', einschalten, { ic: 'schloss', disabled: !S.darf })),
      h('p.hilfe', 'Das schützt den offenen Editor auf diesem PC. Wer an deinem Windows-Konto sitzt, kann die Dateien trotzdem mit anderen Programmen ändern. Der eigentliche Schutz der Webseite ist dein GitHub-Konto: Schalte dort die Zwei-Faktor-Anmeldung ein.'),
      h('div.reihe', knopf('Sicherheit bei GitHub öffnen', () => ruf('url', { url: 'https://github.com/settings/security' }), { ic: 'raus' }))),
    block('Aussehen', schalter({ system: 'Wie Windows', dunkel: 'Dunkel', hell: 'Hell' }, S.einst.aussehen || 'system', (v) => { S.einst.aussehen = v; ruf('einstellen', { name: 'aussehen', wert: v }); aussehen(v); }, 'Aussehen')),
    block('Ordner', h('p.pfad', L.repo), h('div.reihe', knopf('Anderen Ordner öffnen', () => melde('ordner', 'ordner'), { ic: 'ordner' }))),
    block('Papierkorb', korb, h('p.hilfe', 'Gelöschtes bleibt 60 Tage hier.')),
    h('p.hilfe.version', `Kite School Editor ${S.version}`));
}
