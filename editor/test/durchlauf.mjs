// Echter Durchlauf des Editors: startet die exe gegen einen Wegwerf-Klon mit lokalem Remote und bedient sie über den Debug-Port von WebView2.
// node editor/test/durchlauf.mjs <Arbeitsordner> [pdf mit Text «PW: …»]
import { chromium } from 'playwright-core';
import { execFileSync, spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const ARBEIT = process.argv[2], PDF = process.argv[3], EXE = new URL('../target/debug/KiteSchoolEditor.exe', import.meta.url).pathname.slice(1), PORT = 9377;
if (!ARBEIT) throw new Error('Arbeitsordner fehlt');
if (existsSync(ARBEIT) && !existsSync(join(ARBEIT, 'remote.git'))) throw new Error('Den Ordner gibt es schon und er stammt nicht von diesem Test: ' + ARBEIT);
rmSync(ARBEIT, { recursive: true, force: true }); mkdirSync(join(ARBEIT, 'bilder'), { recursive: true });
const git = (wo, ...a) => execFileSync('git', ['-C', wo, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const bare = join(ARBEIT, 'remote.git'), repo = join(ARBEIT, 'schule'), zwei = join(ARBEIT, 'anderer');
execFileSync('git', ['init', '-q', '--bare', '-b', 'main', bare]);
execFileSync('git', ['init', '-q', '-b', 'main', repo]); git(repo, 'remote', 'add', 'origin', bare); git(repo, 'config', 'core.autocrlf', 'false');
const schreib = (p, t) => { const z = join(repo, p); mkdirSync(join(z, '..'), { recursive: true }); writeFileSync(z, t); }, lies = (p) => readFileSync(join(repo, p), 'utf8'), json = (p) => JSON.parse(lies(p));
schreib('.gitignore', '/privat/\n'); schreib('code.txt', 'gehört nicht zum Inhalt\n');
schreib('inhalt/seite.json', JSON.stringify({ titel: 'Test', module: ['m900', 'm901'] }));
schreib('inhalt/m900/modul.json', JSON.stringify({ nummer: 'M900', titel: 'Probe-Modul mit Netzwerk', kurz: 'Zum Testen.', lehrjahr: 2, semester: 1, lehrperson: 'XyZ', status: 'aktiv', eigenesFeld: 7, kapitel: ['einleitung', 'schichten', 'adressen', 'wegwahl'] }));
schreib('inhalt/m901/modul.json', JSON.stringify({ nummer: 'M901', titel: 'Zweites Modul', status: 'geplant', kapitel: [] }));
const lang = Array.from({ length: 6 }, (_, i) => `## Abschnitt ${i + 1}\n\n${'Ein Paket geht durch jede Schicht und bekommt überall einen eigenen Kopf. '.repeat(6)}\n`).join('\n');
schreib('inhalt/m900/einleitung.md', '---\ntitel: Einleitung\nkurz: Worum es in diesem Modul geht.\n---\n\nHier beginnt es.\n');
schreib('inhalt/m900/schichten.md', `---\ntitel: Schichtenmodell\nkurz: Sieben Schichten, und jede macht nur ihre eigene Arbeit.\nquellen:\n  - titel: Skript Schichten\n    art: unterricht\n    privat: skript.txt\n  - titel: RFC 1122\n    art: norm\n    url: https://www.rfc-editor.org/rfc/rfc1122\n---\n\nDas **OSI-Modell** teilt die Arbeit auf [Q1]. Mehr dazu im [Kapitel Adressen](adressen.md#ziel) und in der Norm [Q2].\n\n![Drei Schichten](grafiken/schichten.svg "Von oben nach unten kommt je ein Kopf dazu.")\n\n::: merke Merksatz\nJede Schicht redet nur mit **ihrer** Nachbarin.\n:::\n\n| Schicht | Einheit | Adresse |\n|---|---|---|\n| 4 | Segment | Port |\n| 3 | Paket | IP-Adresse |\n| 2 | Frame | MAC-Adresse |\n\n${lang}`);
schreib('inhalt/m900/adressen.md', '---\ntitel: Adressen\nkurz: MAC und IP.\n---\n\n## Ziel\n\nEine Zyxelwortprobe steht hier. Siehe [Schichten](schichten.md).\n');
schreib('inhalt/m900/wegwahl.md', '---\ntitel: Wegwahl\n---\n\n::subnetz\n');
schreib('inhalt/m900/grafiken/schichten.svg', '<svg class="g" viewBox="0 0 800 210"><rect class="t-gelb" x="20" y="10" width="760" height="52" rx="12"/><text class="titel" x="44" y="42">Schicht 4</text><rect class="t-himmel" x="20" y="78" width="760" height="52" rx="12"/><text class="titel" x="44" y="110">Schicht 3</text><rect class="f" x="20" y="146" width="760" height="52" rx="12"/><text class="titel" x="44" y="178">Schicht 2</text></svg>');
schreib('inhalt/m900/quiz.json', JSON.stringify({ fragen: [{ frage: 'Welche Adresse steht im Frame?', kapitel: 'schichten', antworten: ['IP', 'MAC', 'Port'], richtig: [1], erklaerung: 'Schicht 2.' }, { frage: 'Suffix für 64 Adressen?', kapitel: 'adressen', loesung: ['/26', '26'] }] }));
schreib('privat/m900/skript.txt', 'Dieses Skript erklärt den Quastenflosser und die Schichten.\n');
if (PDF) copyFileSync(PDF, join(repo, 'privat/m900/folien.pdf'));
git(repo, 'config', 'user.name', 'test'); git(repo, 'config', 'user.email', 'test@example.invalid'); git(repo, 'add', '-A'); git(repo, 'commit', '-qm', 'Anfang');

let prozess, browser, s;
async function starte(anmeldung = 'tester', hell) {
  prozess = spawn(EXE, [], { env: { ...process.env, KSE_DATEN: join(ARBEIT, 'daten'), KSE_REPO: repo, KSE_FENSTER: '-4000,0', KSE_BROWSER_ARGS: `--remote-debugging-port=${PORT}`, KSE_TEST_ANMELDUNG: anmeldung, GCM_INTERACTIVE: 'never' }, stdio: 'ignore' });
  for (let i = 0; ; i++) { try { browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`); break; } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 250)); } }
  s = browser.contexts()[0].pages()[0]; s.setDefaultTimeout(6000);
  s.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('   konsole:', m.text())); s.on('pageerror', (e) => { console.log('   FEHLER:', e.message); process.exitCode = 1; });
  await s.waitForSelector('.huelle');
}
const beendet = () => new Promise((r) => (prozess.exitCode != null ? r() : prozess.once('exit', r)));
async function beende() { const e = beendet(); await s.evaluate(() => window.__schliessen()).catch(() => {}); await e; await browser.close().catch(() => {}); }
const bild = (n) => s.screenshot({ path: join(ARBEIT, 'bilder', n + '.png') });
const gross = async (b, h) => { const c = await s.context().newCDPSession(s); await c.send('Emulation.setDeviceMetricsOverride', { width: b, height: h, deviceScaleFactor: 1, mobile: false }); };
const warte = async (f, was) => { for (let i = 0; i < 60; i++) { try { if (await f()) return; } catch { /* noch nicht */ } await new Promise((r) => setTimeout(r, 100)); } assert.fail('nicht eingetroffen: ' + was); };
const ok = (t) => console.log('ok  ' + t);
const kap = async (n) => { if (!(await s.locator('.modul.auf:has-text("M900")').count())) await s.click('.modul-kopf:has-text("M900")'); await s.click(`.leiste .eintrag:has-text("${n}")`); };
const gespeichert = () => warte(async () => (await s.textContent('.speicher')) === 'Gespeichert', 'Gespeichert');
const text = () => s.evaluate(() => document.querySelector('.cm-content').cmTile?.view?.state.doc.toString() ?? document.querySelector('.cm-content').cmView?.view?.state.doc.toString() ?? document.querySelector('.cm-content').innerText);
const totp = (geheim, schritt) => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let b = ''; for (const c of geheim) b += A.indexOf(c).toString(2).padStart(5, '0'); const k = Buffer.from(b.match(/.{8}/g).map((x) => parseInt(x, 2))), z = Buffer.alloc(8); z.writeBigUInt64BE(BigInt(schritt)); const h = createHmac('sha1', k).update(z).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0'); };

try {
  await starte(); await gross(1360, 860); await s.click('.konto-knopf'); await s.click('.schalter button:has-text("Dunkel")'); assert.ok(!(await s.textContent('body')).includes('null')); await s.click('.modul-kopf:has-text("M900")');
  await s.click('.leiste .eintrag:has-text("Schichtenmodell")'); await s.waitForSelector('.vorschau svg.g'); await s.waitForTimeout(500);
  assert.match(await s.textContent('.vorschau'), /Merksatz/); assert.equal(await s.locator('.vorschau .qv').count(), 2); await bild('01-kapitel-dunkel'); ok('Kapitel mit Vorschau und eigener Grafik');
  const vorher = lies('inhalt/m900/schichten.md'); await kap('Adressen'); assert.equal(lies('inhalt/m900/schichten.md'), vorher); ok('Ansehen allein ändert keine Datei');

  await s.click('.cm-content'); await s.keyboard.press('Control+End'); await s.keyboard.type('\nNeuer Satz.'); assert.equal(await s.textContent('.speicher'), 'Ungespeichert'); await gespeichert();
  assert.match(lies('inhalt/m900/adressen.md'), /Neuer Satz\.\n$/); assert.match(await s.textContent('.vorschau'), /Neuer Satz/); ok('Automatisch speichern, Vorschau folgt');
  await s.keyboard.type(' Zweiter.'); await s.keyboard.press('Control+s'); await gespeichert(); assert.match(lies('inhalt/m900/adressen.md'), /Zweiter\./); ok('Strg+S');
  await s.click('button:has-text("Einfügen")'); await s.click('.menue button:has-text("Merke")'); await s.waitForSelector('.vorschau .kasten-merke'); await s.click('[aria-label="Fett"]'); assert.match(await text(), /::: merke Merke\n\*\*Text\*\*\n:::/); ok('Kasten und Fett über die Schaltflächen');

  await s.evaluate(async () => { const c = new OffscreenCanvas(40, 30), x = c.getContext('2d'); x.fillStyle = 'red'; x.fillRect(0, 0, 40, 30); const b = await c.convertToBlob({ type: 'image/png' }), d = new DataTransfer(); d.items.add(new File([b], 'image.png', { type: 'image/png' })); document.querySelector('.cm-content').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); });
  await s.waitForSelector('.vorschau img'); assert.ok(existsSync(join(repo, 'inhalt/m900/grafiken/adressen-bild.png'))); await warte(() => s.evaluate(() => document.querySelector('.vorschau img').naturalWidth === 40), 'Bild lädt'); ok('Bild aus der Zwischenablage'); await gespeichert();

  await s.focus('.leiste .eintrag[data-k="m900/adressen"]'); await s.keyboard.press('Alt+ArrowUp'); await warte(() => json('inhalt/m900/modul.json').kapitel.join() === 'einleitung,adressen,schichten,wegwahl', 'Reihenfolge'); await s.waitForTimeout(150); assert.equal(await s.evaluate(() => document.activeElement.dataset.k), 'm900/adressen'); assert.equal(json('inhalt/m900/modul.json').eigenesFeld, 7); ok('Reihenfolge per Tastatur, fremde Felder bleiben');
  const a = await s.locator('.leiste [data-k="m900/einleitung"]').boundingBox(); await s.mouse.move(a.x + 60, a.y + 15); await s.mouse.down(); await s.mouse.move(a.x + 60, a.y + 50, { steps: 4 }); await s.mouse.move(a.x + 60, a.y + 98, { steps: 6 }); await bild('02-ziehen'); await s.mouse.up();
  await warte(() => json('inhalt/m900/modul.json').kapitel.join() === 'adressen,schichten,einleitung,wegwahl', 'Ziehen'); assert.equal(await s.inputValue('.titel-feld'), 'Adressen'); ok('Reihenfolge per Ziehen, ohne das Kapitel zu wechseln');

  await s.click('[aria-label="Mehr zu diesem Kapitel"]'); await s.click('.menue button:has-text("Adresse ändern")'); await s.fill('dialog input', 'mac und IP'); await s.keyboard.press('Enter'); await warte(() => existsSync(join(repo, 'inhalt/m900/mac-und-ip.md')), 'umbenannt'); await warte(() => /\(mac-und-ip\.md#ziel\)/.test(lies('inhalt/m900/schichten.md')), 'Links'); assert.equal(json('inhalt/m900/quiz.json').fragen[1].kapitel, 'mac-und-ip'); assert.ok(!existsSync(join(repo, 'inhalt/m900/adressen.md'))); ok('Adresse ändern passt Links und Quiz an');

  await s.click('.eintrag.neu:has-text("Kapitel")'); await s.fill('dialog input >> nth=0', 'Übung & Prüfung'); assert.equal(await s.inputValue('dialog input >> nth=1'), 'uebung-pruefung'); await s.click('dialog .los'); await warte(() => json('inhalt/m900/modul.json').kapitel.includes('uebung-pruefung'), 'neu'); await s.waitForFunction(() => document.querySelector('.titel-feld')?.value === 'Übung & Prüfung');
  await s.click('[aria-label="Mehr zu diesem Kapitel"]'); await s.click('.menue button:has-text("löschen")'); await warte(() => !existsSync(join(repo, 'inhalt/m900/uebung-pruefung.md')), 'weg'); await s.click('.meldung button:has-text("Rückgängig")'); await warte(() => existsSync(join(repo, 'inhalt/m900/uebung-pruefung.md')) && json('inhalt/m900/modul.json').kapitel.includes('uebung-pruefung'), 'zurück'); ok('Kapitel anlegen, löschen, Rückgängig');

  await kap('Schichtenmodell'); await s.click('.schalter button:has-text("Quellen")'); await s.waitForSelector('.quelle'); await s.focus('.quelle .griff >> nth=1'); await s.keyboard.press('Alt+ArrowUp'); await gespeichert(); assert.match(lies('inhalt/m900/schichten.md'), /auf \[Q2\][\s\S]*Norm \[Q1\]/); ok('Quellen umordnen passt die Verweise an');
  await s.evaluate(() => { const d = new DataTransfer(); d.items.add(new File(['Neues PW: Geheim_2026!'], 'Notiz mit Passwort.txt', { type: 'text/plain' })); document.querySelector('.quellen').dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, cancelable: true })); });
  await warte(() => existsSync(join(repo, 'privat/m900/Notiz mit Passwort.txt')), 'privat abgelegt'); await s.waitForSelector('.quelle >> nth=2'); await bild('03-quellen'); assert.equal(git(repo, 'status', '--porcelain', '--', 'privat'), ''); ok('Hineingezogene Datei landet in privat');
  await s.click('.quelle >> nth=2 >> button:has-text("Veröffentlichen")'); await s.waitForSelector('dialog .warnung'); assert.match(await s.textContent('dialog'), /ein Passwort/); await bild('04-veroeffentlichen'); await s.click('dialog .knopf.los'); assert.ok(existsSync(join(repo, 'privat/m900/Notiz mit Passwort.txt'))); ok('Veröffentlichen warnt vor dem Passwort, Vorgabe ist privat');
  await s.click('.quelle >> nth=1 >> button:has-text("Veröffentlichen")'); await s.click('dialog .knopf.los'); await warte(() => existsSync(join(repo, 'inhalt/m900/quellen/skript.txt')), 'öffentlich'); await gespeichert(); assert.match(lies('inhalt/m900/schichten.md'), /datei: quellen\/skript\.txt/); ok('Saubere Datei veröffentlichen');
  await s.click('.quelle >> nth=1 >> button:has-text("Zurückziehen")'); await warte(() => existsSync(join(repo, 'privat/m900/skript.txt')), 'zurückgezogen'); ok('Zurückziehen');
  await s.click('.quelle >> nth=0 >> [aria-label="Quelle entfernen"]'); await gespeichert(); assert.match(lies('inhalt/m900/schichten.md'), /auf \[Q1\][\s\S]*Norm \./); await s.click('.meldung button:has-text("Rückgängig")'); await gespeichert(); assert.match(lies('inhalt/m900/schichten.md'), /auf \[Q2\][\s\S]*Norm \[Q1\]/); ok('Quelle entfernen und zurück');

  await s.click('.leiste .eintrag:has-text("Quiz")'); await s.click('.frage-kopf >> nth=0'); await s.click('.frage button:has-text("Antwort") >> nth=-1'); await s.keyboard.type('VLAN-Nummer'); await gespeichert(); assert.equal(json('inhalt/m900/quiz.json').fragen[0].antworten[3], 'VLAN-Nummer'); await bild('05-quiz');
  await s.click('.knopf:has-text("Neue Frage")'); await s.keyboard.type('Was ist das?'); await s.waitForSelector('.warnung.klein:not([hidden])', { timeout: 1000 }).catch(() => {}); await gespeichert(); assert.equal(json('inhalt/m900/quiz.json').fragen.length, 3); ok('Quiz bearbeiten');

  await s.keyboard.press('Control+k'); await warte(async () => /durchsuchbar/.test(await s.textContent('.such-stand')), 'Index'); await s.keyboard.type('Quastenflosser'); await s.waitForSelector('.treffer button'); assert.match(await s.textContent('.treffer'), /skript\.txt/); await s.fill('.such-feld input', PDF ? 'IEEE Gremien Standards' : 'Schicht'); await s.waitForSelector('.treffer button'); if (PDF) assert.match(await s.textContent('.treffer'), /folien\.pdf, Seite/); await bild('06-suche');
  await s.fill('.such-feld input', 'Zyxelwortprobe'); await s.keyboard.press('Enter'); await s.waitForFunction(() => document.querySelector('.titel-feld')?.value === 'Adressen'); ok('Suche in Kapiteln, Notizen' + (PDF ? ' und PDF' : '') + ', Sprung ins Kapitel');

  // leeres Remote, kein Upstream
  writeFileSync(join(repo, 'code.txt'), 'geändert, gehört nicht in den Commit\n');
  await s.click('.kopf .los'); await s.waitForSelector('dialog .aenderungen'); await bild('07-hochladen'); assert.match(await s.inputValue('.nachricht input'), /^M900/); await s.click('dialog .los'); await s.waitForSelector('dialog h2:has-text("Alles auf GitHub")'); await s.click('dialog .los');
  assert.equal(git(bare, 'log', '-1', '--format=%an', 'main'), 'test'); assert.ok(!git(bare, 'show', '--stat', 'main').includes('code.txt')); assert.ok(!git(bare, 'ls-tree', '-r', '--name-only', 'main').includes('privat')); assert.match(git(repo, 'status', '--porcelain'), /code\.txt/); ok('Erster Upload in ein leeres Remote, nur inhalt/');

  // jemand anderes ändert eine andere Stelle, dann dieselbe
  execFileSync('git', ['clone', '-q', bare, zwei]); git(zwei, 'config', 'user.name', 'x'); git(zwei, 'config', 'user.email', 'x@example.invalid');
  const dort = (p, f) => { writeFileSync(join(zwei, p), f(readFileSync(join(zwei, p), 'utf8'))); git(zwei, 'commit', '-qam', 'dort'); git(zwei, 'push', '-q'); };
  dort('inhalt/m900/einleitung.md', (t) => t + '\nVon dort.\n');
  await s.click('.cm-content'); await s.keyboard.press('Control+End'); await s.keyboard.type('\nVon hier.'); await s.keyboard.press('Control+Shift+S'); await s.click('dialog .los'); await s.waitForSelector('dialog h2:has-text("Alles auf GitHub")'); await s.click('dialog .los'); assert.match(lies('inhalt/m900/einleitung.md'), /Von dort/); assert.match(git(bare, 'show', 'main:inhalt/m900/mac-und-ip.md'), /Von hier/); assert.match(lies('code.txt'), /geändert/); ok('Abgleich holt Fremdes und lädt Eigenes hoch');
  git(zwei, 'pull', '-q'); dort('inhalt/m900/einleitung.md', (t) => t.replace('Hier beginnt es.', 'Dort beginnt es.')); const standDort = git(bare, 'rev-parse', 'main');
  await kap('Einleitung'); await s.click('.cm-content'); await s.keyboard.press('Control+Home'); await s.keyboard.press('Shift+End'); await s.keyboard.type('Nein, hier beginnt es.'); await gespeichert();
  await s.click('.kopf .los'); await s.click('dialog .los'); await s.waitForSelector('dialog .vorformat'); await bild('08-konflikt'); assert.match(await s.textContent('dialog .vorformat'), /dieselbe Stelle/); assert.equal(git(bare, 'rev-parse', 'main'), standDort); assert.match(lies('inhalt/m900/einleitung.md'), /Nein, hier beginnt es/); assert.ok(!existsSync(join(repo, '.git/rebase-merge'))); assert.match(lies('code.txt'), /geändert/); assert.doesNotMatch(lies('inhalt/m900/einleitung.md'), /<<<<|>>>>/); ok('Konflikt: abgebrochen, erklärt, nichts überschrieben');
  await s.keyboard.press('Escape'); git(repo, 'checkout', '-q', '--', 'code.txt'); git(repo, 'pull', '-q', '--rebase', '-X', 'theirs'); await s.evaluate(() => dispatchEvent(new Event('focus')));

  // fremde Änderung an der offenen Datei
  await s.waitForTimeout(400); await s.click('.cm-content'); await s.keyboard.press('Control+End'); schreib('inhalt/m900/einleitung.md', '---\ntitel: Von aussen\n---\n\nAussen.\n'); await s.keyboard.type(' Mein Zusatz'); await s.waitForSelector('dialog:has-text("ausserhalb geändert")'); assert.match(lies('inhalt/m900/einleitung.md'), /Aussen/); await s.click('dialog button:has-text("Andere Fassung")'); await s.waitForFunction(() => document.querySelector('.titel-feld')?.value === 'Von aussen'); ok('Von aussen geänderte Datei wird nicht überschrieben');

  // Modul
  await s.click('.modul-kopf:has-text("M900")'); await s.waitForSelector('.kapitel-liste'); await s.waitForTimeout(350); await bild('09-modul'); await s.fill('.zeile:has-text("Kurz") textarea', 'Neu beschrieben.'); await gespeichert(); assert.equal(json('inhalt/m900/modul.json').kurz, 'Neu beschrieben.'); assert.equal(json('inhalt/m900/modul.json').kapitel.length, 5);
  await s.click('.modul-neu'); await s.fill('dialog input >> nth=0', 'M123'); await s.fill('dialog input >> nth=1', 'Serverdienste'); await s.click('dialog .los'); await warte(() => json('inhalt/seite.json').module.join() === 'm900,m901,m123', 'Modul'); await s.waitForSelector('h1:has-text("M123")'); await s.click('button:has-text("Modul löschen")'); await s.click('dialog .gefahr'); await warte(() => !existsSync(join(repo, 'inhalt/m123')), 'Modul weg'); await s.click('.meldung button:has-text("Rückgängig")'); await warte(() => existsSync(join(repo, 'inhalt/m123/modul.json')) && json('inhalt/seite.json').module.includes('m123'), 'Modul zurück'); ok('Modul anlegen, bearbeiten, löschen, zurückholen');

  // zweiter Faktor
  await s.click('.konto-knopf'); await s.click('button:has-text("Einrichten")'); await s.waitForSelector('.qr'); await bild('10-faktor'); const geheim = (await s.textContent('.schluessel')).replace(/\s/g, ''); const schritt = Math.floor(Date.now() / 30000);
  await s.fill('.code', '12'); await s.click('dialog .los'); await s.waitForSelector('dialog .warnung:not([hidden])'); await s.fill('.code', totp(geheim, schritt - 1)); await s.click('dialog .los'); await s.waitForSelector('button:has-text("Jetzt sperren")'); await bild('11-einstellungen');
  assert.ok(!readFileSync(join(ARBEIT, 'daten/zweiter-faktor.bin')).includes(geheim)); await s.click('button:has-text("Jetzt sperren")'); await s.waitForSelector('.kopf button:has-text("Gesperrt")');
  const roh = (cmd, args) => s.evaluate(([cmd, args]) => new Promise((r) => { const alt = window.__antwort; window.__antwort = (id, ok, w) => (id === 999999 ? ((window.__antwort = alt), r([ok, w])) : alt(id, ok, w)); window.ipc.postMessage(JSON.stringify({ id: 999999, cmd, args })); }), [cmd, args]);
  for (const [c, x] of [['schreib', { pfad: 'inhalt/m900/x.md', text: 'x', vorher: null }], ['legeAb', { pfad: 'inhalt/m900/x.png', daten: 'AAAA' }], ['loesch', { pfad: 'inhalt/m900' }], ['verschieb', { von: 'inhalt/seite.json', nach: 'inhalt/s.json' }], ['sync', { nachricht: 'x' }], ['faktorNeu', {}]]) { const [g, w] = await roh(c, x); assert.equal(g, false, c); assert.match(w, /Gesperrt/); }
  await s.click('.kopf button:has-text("Gesperrt")'); await s.fill('.code', totp(geheim, schritt - 1)); await s.click('dialog .los'); await s.waitForSelector('dialog .warnung:not([hidden])'); await s.fill('.code', totp(geheim, Math.floor(Date.now() / 30000) + 1)); await s.click('dialog .los'); await warte(async () => !(await s.locator('.kopf button:has-text("Gesperrt")').count()), 'entsperrt'); ok('Zweiter Faktor: falscher und gebrauchter Code gelten nicht, Rust sperrt jeden Schreibbefehl');
  for (const p of ['../x.md', 'kern/x.md', 'inhalt/../x.md', 'inhalt/x.exe', '.git/config']) assert.equal((await roh('schreib', { pfad: p, text: 'x', vorher: null }))[0], false, p);
  assert.equal(await s.evaluate(() => fetch('/repo/.git/config').then((r) => r.status)), 404); assert.equal(await s.evaluate(() => fetch('/repo/inhalt/%2e%2e/.git/config').then((r) => r.status)), 404); ok('Pfade ausserhalb von inhalt/ und privat/ sind zu');
  await beende(); ok('Schliessen über das Fenster');

  // Neustart: offline, gesperrt; dann ohne Anmeldung
  await starte('offline'); await gross(1360, 860); await warte(async () => /ohne Netz/.test(await s.textContent('.konto')), 'ohne Netz'); await s.waitForSelector('.kopf button:has-text("Gesperrt")'); ok('Nach dem Neustart gesperrt, ohne Netz als letztes Konto erkannt'); rmSync(join(ARBEIT, 'daten/zweiter-faktor.bin')); await beende();
  rmSync(join(ARBEIT, 'daten/anmeldung.bin')); await starte('offline'); await gross(1360, 860); await s.waitForSelector('.kopf button:has-text("Nur lesen")'); await kap('Schichtenmodell'); assert.equal((await roh('schreib', { pfad: 'inhalt/m900/x.md', text: 'x', vorher: null }))[0], false); assert.equal(await s.locator('.cm-content[contenteditable=true]').count(), 0); await bild('12-nur-lesen'); ok('Ohne Anmeldung nur lesen'); await beende();

  // hell und schmal
  await starte(); await gross(1360, 860); await s.click('.konto-knopf'); await s.click('.schalter button:has-text("Hell")'); await s.waitForTimeout(300); await bild('13-einstellungen-hell'); await kap('Schichtenmodell'); await s.waitForTimeout(500); await bild('14-kapitel-hell');
  await s.evaluate(() => { const c = document.querySelector('.cm-scroller'); c.scrollTop = 900; }); await s.waitForTimeout(300); assert.ok(await s.evaluate(() => document.querySelector('.vorschau').scrollTop > 200)); await bild('15-scroll-hell'); ok('Vorschau scrollt mit');
  await gross(760, 820); await s.waitForTimeout(400); await bild('16-schmal-hell'); await s.click('.kopf [aria-label="Seitenleiste"]'); await s.waitForTimeout(400); await bild('17-schmal-leiste'); await beende();
  console.log('\nAlles durch.');
} catch (e) { console.error('\nABBRUCH', e); await bild('fehler').catch(() => {}); process.exitCode = 1; prozess?.kill(); } finally { await browser?.close().catch(() => {}); }
