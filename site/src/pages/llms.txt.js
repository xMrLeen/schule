import { aktive, seite } from '../lib/daten.mjs';
export const GET = ({ site }) => {
  const s = seite(), u = (p) => new URL(p, site).href;
  return new Response(`# ${s.titel} (${s.untertitel}): Schulmodule\n\n> Dokumentation der eigenen Schulmodule auf Deutsch. Rohtext als Markdown: ${s.repo}/tree/main/inhalt\n\n` +
    aktive().map((m) => `## ${m.nummer} ${m.titel}\n\n${m.kapitel.map((k) => `- [${k.titel}](${u(k.url)}): ${k.kurz}`).join('\n')}\n`).join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
