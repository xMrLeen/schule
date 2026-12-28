// Liest inhalt/ einmal je Bau. Alles, was die Seiten wissen, kommt von hier.
import fs from 'node:fs';
import path from 'node:path';
import { lies } from '../../../kern/kapitel.mjs';
import { render, abschnitte } from '../../../kern/markdown.mjs';
import { dateiText } from '../../../kern/auszug-datei.mjs';

const wurzel = path.resolve(process.cwd(), process.env.INHALT || 'inhalt');
const json = (p) => JSON.parse(fs.readFileSync(path.join(wurzel, p), 'utf8'));
export const basis = import.meta.env?.BASE_URL?.replace(/\/$/, '') ?? '/schule';
export const zwei = (n) => String(n).padStart(2, '0');

export function seite() { return json('seite.json'); }

export function module() {
  return seite().module.map((id) => {
    const m = json(`${id}/modul.json`), url = `${basis}/${id}/`;
    const kapitel = m.kapitel.map((datei, i) => {
      const { kopf, text } = lies(fs.readFileSync(path.join(wurzel, id, `${datei}.md`), 'utf8'));
      return { ...kopf, id: datei, nr: zwei(i + 1), text, url: `${url}${datei}/`, modul: id };
    });
    const qp = path.join(wurzel, id, 'quiz.json');
    const quiz = fs.existsSync(qp) ? json(`${id}/quiz.json`) : { fragen: [] };
    return { ...m, id, url, kapitel, quiz };
  });
}
export const aktive = () => module().filter((m) => m.status === 'aktiv' && m.kapitel.length);

/** Pfade aus dem Markdown auf Adressen der Seite umschreiben */
const umschreiben = (modul) => (p) => {
  if (/^(#|\/|[a-z]+:)/i.test(p)) return p;
  const [datei, anker] = p.split('#');
  return `${basis}/${modul}/${datei.replace(/\.md$/, '/')}${anker ? '#' + anker : ''}`;
};
export function kapitelHtml(k) {
  return render(k.text, {
    pfad: umschreiben(k.modul),
    svg: (p) => { const d = path.join(wurzel, k.modul, p); return fs.existsSync(d) ? fs.readFileSync(d, 'utf8') : null; },
  });
}
export const quelleUrl = (k, q) => q.url || (q.datei ? `${basis}/${k.modul}/${q.datei.split('/').map(encodeURIComponent).join('/')}` : null);

/** Dateien, die mit auf die Seite kommen: nur was in inhalt/<modul>/grafiken und quellen liegt */
export function dateien() {
  return module().flatMap((m) => ['grafiken', 'quellen'].flatMap((o) => {
    const d = path.join(wurzel, m.id, o);
    return fs.existsSync(d) ? fs.readdirSync(d).filter((n) => !n.startsWith('.')).map((n) => ({ pfad: `${m.id}/${o}/${n}`, voll: path.join(d, n) })) : [];
  }));
}

/** Alles, was der Chat durchsuchen darf: Kapitel, Quizfragen und die veröffentlichten Dateien. */
export async function suchEintraege() {
  const aus = [];
  let pdfjs;
  for (const m of aktive()) {
    for (const k of m.kapitel) {
      aus.push(...abschnitte(k.text).map((a) => ({
        art: 'kapitel', ort: `${m.nummer} ${k.titel}${a.ober ? ' › ' + a.ober : ''}`, titel: a.titel || k.titel, text: a.text, url: k.url + (a.id ? '#' + a.id : ''),
      })));
      for (const q of k.quellen.filter((q) => q.datei)) {
        pdfjs ??= await import('pdfjs-dist/legacy/build/pdf.mjs');
        const voll = path.join(wurzel, m.id, q.datei);
        for (const s of await dateiText(voll, new Uint8Array(fs.readFileSync(voll)), pdfjs)) {
          aus.push({ art: 'quelle', ort: `${m.nummer} ${k.titel}`, titel: `${q.titel}, Seite ${s.seite}`, text: s.text, url: quelleUrl(k, q) + (/\.pdf$/i.test(q.datei) ? `#page=${s.seite}` : '') });
        }
      }
    }
    for (const f of m.quiz.fragen) if (f.erklaerung) {
      const k = m.kapitel.find((k) => k.id === f.kapitel);
      const antwort = f.antworten ? f.richtig.map((i) => f.antworten[i]).join(', ') : f.loesung[0];
      aus.push({ art: 'quiz', ort: `${m.nummer} Quiz`, titel: f.frage, text: `${antwort}. ${f.erklaerung}`, url: k ? k.url : `${m.url}quiz/` });
    }
  }
  return aus;
}
