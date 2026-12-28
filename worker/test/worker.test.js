// Der ganze Worker gegen einen nachgebauten Claude-Server: keine Kosten, kein Schlüssel nötig.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import worker from '../src/index.js';

let server, env, anfragen = [], skript = [];
const index = [{ art: 'kapitel', ort: 'M129 Switching', titel: 'Source Address Table', text: 'Der Switch merkt sich MAC-Adressen in der SAT.', url: '/schule/m129/switching/#sat' }, { art: 'kapitel', ort: 'M129 Routing', titel: 'Defaultroute', text: 'Die Defaultroute 0.0.0.0/0 gilt für alles andere.', url: '/schule/m129/routing/' }];
const sse = (teile, stop = 'end_turn') => [
  { type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: 'x', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } },
  ...teile.flatMap((t, i) => t.suche ? [{ type: 'content_block_start', index: i, content_block: { type: 'server_tool_use', id: 's', name: 'web_search', input: {} } }, { type: 'content_block_stop', index: i }]
    : [{ type: 'content_block_start', index: i, content_block: { type: 'text', text: '' } }, ...t.text.match(/.{1,6}/gs).map((x) => ({ type: 'content_block_delta', index: i, delta: { type: 'text_delta', text: x } })), ...(t.url ? [{ type: 'content_block_delta', index: i, delta: { type: 'citations_delta', citation: { type: 'web_search_result_location', url: t.url, title: 'T', cited_text: 'c', encrypted_index: 'e' } } }] : []), { type: 'content_block_stop', index: i }]),
  { type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 5 } }, { type: 'message_stop' },
].map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');

before(async () => {
  server = http.createServer(async (q, a) => {
    if (q.url.endsWith('/suche.json')) return a.end(JSON.stringify(index));
    let b = ''; for await (const c of q) b += c; anfragen.push(JSON.parse(b));
    a.writeHead(200, { 'Content-Type': 'text/event-stream' }).end(skript.shift());
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const u = `http://127.0.0.1:${server.address().port}`;
  env = { SEITE: u, ANTHROPIC_BASE_URL: u, ANTHROPIC_API_KEY: 'test', ERLAUBT: 'https://a.ch', MODELL: 'claude-opus-5-6' };
});
after(() => { server.closeAllConnections(); server.close(); });
const frag = async (body, { origin = 'https://a.ch', e = env } = {}) => {
  anfragen = []; const warten = [];
  const r = await worker.fetch(new Request('https://w.dev', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), e, { waitUntil: (p) => warten.push(p) });
  const t = await r.text(); await Promise.all(warten); return { status: r.status, zeilen: r.status === 200 ? t.trim().split('\n').map(JSON.parse) : t };
};
const text = (z) => z.filter((x) => x.typ === 'text').map((x) => x.text).join('');

test('steht es in den Unterlagen, wird das Web nicht gefragt', async () => {
  skript = [sse([{ text: 'Er merkt sich MAC-Adressen [1].' }])];
  const { zeilen } = await frag({ frage: 'Was speichert ein Switch in der SAT?' });
  assert.deepEqual(zeilen[0].stufe, 'unterlagen'); assert.equal(zeilen[0].quellen[0].titel, 'Source Address Table'); assert.equal(text(zeilen), 'Er merkt sich MAC-Adressen [1].'); assert.equal(zeilen.at(-1).typ, 'ende');
  assert.equal(anfragen.length, 1); assert.equal(anfragen[0].tools, undefined); assert.match(anfragen[0].messages[0].content, /<ausschnitt nr="1"/); assert.equal(anfragen[0].fallbacks, 'default');
});
test('nichts gefunden: direkt ins Web, mit Quellen', async () => {
  skript = [sse([{ text: 'Ich suche.' }, { suche: true }, { text: 'Deutschland.', url: 'https://de.wikipedia.org/wiki/WM' }])];
  const { zeilen } = await frag({ frage: 'Wer gewann die Fussball-WM 2014?' });
  assert.equal(anfragen.length, 1); assert.equal(anfragen[0].tools[0].name, 'web_search'); assert.equal(zeilen[0].stufe, 'web');
  assert.equal(text(zeilen.slice(zeilen.findLastIndex((z) => z.typ === 'stufe'))), 'Deutschland.'); assert.equal(zeilen.find((z) => z.typ === 'quellen').quellen[0].ort, 'de.wikipedia.org');
});
test('Ausschnitte reichen nicht: das Modell sagt es, dann erst das Web; das Kennwort erscheint nie', async () => {
  skript = [sse([{ text: 'NICHT_IN_UNTERLAGEN' }]), sse([{ text: 'Aus dem Web.' }])];
  const { zeilen } = await frag({ frage: 'Was ist die Defaultroute?' });
  assert.equal(anfragen.length, 2); assert.equal(zeilen[0].stufe, 'web'); assert.equal(text(zeilen), 'Aus dem Web.');
});
test('pausierte Suche geht weiter, Haiku ohne Ausweichmodell', async () => {
  skript = [sse([{ suche: true }], 'pause_turn'), sse([{ text: 'Fertig.' }])];
  const { zeilen } = await frag({ frage: 'Wetter in Luzern morgen?' }, { e: { ...env, MODELL: 'claude-haiku-5-5' } });
  assert.equal(anfragen.length, 2); assert.equal(anfragen[1].messages.at(-1).role, 'assistant'); assert.equal(anfragen[0].fallbacks, undefined); assert.equal(text(zeilen), 'Fertig.');
});
test('fremde Seiten, leere Fragen, Bremse, fehlender Schlüssel', async () => {
  assert.equal((await frag({ frage: 'x' }, { origin: 'https://boese.ch' })).status, 403); assert.equal((await frag({ frage: ' ' })).status, 400); assert.equal((await frag({ frage: 'a'.repeat(401) })).status, 400);
  assert.equal((await frag({ frage: 'x' }, { e: { ...env, BREMSE: { limit: async () => ({ success: false }) } } })).status, 429); assert.equal((await frag({ frage: 'x' }, { e: { ...env, ANTHROPIC_API_KEY: '' } })).status, 503);
});
