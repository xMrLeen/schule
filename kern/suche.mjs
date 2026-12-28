// Suche über die eigenen Unterlagen (BM25 mit deutschem Wortstamm, Kürzeln und zusammengesetzten Wörtern).
// Läuft im Browser, im Worker und im Editor. Kein Server, kein Modell, gleiche Frage = gleiche Treffer.

const STOPP = new Set(`aber alle allem allen aller alles als also am an andere anderen auch auf aus bei beim bin bis bist da dabei dadurch dafür damit dann das dass dein deine dem den denn der des dessen deshalb die dies diese diesem diesen dieser dieses doch dort du durch ein eine einem einen einer eines er es etwas euch für gegen gibt hab habe haben hat hatte hier hin ich ihr ihre im in ins ist ja jede jedem jeden jeder jedes jetzt kann kannst kein keine können man mehr mein meine mich mir mit muss musst nach nicht noch nur ob oder ohne sehr sein seine sich sie sind so soll sollte sondern über um und uns unter vom von vor war warum was weil welche welchem welchen welcher welches wenn wer werden wie wieso wieviel viele viel wird wirst wo wofür woher wozu wurde zu zum zur zwischen bitte erkläre erklär erklaere sag mal genau eigentlich bedeutet bedeuten heisst heissen macht machen funktioniert funktionieren unterschied nennt nenne läuft laufen geht gehen steht stehen passiert braucht brauchen brauche brauchst benutzt benutzen gibts wichtig einfach gesagt kurz definition begriff the of is what how`.split(/\s+/));

// Kürzel und Synonyme, die in Netzwerktechnik dasselbe meinen
const GLEICH = [
  ['sat', 'mac-tabelle', 'mac-adresstabelle', 'cam', 'source address table', 'switching-tabelle'],
  ['stp', 'spanning tree', 'spannbaum'], ['osi', 'schichtenmodell'], ['pdu', 'protocol data unit'],
  ['ap', 'access point', 'accesspoint'], ['wlc', 'wireless controller', 'wlan-controller'],
  ['standardgateway', 'default gateway', 'gateway', 'defaultgateway'], ['defaultroute', 'standardroute', 'default route'],
  ['subnetzmaske', 'netzmaske', 'netzwerkmaske'], ['cidr', 'suffix', 'präfix'], ['ttl', 'time to live'],
  ['nat', 'masquerade', 'adressübersetzung'], ['poe', 'power over ethernet'], ['vlan', 'virtual lan'],
  ['icmp', 'ping'], ['ablauf', 'schritte', 'reihenfolge'], ['https', 'tls'], ['glasfaser', 'lichtwellenleiter', 'lwl'], ['wlan', 'wifi', 'wi-fi', 'funknetz'],
  ['broadcaststurm', 'broadcast-sturm', 'broadcast storm'], ['kapselung', 'encapsulation', 'verkapselung'],
  ['note', 'modulnote', 'prüfung', 'lb1', 'lb2', 'lb3'], ['layer', 'schicht'], ['hop', 'hops'],
  ['vlsm', 'ungleich'], ['traceroute', 'tracert'], ['konvergenz', 'konvergenzzeit'],
];

const glatt = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const STOPP2 = new Set([...STOPP].map(glatt));

export function stamm(w) {
  if (w.length < 5 || /\d/.test(w)) return w;
  return w.replace(/(ungen|heiten|keiten)$/, (m) => m.slice(0, -2)).replace(/(test|ten|tet|te|st|t)$/, (m, _g, i) => (i > 4 ? '' : m)).replace(/(ern|em|er|en|es|e|s|n)$/, '') || w;
}
export function woerter(text) {
  const aus = [];
  for (const roh of glatt(text).match(/\d+(?:\.\d+){1,3}(?:\/\d+)?|\/\d+|[a-z0-9]+(?:[-.][a-z0-9]+)*/g) || []) {
    aus.push(roh);
    if (roh.includes('-') || (roh.includes('.') && /[a-z]/.test(roh))) aus.push(...roh.split(/[-.]/), roh.replace(/[-.]/g, ''));
  }
  return aus.filter((w) => w && !STOPP2.has(w) && (w.length > 1 || /\d/.test(w))).map(stamm);
}

const GRUPPEN = GLEICH.map((g) => g.map((s) => ({ s: glatt(s), w: woerter(s) })));

