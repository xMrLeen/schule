// Markdown-Feld (CodeMirror) mit Schaltflächen und die Vorschau daneben
import { EditorState, Compartment } from '@codemirror/state';
import { EditorView, keymap, drawSelection, placeholder } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { search, searchKeymap } from '@codemirror/search';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { render, KAESTEN, slug } from '../../kern/markdown.mjs';
import { ARTEN } from '../../kern/kapitel.mjs';
import { h, S, text, nurIcon, menue, ruf, sicher, icon } from './basis.js';

const farben = HighlightStyle.define([
  { tag: t.heading, fontWeight: '680', color: 'var(--text)' }, { tag: t.heading2, fontSize: '1.25em', fontWeight: '680' }, { tag: t.heading3, fontSize: '1.1em', fontWeight: '680' },
  { tag: t.strong, fontWeight: '700' }, { tag: t.emphasis, fontStyle: 'italic' }, { tag: [t.link, t.url], color: 'var(--himmel)' },
  { tag: t.monospace, fontFamily: 'var(--mono)', fontSize: '.92em', color: 'var(--akzent)' }, { tag: [t.processingInstruction, t.contentSeparator], color: 'var(--text3)' }, { tag: t.quote, color: 'var(--text2)' },
]);
const aussehen = EditorView.theme({
  '&': { height: '100%', fontSize: '15px', color: 'var(--text)' }, '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--schrift)', lineHeight: '1.65', overflow: 'auto' }, '.cm-content': { padding: '22px 26px 40vh', caretColor: 'var(--akzent)', maxWidth: '78ch' }, '.cm-line': { padding: '0' },
  '.cm-cursor': { borderLeftColor: 'var(--akzent)', borderLeftWidth: '2px' }, '.cm-placeholder': { color: 'var(--text3)' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { background: 'color-mix(in srgb,var(--himmel) 34%,transparent)' },
  '.cm-panels': { background: 'var(--matt)', color: 'var(--text)', borderColor: 'var(--linie)' }, '.cm-panel.cm-search': { padding: '10px 14px', fontFamily: 'var(--schrift)' },
  '.cm-textfield': { background: 'var(--glas2)', border: '1px solid var(--linie2)', borderRadius: '8px', padding: '5px 9px', fontSize: '14px' }, '.cm-button': { background: 'var(--glas2)', backgroundImage: 'none', border: '1px solid var(--linie)', borderRadius: '8px', padding: '5px 10px', fontSize: '13px', color: 'inherit' },
  '.cm-searchMatch': { background: 'color-mix(in srgb,var(--gelb) 34%,transparent)' }, '.cm-searchMatch-selected': { background: 'color-mix(in srgb,var(--gelb) 62%,transparent)' },
});
const deutsch = EditorState.phrases.of({ Find: 'Suchen', Replace: 'Ersetzen', next: 'weiter', previous: 'zurück', all: 'alle', 'match case': 'Gross/klein', 'by word': 'ganzes Wort', regexp: 'Regex', replace: 'ersetzen', 'replace all': 'alle ersetzen', close: 'schliessen' });

