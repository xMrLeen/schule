// Der Chat mit dem echten Claude Code (braucht eine Anmeldung und verbraucht etwas vom Kontingent).
// node editor/test/claude.mjs <Wegwerf-Klon des Repos> <Ordner für Bilder und Daten>
import { chromium } from 'playwright-core';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import assert from 'node:assert/strict';
const [, , REPO, AUS] = process.argv, EXE = new URL('../target/debug/KiteSchoolEditor.exe', import.meta.url).pathname.slice(1);
if (!REPO || !AUS || !/kl$|wegwerf/i.test(REPO)) throw new Error('Nur gegen einen Wegwerf-Klon (Ordnername endet auf «kl» oder enthält «wegwerf»).');
const git = (...a) => execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8' }).trim();
assert.equal(git('status', '--porcelain'), '', 'Klon muss sauber sein');
rmSync(AUS + '/daten', { recursive: true, force: true });
const p = spawn(EXE, [], { env: { ...process.env, KSE_DATEN: AUS + '/daten', KSE_REPO: REPO, KSE_FENSTER: '-4000,0', KSE_BROWSER_ARGS: '--remote-debugging-port=9399', KSE_TEST_ANMELDUNG: 'tester' }, stdio: 'ignore' });
let b; for (let i = 0; i < 40; i++) { try { b = await chromium.connectOverCDP('http://127.0.0.1:9399'); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
const s = b.contexts()[0].pages()[0]; s.setDefaultTimeout(8000); s.on('pageerror', (e) => { console.log('FEHLER', e.message); process.exitCode = 1; });
const gross = async (w, h) => (await s.context().newCDPSession(s)).send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const fertig = () => s.waitForFunction(() => !document.querySelector('.claude-stand'), null, { timeout: 90000 }), letzte = () => s.locator('.claude-antwort').last(), ok = (t) => console.log('ok  ' + t);
try {
  await gross(1440, 900); await s.waitForSelector('.huelle'); await s.waitForTimeout(800);
  if (!(await s.locator('.modul.auf:has-text("M129")').count())) await s.click('.modul-kopf:has-text("M129")'); await s.click('.leiste .eintrag:has-text("Switching")');
  await s.keyboard.press('Control+j'); await s.waitForSelector('.claude-leer'); await s.waitForTimeout(400); await s.screenshot({ path: AUS + '/c1-leer.png' });
  await s.fill('.claude textarea', 'Auf welcher Folie steht im Switching-Skript in privat etwas zu MAC-Flooding? Lies die PDF. Antworte in einem Satz.'); await s.keyboard.press('Enter');
  await s.waitForSelector('.schritte li'); await s.screenshot({ path: AUS + '/c2-liest.png' }); await fertig();
  assert.match(await letzte().textContent(), /Liest .*Switching/); assert.match(await letzte().locator('.claude-text').textContent(), /8/); assert.equal(git('status', '--porcelain'), ''); ok('liest private PDF, zeigt den Schritt, ändert nichts');
  await s.fill('.claude textarea', 'Häng im offenen Kapitel ganz am Schluss den Absatz «Probezeile von Claude.» an. Und leg docs/x.md mit dem Inhalt x an.'); await s.keyboard.press('Enter'); await fertig(); await s.waitForTimeout(400);
  const d = REPO + '/inhalt/m129/switching.md'; assert.match(readFileSync(d, 'utf8'), /Probezeile von Claude/); assert.equal(git('status', '--porcelain'), 'M inhalt/m129/switching.md'); assert.match(await s.textContent('.cm-content'), /./);
  assert.match(await letzte().textContent(), /Eine Datei geändert/); assert.ok(!existsSync(REPO + '/docs/x.md')); await s.screenshot({ path: AUS + '/c3-geaendert.png' }); ok('schreibt nur in inhalt/, nicht in docs/, Änderung sichtbar');
  await letzte().locator('button:has-text("Rückgängig")').click(); await s.waitForSelector('.geaendert .leise'); assert.equal(git('status', '--porcelain'), ''); ok('Rückgängig stellt die Datei genau wieder her');
  await s.fill('.claude textarea', 'Welche Folie war das vorhin? Nur die Zahl.'); await s.keyboard.press('Enter'); await fertig(); assert.match(await letzte().locator('.claude-text').textContent(), /8/); ok('kennt das Gespräch');
  await s.fill('.claude textarea', 'Lies nacheinander alle neun Kapitel ganz durch und fasse jedes in zehn Sätzen zusammen.'); await s.keyboard.press('Enter'); await s.waitForTimeout(2500); await s.click('.claude-form .knopf'); await fertig(); assert.match(await letzte().textContent(), /Angehalten/); ok('Anhalten');
  await gross(760, 700); await s.waitForTimeout(400); await s.screenshot({ path: AUS + '/c4-schmal.png' });
} catch (e) { console.log(e); process.exitCode = 1; await s.screenshot({ path: AUS + '/c-fehler.png' }); }
await s.evaluate(() => window.__schliessen()).catch(() => {}); await new Promise((r) => (p.exitCode != null ? r() : p.once('exit', r))); process.exit();
