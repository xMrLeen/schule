// Fragen, wie man sie wirklich tippt, gegen die echten Inhalte: Steht die richtige Stelle vorne? Bleibt Fremdes draussen?
import test from 'node:test';
import assert from 'node:assert/strict';
import { baueIndex, suche, gefunden, zeigbar, auszug } from '../kern/suche.mjs';
import { suchEintraege } from '../site/src/lib/daten.mjs';

const ix = baueIndex(await suchEintraege());
const DRIN = [
  ['Was steht in der SAT eines Switches?', 'switching'], ['wie läuft dhcp ab', 'arp-dhcp'], ['Was ist eine Defaultroute?', 'routing'], ['Wozu braucht es ARP?', 'arp-dhcp'],
  ['welche schicht ist ein router', 'netzwerkgeraete|schichtenmodell|routing'], ['Unterschied RIP und OSPF', 'routing'], ['Was passiert wenn TTL 0 ist?', 'icmp|routing'], ['Welcher Port hat HTTPS?', 'dns-http'],
  ['Wie viele Hosts hat ein /26?', 'ip-subnetting'], ['was macht spanning tree', 'switching'], ['Was ist MAC-Flooding?', 'switching'], ['Unterschied Hub und Switch', 'switching|netzwerkgeraete'],
  ['Was ist Kapselung?', 'schichtenmodell'], ['welche geschwindigkeit hat 10GBASE-T', 'moduleinfuehrung'], ['Was macht das IEEE?', 'moduleinfuehrung'], ['Wie funktioniert traceroute', 'icmp'], ['Was ist ein ONT', 'netzwerkgeraete'],
  ['Site-to-Site oder Client-to-Site VPN', 'netzwerkgeraete'], ['Wie rechnet man die Broadcastadresse aus?', 'ip-subnetting'], ['Wie zählt die Note?', 'moduleinfuehrung'], ['Was ist PoE?', 'switching|netzwerkgeraete'], ['Was speichert der DNS Server?', 'dns-http'], ['Was ist Konvergenz?', 'routing'], ['Was ist ein VLAN?', 'switching|netzwerkgeraete'], ['warum brauche ich subnetze', 'ip-subnetting'], ['Wer ist die Root Bridge?', 'switching'], ['Was ist NAT?', 'routing|ip-subnetting'],
];
const DRAUSSEN = ['Wer gewann die Fussball-WM 2014?', 'Wie backe ich einen Zopf?', 'Wer ist Bundespräsident der Schweiz?', 'Was ist Kubernetes?', 'Wie funktioniert eine Wärmepumpe?', 'Was kostet ein Flug nach Tokio?', 'Wie installiere ich Docker auf Ubuntu?', 'Wer hat Python erfunden?', 'was ist die hauptstadt von peru', 'Was ist ein Raspberry Pi?'];

test('was in den Unterlagen steht, wird dort gefunden', () => {
  const daneben = DRIN.filter(([f, k]) => { const t = suche(ix, f); return !gefunden(t) || !new RegExp(k).test(t[0].url) || t[0].art === 'quiz'; }).map(([f]) => f + ' → ' + suche(ix, f).slice(0, 2).map((t) => t.url + ' ' + t.deckung.toFixed(2)).join(', '));
  assert.deepEqual(daneben, []);
});
test('keine unpassenden Nebentreffer: was mit angezeigt wird, enthält das Hauptwort', () => {
  for (const [f, wort] of [['Wie läuft DHCP ab?', /dhcp/i], ['Was macht Spanning Tree?', /spanning|stp|schleife/i], ['Was ist MAC-Flooding?', /mac/i], ['Was passiert bei einem Broadcast-Sturm?', /broadcast/i]]) {
    const t = zeigbar(suche(ix, f, { anzahl: 8 }));
    t.forEach((x) => assert.match(x.ort + x.titel + x.text, wort, `${f} → ${x.titel}`));
  }
});
test('der gezeigte Auszug enthält die Antwort', () => {
  const daneben = [['Welcher Port hat HTTPS?', /443/], ['Wie läuft DHCP ab?', /Discover|DORA/], ['Wie zählt die Note?', /40/], ['Wie viele Hosts hat ein /26?', /62/], ['Nach wie vielen Sekunden vergisst ein Switch eine Adresse?', /300/], ['Welche Norm hat 10GBASE-T?', /802\.3an/], ['Was ist die Metrik bei RIP?', /15|Hops|Router/], ['Wer verwaltet IP-Adressen in Europa?', /RIPE/]]
    .map(([f, w]) => [f, w, suche(ix, f).slice(0, 3).map((t) => auszug(ix, f, t.text)).join('\n')]).filter(([, w, a]) => !w.test(a)).map(([f, , a]) => f + ' → ' + a);
  assert.deepEqual(daneben, []);
});
test('Fremdes geht ins Web', () => {
  assert.deepEqual(DRAUSSEN.filter((f) => gefunden(suche(ix, f))).map((f) => f + ' → ' + suche(ix, f)[0].url + ' ' + suche(ix, f)[0].deckung.toFixed(2)), []);
});
