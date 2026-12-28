import test from 'node:test';
import assert from 'node:assert/strict';
import { netz, gleich, ungleich, maske, beschreibe } from '../site/src/lib/subnetz.mjs';

test('Netz lesen', () => {
  assert.equal(netz('192.168.10.77/24').verschoben, true); assert.ok(netz('300.1.1.1/24').fehler); assert.ok(netz('10.0.0.0').fehler);
  assert.equal(maske(0), '0.0.0.0'); assert.equal(maske(26), '255.255.255.192'); assert.equal(maske(32), '255.255.255.255');
});
test('vier gleiche Teile und sechs, die auf acht aufrunden', () => {
  const v = gleich(netz('172.16.1.0/24'), 4).netze; assert.deepEqual(v.map((n) => n.netz + '-' + n.broadcast), ['172.16.1.0-172.16.1.63', '172.16.1.64-172.16.1.127', '172.16.1.128-172.16.1.191', '172.16.1.192-172.16.1.255']);
  const s = gleich(netz('192.168.100.0/24'), 6).netze; assert.equal(s.length, 8); assert.equal(s.filter((n) => n.frei).length, 2); assert.equal(s[0].praefix, 27);
});
test('ungleiche Teile wie im Skript: 60, 50, 17, 12 Geräte', () => {
  const { netze, rest } = ungleich(netz('172.16.1.0/24'), [12, 60, 17, 50]);
  assert.deepEqual(netze.map((n) => [n.geraete, n.netz, n.praefix, n.erste, n.letzte]), [[60, '172.16.1.0', 26, '172.16.1.1', '172.16.1.62'], [50, '172.16.1.64', 26, '172.16.1.65', '172.16.1.126'], [17, '172.16.1.128', 27, '172.16.1.129', '172.16.1.158'], [12, '172.16.1.160', 28, '172.16.1.161', '172.16.1.174']]);
  assert.equal(rest, 80); assert.ok(ungleich(netz('10.0.0.0/28'), [30]).fehler);
});
test('Punkt-zu-Punkt', () => { assert.equal(beschreibe(0, 30).hosts, 2); assert.equal(beschreibe(0, 31).hosts, 2); assert.equal(beschreibe(0, 31).broadcast, null); });
