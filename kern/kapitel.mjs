// Kapiteldatei = YAML-Kopf + Markdown. Lesen, schreiben, prüfen; läuft in Node und im Editor.
import YAML from 'yaml';

export function lies(roh) {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(roh);
  if (!m) return { kopf: { titel: '', kurz: '', quellen: [] }, text: roh.replace(/^\uFEFF/, '') };
  const kopf = YAML.parse(m[1]) || {};
  return { kopf: { titel: '', kurz: '', ...kopf, quellen: kopf.quellen || [] }, text: m[2].replace(/^\r?\n/, '') };
}
export function schreib({ kopf, text }) {
  const k = { ...kopf }; if (!k.quellen?.length) delete k.quellen;
  return `---\n${YAML.stringify(k, { lineWidth: 0 })}---\n\n${text.replace(/\r\n/g, '\n').replace(/\s*$/, '')}\n`;
}

export const ARTEN = { unterricht: 'Unterricht', gruppe: 'Gruppenarbeit', pdf: 'PDF', web: 'Web', video: 'Video', buch: 'Buch', norm: 'Norm' };

// Dinge, die nie in ein öffentliches Repo gehören
const GEHEIM = [
  [/\b(neues\s+)?(pw|passwort|password|kennwort)\s*[:=]\s*\S{6,}/i, 'ein Passwort'],
  [/\b(ghp|gho|ghu|ghs|github_pat)_[A-Za-z0-9_]{20,}/, 'ein GitHub-Token'],
  [/\bsk-[A-Za-z0-9_-]{20,}/, 'ein API-Schlüssel'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'ein privater Schlüssel'],
];
export function geheimes(text) { return GEHEIM.filter(([r]) => r.test(text)).map(([, was]) => was); }

/** Prüft eine Quiz-Datei und nennt die Fehler in Worten. */
export function quizFehler(quiz, kapitel) {
  const f = [];
  (quiz.fragen || []).forEach((q, i) => {
    const wo = `Frage ${i + 1}`;
    if (!q.frage) f.push(`${wo}: der Fragetext fehlt`);
    if (q.antworten) {
      if (q.antworten.length < 2) f.push(`${wo}: braucht mindestens zwei Antworten`);
      if (!Array.isArray(q.richtig) || !q.richtig.length || q.richtig.some((n) => !(n in q.antworten))) f.push(`${wo}: richtige Antwort fehlt oder zeigt ins Leere`);
    } else if (!Array.isArray(q.loesung) || !q.loesung.length) f.push(`${wo}: braucht Antworten zum Anklicken oder eine Lösung zum Eintippen`);
    if (q.kapitel && !kapitel.includes(q.kapitel)) f.push(`${wo}: das Kapitel «${q.kapitel}» gibt es nicht`);
  });
  return f;
}