/** eintrag: {id,url,modul,ort,titel,text,art}  art: kapitel | quelle | quiz */
export function baueIndex(eintraege) {
  const df = new Map(); let summe = 0;
  const docs = eintraege.map((e) => {
    const tf = new Map();
    const zaehl = (t, g) => woerter(t).forEach((w) => tf.set(w, (tf.get(w) || 0) + g));
    zaehl(e.text, 1); zaehl(e.titel || '', 3); zaehl((e.ort || '').split(' › ')[0], 1); zaehl((e.ort || '').split(' › ')[1] || '', 3);
    let laenge = 0; tf.forEach((n) => (laenge += n)); summe += laenge;
    tf.forEach((_, w) => df.set(w, (df.get(w) || 0) + 1));
    // Wörter, mit denen eine Zeile oder Tabellenzeile beginnt: Dort wird meistens etwas erklärt
    const anfang = new Set(e.text.split('\n').flatMap((z) => woerter(z.slice(0, 28)).slice(0, 1)));
    return { e, tf, laenge, anfang };
  });
  const teile = [...df.keys()].filter((w) => w.length > 5 && !/\d/.test(w));
  return { docs, df, teile, mittel: summe / (docs.length || 1) };
}

// «Wie läuft X ab?» fragt nach dem Ablauf
const umformen = (frage) => frage.replace(/\b[Ll](?:ä|ae)uft?\b(.*?)\bab\b/, '$1 ablauf');

function fragewoerter(ix, frage) {
  const g = glatt(frage), basis = [...new Set(woerter(frage))];
  // jedes Wort der Frage mit allem, was auch dafür steht; gezählt wird je Wort nur der beste Treffer
  const gruppen = basis.map((w) => new Map([[w, 1]]));
  for (const gr of GRUPPEN) {
    const da = gr.find(({ s }) => new RegExp(`(^|[^a-z0-9])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(e?[ns]|er)?($|[^a-z0-9])`).test(g));
    if (!da) continue;
    const ziel = gruppen[basis.findIndex((w) => da.w.includes(w))] || gruppen[0];
    if (ziel) gr.forEach(({ w }) => { if (w.length === 1 && !ziel.has(w[0])) ziel.set(w[0], 0.8); });
  }
  gruppen.forEach((m, i) => {
    const w = basis[i];
    if (w.length < 4 || /\d/.test(w)) return;
    for (const t of ix.teile) if (t !== w && !m.has(t) && (t.startsWith(w) || (w.length > 4 && t.endsWith(w)) || (t.length > 5 && w.startsWith(t)))) m.set(t, 0.5);
  });
  return gruppen;
}

/** Treffer, beste zuerst. deckung = Anteil der Frage, der in der Stelle vorkommt (0 bis 1, seltene Wörter zählen mehr). */
export function suche(ix, frage, { anzahl = 5, filter } = {}) {
  frage = umformen(frage);
  const bonus = /^\s*(was|wer) (ist|sind|heisst|bedeutet)\b/i.test(frage) ? 2 : 1.2;
  const N = ix.docs.length, gruppen = fragewoerter(ix, frage);
  if (!gruppen.length || !N) return [];
  const idf = (w) => { const d = ix.df.get(w) || 0; return Math.log(1 + (N - d + 0.5) / (d + 0.5)); };
  const gewicht = gruppen.map((m) => Math.min(...[...m].filter(([w]) => ix.df.has(w)).map(([w]) => idf(w)), Math.log(1 + (N + 0.5) / 0.5)));
  // Hauptwörter, Kürzel und Zahlen tragen die Frage («DHCP», «2014»), Verben zählen weniger («speichert»). Wer alles klein schreibt, bekommt gleiche Gewichte.
  const gross = new Set(woerter((frage.match(/(?<=\S\s+)[A-ZÄÖÜ][\p{L}\p{N}.-]*|\S*\d\S*/gu) || []).join(' ')));
  const schwach = [];
  gruppen.forEach((m, i) => { schwach[i] = gross.size && !gross.has(m.keys().next().value) ? 0.35 : 1; gewicht[i] *= schwach[i]; });
  const ganz = gewicht.reduce((a, b) => a + b, 0) || 1;
  return ix.docs.filter((d) => !filter || filter(d.e)).map((d) => {
    let punkte = 0, deckung = 0;
    gruppen.forEach((m, i) => {
      let best = 0, voll = 0;
      m.forEach((g, w) => {
        const n = d.tf.get(w); if (!n) return;
        const p = schwach[i] * g * (d.anfang.has(w) ? bonus : 1) * idf(w) * (n * 2.2) / (n + 1.2 * (0.35 + 0.65 * d.laenge / ix.mittel));
        if (p > best) best = p; if (g > voll) voll = g;
      });
      punkte += best; deckung += (voll >= 0.8 ? 1 : voll) * gewicht[i];
    });
    deckung /= ganz;
    return { ...d.e, punkte: punkte * (0.5 + 0.5 * deckung) * (d.e.art === 'quiz' ? 0.55 : 1), deckung };
  }).filter((t) => t.punkte > 0).sort((a, b) => b.punkte - a.punkte).slice(0, anzahl);
}

