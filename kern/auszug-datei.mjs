// Text aus Unterlagen holen: PDF, PowerPoint, Word, Notizen. pdfjs wird hereingereicht, damit die Datei überall läuft.
import { unzipSync, strFromU8 } from 'fflate';

const xmlText = (x, absatz) => x.replace(new RegExp(`</${absatz}>`, 'g'), '\n').replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/\n{2,}/g, '\n').trim();

/** @returns {Promise<{seite:number,text:string}[]>} */
export async function dateiText(name, bytes, pdfjs) {
  const endung = name.toLowerCase().split('.').pop();
  if (endung === 'pdf') {
    const aufgabe = pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 }), dok = await aufgabe.promise, aus = [];
    for (let i = 1; i <= dok.numPages; i++) {
      const inhalt = await (await dok.getPage(i)).getTextContent();
      aus.push({ seite: i, text: inhalt.items.map((t) => t.str + (t.hasEOL ? '\n' : '')).join('').trim() });
    }
    await aufgabe.destroy();
    return aus.filter((s) => s.text);
  }
  if (endung === 'pptx') {
    const zip = unzipSync(bytes, { filter: (f) => /^ppt\/slides\/slide\d+\.xml$/.test(f.name) });
    return Object.entries(zip).map(([n, b]) => ({ seite: +/(\d+)\.xml$/.exec(n)[1], text: xmlText(strFromU8(b), 'a:p') })).filter((s) => s.text).sort((a, b) => a.seite - b.seite);
  }
  if (endung === 'docx') return [{ seite: 1, text: xmlText(strFromU8(unzipSync(bytes, { filter: (f) => f.name === 'word/document.xml' })['word/document.xml']), 'w:p') }];
  if (['txt', 'md'].includes(endung)) return [{ seite: 1, text: new TextDecoder().decode(bytes) }];
  return [];
}
