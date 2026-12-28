// Rechnen mit IPv4-Netzen. Ohne Oberfläche, damit es sich prüfen lässt.
export const zuZahl = (ip) => { const t = ip.split('.'); if (t.length !== 4 || t.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null; return t.reduce((a, x) => a * 256 + +x, 0); };
export const zuIp = (n) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join('.');
export const maske = (p) => zuIp(2 ** 32 - 2 ** (32 - p));
export const groesse = (p) => 2 ** (32 - p);

export function netz(text) {
  const m = /^\s*([\d.]+)\s*\/\s*(\d{1,2})\s*$/.exec(text), ip = m && zuZahl(m[1]), p = m && +m[2];
  if (!m || ip === null || p > 32) return { fehler: 'Schreib das Netz als Adresse mit Suffix, zum Beispiel 192.168.10.0/24.' };
  const g = groesse(p), start = Math.floor(ip / g) * g;
  return { start, praefix: p, groesse: g, verschoben: start !== ip };
}
export function beschreibe(start, p) {
  const g = groesse(p), klein = p > 30;
  return { start, praefix: p, groesse: g, netz: zuIp(start), broadcast: klein ? null : zuIp(start + g - 1), erste: zuIp(klein ? start : start + 1), letzte: zuIp(klein ? start + g - 1 : start + g - 2), maske: maske(p), hosts: klein ? g : g - 2 };
}
/** n gleich grosse Teile (aufgerundet auf die nächste Zweierpotenz) */
export function gleich(n0, teile) {
  const bits = Math.ceil(Math.log2(teile)), p = n0.praefix + bits;
  if (!(teile >= 1) || p > 30) return { fehler: 'So viele Teile passen nicht: Ein Teilnetz braucht mindestens 4 Adressen (/30).' };
  return { netze: Array.from({ length: 2 ** bits }, (_, i) => ({ ...beschreibe(n0.start + i * groesse(p), p), frei: i >= teile })) };
}
/** Teilnetze nach Anzahl Geräte, das grösste zuerst. reserve = Adressen für Router */
export function ungleich(n0, geraete, reserve = 1) {
  const wunsch = geraete.map((g, i) => ({ g, i, p: 32 - Math.max(2, Math.ceil(Math.log2(g + 2 + reserve))) })).sort((a, b) => a.p - b.p || b.g - a.g);
  let ab = n0.start; const ende = n0.start + n0.groesse, netze = [];
  for (const w of wunsch) {
    if (ab + groesse(w.p) > ende) return { fehler: `Zu wenig Platz: Für ${w.g} Geräte braucht es ein /${w.p} mit ${groesse(w.p)} Adressen, frei sind noch ${ende - ab}.` };
    netze.push({ ...beschreibe(ab, w.p), geraete: w.g }); ab += groesse(w.p);
  }
  return { netze, rest: ende - ab };
}