/** Steht die Antwort in den Unterlagen? Erst wenn nicht, darf das Web gefragt werden. */
export const SCHWELLE = 0.6;
export const gefunden = (treffer) => treffer.length > 0 && Math.max(...treffer.slice(0, 3).map((t) => t.deckung)) >= SCHWELLE;

/** Was neben dem besten Treffer noch gezeigt wird: nur, was fast so gut passt, jede Stelle einmal. */
export const zeigbar = (treffer, anzahl = 3) => treffer.filter((t, i, a) => i === 0 || (t.deckung >= 0.5 && t.punkte > a[0].punkte * 0.75 && a.findIndex((x) => x.url === t.url) === i)).slice(0, anzahl);

/** Die Sätze und Tabellenzeilen einer Stelle, die am besten zur Frage passen, in der Reihenfolge des Textes. */
export function auszug(ix, frage, text, max = 340) {
  frage = umformen(frage);
  const N = ix.docs.length, gruppen = fragewoerter(ix, frage);
  const saetze = text.split(/\n+/).flatMap((z, zeile) => (z.includes(' | ') ? [z] : z.match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]*(?:\s+|$)/g) || [z]).map((s) => ({ s: s.replace(/^[\s|]+/, '').trim(), zeile }))).filter((x) => x.s);
  const wert = saetze.map((x, i) => {
    const w = new Set(woerter(x.s));
    const p = gruppen.reduce((a, m) => a + Math.max(0, ...[...m].map(([t, g]) => (w.has(t) ? g * Math.log(1 + N / ((ix.df.get(t) || 0) + 0.5)) : 0))), 0);
    return { ...x, i, p: p / Math.sqrt(1 + x.s.length / 160) - i * 0.01 };
  });
  const wahl = []; let l = 0;
  for (const w of [...wert].sort((a, b) => b.p - a.p)) { if (wahl.length && (l + w.s.length > max || w.p <= 0)) continue; wahl.push(w); l += w.s.length; if (l > max * 0.8) break; }
  // Ist der Treffer nur ein kurzer Satz, erklärt meistens das Folgende den Rest
  for (let i = Math.max(...wahl.map((w) => w.i)) + 1; l < max * 0.6 && i < wert.length && l + wert[i].s.length <= max * 1.2; i++) { wahl.push(wert[i]); l += wert[i].s.length; }
  return wahl.sort((a, b) => a.i - b.i).map((w, k, a) => (k ? (a[k - 1].zeile !== w.zeile ? '\n' : a[k - 1].i !== w.i - 1 ? ' … ' : ' ') : '') + w.s).join('');
}

/** Zweite Stufe: Wikipedia auf Deutsch. Frei abrufbar, braucht keinen Schlüssel. */
export async function web(frage, holen = fetch) {
  const kern = (frage.match(/[\p{L}\p{N}./-]+/gu) || []).filter((w) => !STOPP.has(w.toLowerCase())).join(' ') || frage;
  const p = new URLSearchParams({ action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: kern, gsrlimit: '3', gsrnamespace: '0', prop: 'extracts|info', exintro: '1', explaintext: '1', exsentences: '4', inprop: 'url' });
  const r = await holen('https://de.wikipedia.org/w/api.php?' + p);
  if (!r.ok) throw new Error('Wikipedia antwortet nicht (' + r.status + ')');
  const seiten = Object.values((await r.json()).query?.pages || {}).sort((a, b) => a.index - b.index);
  return seiten.filter((s) => s.extract).map((s) => ({ titel: s.title, url: s.fullurl, text: s.extract.trim(), art: 'web' }));
}