const zeilenAn = (view, vor) => {
  const { state } = view, { from, to } = state.selection.main, a = state.doc.lineAt(from).number, b = state.doc.lineAt(to).number, aend = [];
  const zeilen = []; for (let n = a; n <= b; n++) zeilen.push(state.doc.line(n));
  const alle = zeilen.every((z, i) => z.text.startsWith(vor(i)));
  zeilen.forEach((z, i) => { const alt = /^(#{1,6}\s+|[-*]\s+|\d+\.\s+)?/.exec(z.text)[0]; aend.push({ from: z.from, to: z.from + alt.length, insert: alle ? '' : vor(i) }); });
  view.dispatch({ changes: aend, scrollIntoView: true }); view.focus();
};
const umschliess = (view, a, b, leer) => {
  const { from, to } = view.state.selection.main, s = view.state.sliceDoc(from, to);
  if (s && view.state.sliceDoc(from - a.length, from) === a && view.state.sliceDoc(to, to + b.length) === b) view.dispatch({ changes: [{ from: from - a.length, to: from }, { from: to, to: to + b.length }] });
  else view.dispatch({ changes: { from, to, insert: a + (s || leer) + b }, selection: { anchor: from + a.length, head: from + a.length + (s || leer).length } });
  view.focus();
};
/** Setzt einen Block mit Leerzeilen darum an die Stelle des Cursors (oder an `ort`). */
export function block(view, s, { ort, waehl } = {}) {
  const { doc } = view.state, z = doc.lineAt(ort ?? view.state.selection.main.to), leer = !z.text.trim(), an = leer ? z.from : z.to;
  const davor = leer ? (z.number > 1 && doc.line(z.number - 1).text.trim() ? '\n' : '') : '\n\n', danach = z.number < doc.lines && doc.line(z.number + 1).text.trim() ? '\n' : '';
  const i = waehl ? s.indexOf(waehl) : -1, start = an + davor.length;
  view.dispatch({ changes: { from: an, to: z.to, insert: davor + s + danach }, selection: i >= 0 ? { anchor: start + i, head: start + i + waehl.length } : { anchor: start + s.length }, scrollIntoView: true });
  view.focus();
}

export function textfeld({ inhalt, darf, beiAenderung, beiScroll, speichern, bilder, dateien, bildWaehlen, quellen }) {
  const lesen = new Compartment();
  const taste = (f) => (v) => { if (!v.state.readOnly) f(v); return true; };
  const tun = {
    h2: (v) => zeilenAn(v, () => '## '), h3: (v) => zeilenAn(v, () => '### '), fett: (v) => umschliess(v, '**', '**', 'wichtig'),
    liste: (v) => zeilenAn(v, () => '- '), zahlen: (v) => zeilenAn(v, (i) => i + 1 + '. '), link: (v) => umschliess(v, '[', '](https://)', 'Text'),
  };
  const view = new EditorView({
    state: EditorState.create({
      doc: inhalt,
      extensions: [
        lesen.of([EditorState.readOnly.of(!darf), EditorView.editable.of(darf)]), history(), drawSelection(), EditorView.lineWrapping, markdown({ base: markdownLanguage }), syntaxHighlighting(farben), aussehen, deutsch, search({ top: true }),
        placeholder('Schreib hier. ## macht eine Überschrift, Bilder kannst du hineinziehen oder einfügen.'),
        keymap.of([{ key: 'Mod-s', run: () => (speichern(), true) }, { key: 'Mod-b', run: taste(tun.fett) }, { key: 'Mod-Alt-2', run: taste(tun.h2) }, { key: 'Mod-Alt-3', run: taste(tun.h3) }, ...searchKeymap, ...historyKeymap, ...defaultKeymap]),
        EditorView.contentAttributes.of({ 'aria-label': 'Text des Kapitels', spellcheck: 'true', lang: 'de-CH' }),
        EditorView.updateListener.of((u) => { if (u.docChanged) beiAenderung(); }),
        EditorView.domEventHandlers({
          paste: (e, v) => { const b = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/')); if (!b.length || v.state.readOnly) return false; e.preventDefault(); bilder(b); return true; },
          drop: (e, v) => { const alle = [...e.dataTransfer.files]; if (!alle.length) return false; e.preventDefault(); e.stopPropagation(); if (!v.state.readOnly) { const b = alle.filter((f) => f.type.startsWith('image/')), ort = v.posAtCoords({ x: e.clientX, y: e.clientY }); if (b.length) bilder(b, ort); if (b.length < alle.length) dateien(alle.filter((f) => !b.includes(f))); } return true; },
        }),
      ],
    }),
  });
  view.scrollDOM.addEventListener('scroll', () => beiScroll(), { passive: true });
  const k = (ic, name, f) => nurIcon(ic, name, () => f(view), { onmousedown: (e) => e.preventDefault() });
  const einf = h('button.knopf.still', { type: 'button', onclick: () => menue(einf, [
    ...Object.entries(KAESTEN).map(([art, titel]) => ({ ic: 'kasten', text: `Kasten «${titel}»`, tun: () => block(view, `::: ${art} ${titel}\nText\n:::`, { waehl: 'Text' }) })), '-',
    { ic: 'quiz', text: 'Tabelle', tun: () => block(view, '| Spalte 1 | Spalte 2 |\n|---|---|\n| Wert | Wert |', { waehl: 'Spalte 1' }) },
    { ic: 'rad', text: 'Subnetz-Rechner', tun: () => block(view, '::subnetz') },
  ]) }, icon('kasten'), 'Einfügen', icon('ab'));
  const qu = h('button.knopf.still', { type: 'button', onclick: () => { const q = quellen(); menue(qu, q.length ? q.map((x, i) => ({ text: x.titel || 'Ohne Titel', neben: `Q${i + 1}`, tun: () => { view.dispatch(view.state.replaceSelection(`[Q${i + 1}]`)); view.focus(); } })) : [{ text: 'Dieses Kapitel hat noch keine Quellen', aus: true }]); } }, icon('quelle'), 'Verweis', icon('ab'));
  const leiste = h('div.werkzeuge', { role: 'toolbar', 'aria-label': 'Text gestalten' },
    h('button.knopf.nur.still', { type: 'button', title: 'Überschrift (Ctrl+Alt+2)', 'aria-label': 'Überschrift', onclick: () => tun.h2(view) }, 'H2'), h('button.knopf.nur.still', { type: 'button', title: 'Kleine Überschrift (Ctrl+Alt+3)', 'aria-label': 'Kleine Überschrift', onclick: () => tun.h3(view) }, 'H3'),
    h('button.knopf.nur.still', { type: 'button', title: 'Fett (Ctrl+B)', 'aria-label': 'Fett', onclick: () => tun.fett(view) }, h('b', 'F')), k('liste', 'Liste', tun.liste), k('zahlen', 'Nummerierte Liste', tun.zahlen), k('link', 'Link', tun.link), k('bild', 'Bild einfügen', () => bildWaehlen()), einf, qu);
  const setDarf = (d) => { view.dispatch({ effects: lesen.reconfigure([EditorState.readOnly.of(!d), EditorView.editable.of(d)]) }); leiste.inert = !d; };
  leiste.inert = !darf;
  return { view, leiste, setDarf };
}

/** Überschriften mit Zeile und Anker; ``` überspringen. Damit laufen Text und Vorschau gemeinsam. */
export function ueberschriften(doc) {
  const aus = [], gesehen = {}; let code = false;
  for (let n = 1; n <= doc.lines; n++) {
    const z = doc.line(n).text; if (/^\s*(```|~~~)/.test(z)) code = !code;
    const m = !code && /^#{1,6}\s+(.*?)\s*#*$/.exec(z); if (!m) continue;
    let id = slug(m[1].replace(/\[Q\d+\]/g, '').replace(/[*_`]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')); if (gesehen[id]) id += '-' + ++gesehen[id]; else gesehen[id] = 1;
    aus.push({ n, id });
  }
  return aus;
}

export function vorschau(mod, geheZu) {
  const blatt = h('div.inhalt'), quell = h('div.quellen-vorschau'), kiste = h('div.vorschau.glas', { tabIndex: 0, 'aria-label': 'Vorschau' }, blatt, quell);
  kiste.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a) return; e.preventDefault();
    const z = a.getAttribute('href') || '', m = /(?:^|\/)([a-z0-9-]+)\.md(?:#(.*))?$/.exec(z);
    if (z.startsWith('#')) kiste.querySelector(`[id="${CSS.escape(decodeURIComponent(z.slice(1)))}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else if (/^https?:/.test(z)) sicher(ruf)('url', { url: z }); else if (m && !/^https?:/.test(z)) geheZu(m[1], m[2]);
  });
  const zeig = (md, quellen) => {
    const { html } = render(md, { svg: (p) => text(`inhalt/${mod}/${p}`), pfad: (p) => (/^(grafiken|quellen)\//.test(p) ? `/repo/inhalt/${mod}/${p.split('/').map(encodeURIComponent).join('/')}` : p) });
    const neu = document.createElement('template'); neu.innerHTML = html;
    neu.content.querySelectorAll('[data-werkzeug]').forEach((w) => { w.textContent = 'Subnetz-Rechner. Läuft auf der Webseite.'; });
    // nur ersetzen, was sich geändert hat: Bilder flackern nicht
    const kinder = [...neu.content.children];
    kinder.forEach((k, i) => { const q = k.outerHTML, da = blatt.children[i]; k._q = q; if (!da) blatt.append(k); else if (da._q !== q) da.replaceWith(k); });
    while (blatt.children.length > kinder.length) blatt.lastElementChild.remove();
    quell.replaceChildren(...(quellen.length ? [h('h2', 'Quellen'), h('ol', quellen.map((q, i) => h('li', { id: `quelle-${i + 1}` }, q.url ? h('a', { href: q.url }, q.titel || q.url) : q.titel || 'Ohne Titel', h('small', ' ' + (ARTEN[q.art] || '') + (q.privat ? ', nicht öffentlich' : '')))))] : []));
  };
  return { kiste, zeig };
}
export function koppeln(view, kiste) {
  if (!kiste.offsetParent) return;
  const s = view.scrollDOM, oben = view.lineBlockAtHeight(s.scrollTop - view.documentPadding.top + 4), ueb = ueberschriften(view.state.doc);
  const zeile = view.state.doc.lineAt(oben.from).number, k0 = kiste.getBoundingClientRect().top - kiste.scrollTop;
  const orte = [{ y: 0, z: 0 }, ...ueb.map((u) => { const e = kiste.querySelector(`[id="${CSS.escape(u.id)}"]`); return e && { y: e.getBoundingClientRect().top - k0 - 20, z: view.lineBlockAt(view.state.doc.line(u.n).from).top }; }).filter(Boolean), { y: kiste.scrollHeight - kiste.clientHeight, z: Math.max(view.contentHeight - s.clientHeight, 1) }];
  const jetzt = zeile === 1 && s.scrollTop < 8 ? 0 : s.scrollTop; let i = 0; while (i < orte.length - 2 && orte[i + 1].z <= jetzt) i++;
  const a = orte[i], b = orte[i + 1], anteil = Math.min(1, Math.max(0, (jetzt - a.z) / Math.max(1, b.z - a.z)));
  kiste.scrollTop = a.y + (b.y - a.y) * anteil;
}
