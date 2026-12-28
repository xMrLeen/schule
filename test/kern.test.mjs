import test from 'node:test';
import assert from 'node:assert/strict';
import { render, abschnitte, eigeneGrafik } from '../kern/markdown.mjs';
import { lies, schreib, geheimes, quizFehler } from '../kern/kapitel.mjs';
import { baueIndex, suche, gefunden, auszug, web } from '../kern/suche.mjs';

test('Kästen, Quellen, Anker, Tabellen', () => {
  const { html, toc } = render('## Über Größe\n\nText [Q2].\n\n::: merke Wichtig `x`\nEins\n\n- a\n:::\n\n## Über Größe\n\n|a|b|\n|-|-|\n|1|2|\n\n::subnetz\n');
  assert.deepEqual(toc.map((t) => t.id), ['ueber-groesse', 'ueber-groesse-2']);
  assert.match(html, /href="#quelle-2"/); assert.match(html, /<aside class="kasten kasten-merke"><p class="kasten-titel">Wichtig <code>x<\/code>/);
  assert.match(html, /<li>a<\/li>\s*<\/ul>\s*<\/aside>/); assert.match(html, /<div class="tab" tabindex="0"><table>/); assert.match(html, /data-werkzeug="subnetz"/);
});
test('kein HTML und kein Skript aus Markdown oder Grafik', () => {
  assert.doesNotMatch(render('<script>alert(1)</script> <img src=x onerror=1>').html, /<script|<img/);
  assert.doesNotMatch(render('[x](javascript:alert(1))').html, /href/);
  assert.equal(eigeneGrafik('<svg><rect/></svg>'), null);
  assert.doesNotMatch(eigeneGrafik('<svg class="g" onload="x()"><script>1</script><a href="javascript:1"/></svg>'), /script|onload/);
});
test('Abbildung: Grafik kommt in die Seite, Bildunterschrift bleibt', () => {
  const { html } = render('![OSI](grafiken/osi.svg "Sieben **Schichten**")', { svg: () => '<svg class="g" viewBox="0 0 1 1"></svg>' });
  assert.match(html, /<figure class="abb abb-g">.*<svg role="img" aria-label="OSI" class="g"/s); assert.match(html, /<figcaption>Sieben <strong>/);
});
test('Kapitel lesen und schreiben ist verlustfrei', () => {
  const roh = '---\ntitel: "A: b"\nkurz: k\nquellen:\n  - titel: T\n    url: https://x.ch\n---\n\n## H\n\nText\n';
  const k = lies(roh); assert.equal(k.kopf.titel, 'A: b'); assert.deepEqual(lies(schreib(k)), k);
  assert.equal(schreib(lies(schreib(k))), schreib(k));
});
test('Geheimes wird erkannt', () => {
  assert.deepEqual(geheimes('Neues PW: Abcdef_2026!'), ['ein Passwort']); assert.deepEqual(geheimes('Das Passwort ändern: Router öffnen'), []);
});
test('Quiz-Prüfung', () => {
  assert.equal(quizFehler({ fragen: [{ frage: 'a', antworten: ['1', '2'], richtig: [1], kapitel: 'k' }, { frage: 'b', loesung: ['/26'] }] }, ['k']).length, 0);
  assert.equal(quizFehler({ fragen: [{ frage: 'a', antworten: ['1', '2'], richtig: [5], kapitel: 'x' }] }, ['k']).length, 2);
});
test('Suche: Kürzel, Beugung, Zusammensetzungen; Fremdes wird nicht gefunden', () => {
  const ix = baueIndex(abschnitte('## Source Address Table\n\nDer Switch merkt sich MAC-Adressen pro Port in der SAT. Der Speicher ist begrenzt.\n\n## Spanning Tree\n\nDas Protokoll STP verhindert Schleifen und Broadcast-Stürme.\n\n## Subnetzmaske\n\nEine /26-Maske lautet 255.255.255.192.').map((a) => ({ ...a, url: '#' + a.id })));
  assert.equal(suche(ix, 'Was ist die CAM Tabelle?')[0].id, 'source-address-table');
  assert.equal(suche(ix, 'wie verhindert man eine Schleife')[0].id, 'spanning-tree');
  assert.equal(suche(ix, '255.255.255.192')[0].id, 'subnetzmaske');
  assert.ok(gefunden(suche(ix, 'Was macht die SAT im Switch?'))); assert.ok(!gefunden(suche(ix, 'Wer gewann die Fussball-WM 2014?')));
  assert.match(auszug(ix, 'Speicher begrenzt', ix.docs[0].e.text, 40), /Speicher/);
});
test('Web-Stufe liest Wikipedia-Antworten', async () => {
  const r = await web('Was ist BGP?', async (u) => { assert.match(u, /gsrsearch=BGP/); return { ok: true, json: async () => ({ query: { pages: { 1: { index: 1, title: 'BGP', extract: 'Text', fullurl: 'https://de.wikipedia.org/wiki/BGP' } } } }) }; });
  assert.equal(r[0].titel, 'BGP');
});
