// Prüft inhalt/ vor jedem Bau: fehlende Dateien, kaputte Verweise, Quizfehler und Dinge, die nicht öffentlich werden dürfen.
import fs from 'node:fs';
import path from 'node:path';
import { lies, geheimes, quizFehler, ARTEN } from '../kern/kapitel.mjs';
import { render, eigeneGrafik } from '../kern/markdown.mjs';
import { dateiText } from '../kern/auszug-datei.mjs';

const W = path.resolve('inhalt'), fehler = [], hinweise = [];
const da = (...p) => fs.existsSync(path.join(W, ...p)), text = (...p) => fs.readFileSync(path.join(W, ...p), 'utf8');
const seite = JSON.parse(text('seite.json'));
const anker = new Map();   // «m129/switching» → Überschriften
const module = seite.module.map((id) => ({ id, ...JSON.parse(text(id, 'modul.json')) }));

for (const d of fs.readdirSync(W, { withFileTypes: true })) if (d.isDirectory() && !seite.module.includes(d.name)) hinweise.push(`inhalt/${d.name} steht nicht in seite.json und erscheint nicht`);
for (const m of module) for (const k of m.kapitel) {
  if (!da(m.id, k + '.md')) { fehler.push(`${m.id}: Kapitel «${k}» steht in modul.json, die Datei fehlt`); continue; }
  anker.set(`${m.id}/${k}`, render(lies(text(m.id, k + '.md')).text).toc.map((t) => t.id));
}
for (const m of module) {
  if (new Set(m.kapitel).size !== m.kapitel.length) fehler.push(`${m.id}: ein Kapitel steht doppelt in modul.json`);
  for (const n of fs.readdirSync(path.join(W, m.id)).filter((n) => n.endsWith('.md'))) if (!m.kapitel.includes(n.slice(0, -3))) hinweise.push(`${m.id}/${n} steht nicht in modul.json und erscheint nicht`);
  for (const k of m.kapitel.filter((k) => da(m.id, k + '.md'))) {
    const wo = `${m.id}/${k}.md`, { kopf, text: t } = lies(text(m.id, k + '.md'));
    if (!kopf.titel) fehler.push(`${wo}: Titel fehlt`);
    if (/^# /m.test(t.replace(/```[\s\S]*?```/g, ''))) fehler.push(`${wo}: «# » ist der Kapiteltitel, im Text bei «## » anfangen`);
    kopf.quellen.forEach((q, i) => {
      if (!q.titel) fehler.push(`${wo}: Quelle ${i + 1} hat keinen Titel`);
      if (!(q.art in ARTEN)) fehler.push(`${wo}: Quelle ${i + 1} hat die unbekannte Art «${q.art}»`);
      if ([q.url, q.datei, q.privat].filter(Boolean).length > 1) fehler.push(`${wo}: Quelle ${i + 1} hat mehr als eines von url, datei, privat`);
      if (q.datei && !da(m.id, q.datei)) fehler.push(`${wo}: Datei «${q.datei}» fehlt`);
    });
    for (const [, n] of t.matchAll(/\[Q(\d+)\]/g)) if (+n > kopf.quellen.length || +n < 1) fehler.push(`${wo}: [Q${n}] zeigt auf keine Quelle`);
    render(t, {
      pfad: (p) => {
        if (/^[a-z]+:|^\//i.test(p)) return p;
        const [d, a] = p.split('#'), ziel = d ? `${m.id}/${d.replace(/\.md$/, '')}` : `${m.id}/${k}`;
        if (!d || d.endsWith('.md')) { if (!anker.has(ziel)) fehler.push(`${wo}: Link auf «${p}» führt ins Leere`); else if (a && !anker.get(ziel).includes(a)) fehler.push(`${wo}: Die Überschrift «#${a}» gibt es in ${ziel} nicht`); }
        else if (!da(m.id, d)) fehler.push(`${wo}: «${p}» fehlt`);
        return p;
      },
      svg: (p) => { if (!da(m.id, p)) { fehler.push(`${wo}: Grafik «${p}» fehlt`); return null; } return text(m.id, p); },
    });
  }
  if (da(m.id, 'quiz.json')) quizFehler(JSON.parse(text(m.id, 'quiz.json')), m.kapitel).forEach((f) => fehler.push(`${m.id}/quiz.json, ${f}`));
}
// nichts Geheimes, auch nicht in Dateien
let pdfjs;
for (const n of fs.readdirSync(W, { recursive: true })) {
  const voll = path.join(W, n); if (!fs.statSync(voll).isFile()) continue;
  let t = '';
  if (/\.(md|json|svg|txt)$/i.test(n)) t = fs.readFileSync(voll, 'utf8');
  else if (/\.(pdf|docx|pptx)$/i.test(n)) { pdfjs ??= await import('pdfjs-dist/legacy/build/pdf.mjs'); t = (await dateiText(n, new Uint8Array(fs.readFileSync(voll)), pdfjs)).map((s) => s.text).join('\n'); }
  geheimes(t).forEach((g) => fehler.push(`inhalt/${n.replace(/\\/g, '/')} enthält ${g}`));
  if (/\.svg$/i.test(n) && /class="g[ "]/.test(t) && !eigeneGrafik(t)) fehler.push(`${n}: Grafik ist beschädigt`);
}
hinweise.forEach((h) => console.log('Hinweis: ' + h));
if (fehler.length) { fehler.forEach((f) => console.error('Fehler: ' + f)); console.error(`\n${fehler.length} Fehler in inhalt/`); process.exit(1); }
console.log(`inhalt/ ist in Ordnung: ${module.length} Module, ${anker.size} Kapitel.`);
