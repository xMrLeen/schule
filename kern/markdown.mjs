// Der eine Markdown-Renderer. Die Webseite und die Vorschau im Kite School Editor benutzen beide genau diese Datei.
import MarkdownIt from 'markdown-it';

export const KAESTEN = {
  merke: 'Merke',
  beispiel: 'Beispiel',
  achtung: 'Achtung',
  skript: 'Anders als im Skript',
};
export const WERKZEUGE = ['subnetz'];

export function slug(text) {
  return text.toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'abschnitt';
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export { esc };

// Nur Grafiken aus dem eigenen Zeichensatz (class="g") kommen als SVG in die Seite, damit sie Hell und Dunkel mitmachen.
export function eigeneGrafik(svg) {
  if (!svg || !/<svg[^>]*\bclass="g[ "]/.test(svg)) return null;
  return svg
    .replace(/<\?xml[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script\s*>/gi, '').replace(/<foreignObject[\s\S]*?<\/foreignObject\s*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/(xlink:)?href\s*=\s*"\s*javascript:[^"]*"/gi, '')
    .trim();
}

function kaesten(md) {
  md.block.ruler.before('fence', 'kasten', (state, start, end, still) => {
    const zeile = (n) => state.src.slice(state.bMarks[n] + state.tShift[n], state.eMarks[n]).trim();
    const m = /^:::\s*([a-z]+)\s*(.*)$/.exec(zeile(start));
    if (!m || !(m[1] in KAESTEN)) return false;
    if (still) return true;
    let ende = start + 1, tiefe = 1;
    for (; ende < end; ende++) {
      const z = zeile(ende);
      if (/^:::\s*[a-z]/.test(z)) tiefe++;
      else if (/^:::\s*$/.test(z) && --tiefe === 0) break;
    }
    const auf = state.push('kasten_auf', 'aside', 1);
    auf.meta = { art: m[1], titel: m[2] || KAESTEN[m[1]] };
    auf.map = [start, ende]; auf.block = true;
    const alt = [state.lineMax, state.parentType];
    state.lineMax = ende; state.parentType = 'blockquote';
    state.md.block.tokenize(state, start + 1, ende);
    [state.lineMax, state.parentType] = alt;
    state.push('kasten_zu', 'aside', -1).block = true;
    state.line = Math.min(ende + 1, end);
    return true;
  }, { alt: ['paragraph', 'blockquote', 'list'] });
  md.renderer.rules.kasten_auf = (t, i, o, env) => {
    const { art, titel } = t[i].meta;
    return `<aside class="kasten kasten-${art}"><p class="kasten-titel">${md.renderInline(titel, env)}</p>\n`;
  };
  md.renderer.rules.kasten_zu = () => '</aside>\n';
}

function werkzeuge(md) {
  md.block.ruler.before('fence', 'werkzeug', (state, start, _end, still) => {
    const z = state.src.slice(state.bMarks[start] + state.tShift[start], state.eMarks[start]).trim();
    const m = /^::([a-z]+)$/.exec(z);
    if (!m || !WERKZEUGE.includes(m[1])) return false;
    if (still) return true;
    const t = state.push('werkzeug', 'div', 0);
    t.meta = m[1]; t.map = [start, start + 1]; state.line = start + 1;
    return true;
  }, { alt: ['paragraph'] });
  md.renderer.rules.werkzeug = (t, i) => `<div class="werkzeug" data-werkzeug="${t[i].meta}"><noscript>Dieses Werkzeug braucht JavaScript.</noscript></div>\n`;
}

// [Q2] im Text wird ein Verweis auf die zweite Quelle des Kapitels
function quellenverweise(md) {
  md.inline.ruler.before('link', 'quelle', (state, still) => {
    const m = /^\[Q(\d{1,2})\](?!\()/.exec(state.src.slice(state.pos, state.pos + 8));
    if (!m) return false;
    if (!still) { state.pending = state.pending.replace(/ $/, ''); state.push('quelle', '', 0).meta = +m[1]; }
    state.pos += m[0].length;
    return true;
  });
  md.renderer.rules.quelle = (t, i) => `<sup class="qv"><a href="#quelle-${t[i].meta}" aria-label="Quelle ${t[i].meta}">${t[i].meta}</a></sup>`;
}

const md = new MarkdownIt({ html: false, linkify: true, typographer: false });
md.linkify.set({ fuzzyLink: false, fuzzyEmail: false, fuzzyIP: false });
md.use(kaesten).use(werkzeuge).use(quellenverweise);

md.core.ruler.push('ueberschriften', (state) => {
  if (state.inlineMode) return;
  const gesehen = {}, toc = (state.env.toc = []);
  state.tokens.forEach((t, i) => {
    if (t.type !== 'heading_open') return;
    const text = state.tokens[i + 1].children.filter((c) => c.type === 'text' || c.type === 'code_inline').map((c) => c.content).join('');
    let id = slug(text);
    if (gesehen[id]) id += '-' + ++gesehen[id]; else gesehen[id] = 1;
    t.attrSet('id', id);
    toc.push({ id, text, stufe: +t.tag[1] });
  });
});
// ein Bild allein in einem Absatz ist eine Abbildung
md.core.ruler.push('abbildungen', (state) => {
  const T = state.tokens;
  for (let i = 1; i < T.length - 1; i++) {
    const k = T[i].children;
    if (T[i].type === 'inline' && T[i - 1].type === 'paragraph_open' && k?.length === 1 && k[0].type === 'image') {
      T[i - 1].hidden = T[i + 1].hidden = true; k[0].meta = { allein: true };
    }
  }
});
md.renderer.rules.image = (T, i, _o, env) => {
  const t = T[i], src = t.attrGet('src'), titel = t.attrGet('title');
  const alt = t.content;
  const svg = /\.svg$/i.test(src) && env.svg ? eigeneGrafik(env.svg(src)) : null;
  const bild = svg
    ? svg.replace(/<svg/, `<svg role="img" aria-label="${esc(alt)}"`)
    : `<img src="${esc(env.pfad ? env.pfad(src) : src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  if (!t.meta?.allein) return bild;
  return `<figure class="abb${svg ? ' abb-g' : ''}"><div class="abb-bild" tabindex="0">${bild}</div>${titel ? `<figcaption>${md.renderInline(titel, env)}</figcaption>` : ''}</figure>\n`;
};
md.renderer.rules.table_open = () => '<div class="tab" tabindex="0"><table>\n';
md.renderer.rules.table_close = () => '</table></div>\n';
const linkStandard = md.renderer.rules.link_open || ((t, i, o, e, s) => s.renderToken(t, i, o));
md.renderer.rules.link_open = (t, i, o, env, s) => {
  const h = t[i].attrGet('href');
  if (/^https?:/.test(h)) { t[i].attrSet('rel', 'noopener'); t[i].attrJoin('class', 'extern'); }
  else if (env.pfad) t[i].attrSet('href', env.pfad(h));
  return linkStandard(t, i, o, env, s);
};

/** @param {string} text Markdown ohne Kopf
 *  @param {{svg?:(pfad:string)=>string|null, pfad?:(pfad:string)=>string}} [opt] */
export function render(text, opt = {}) {
  const env = { ...opt };
  const html = md.render(text, env);
  return { html, toc: env.toc };
}
export const renderZeile = (text) => md.renderInline(text, {});

/** Markdown in reinen Text, je Überschrift ein Abschnitt. Für die Suche. */
export function abschnitte(text) {
  const env = {}, tokens = md.parse(text, env), aus = [{ id: '', titel: '', ober: '', text: '' }];
  let j = 0, zwei = '';
  const flach = (t) => (t.children || []).map((c) => c.type === 'image' ? c.content + (c.attrGet('title') ? '. ' + c.attrGet('title') : '') : c.type === 'softbreak' || c.type === 'hardbreak' ? ' ' : c.type === 'quelle' ? '' : c.content).join('');
  tokens.forEach((t, i) => {
    const a = aus[aus.length - 1];
    if (t.type === 'heading_open') { const h = env.toc[j++]; if (h.stufe < 3) zwei = h.text; aus.push({ id: h.id, titel: h.text, ober: h.stufe > 2 ? zwei : '', text: '' }); tokens[i + 1].weg = true; }
    else if (t.type === 'inline' && !t.weg) a.text += flach(t) + (tokens[i + 1]?.type === 'th_close' || tokens[i + 1]?.type === 'td_close' ? ' | ' : '\n');
    else if (t.type === 'tr_close') a.text = a.text.replace(/ \| $/, '') + '\n';
    else if (t.type === 'fence' || t.type === 'code_block') a.text += t.content;
    else if (t.type === 'kasten_auf') a.text += t.meta.titel + ': ';
  });
  return aus.map((a) => ({ ...a, text: a.text.trim() })).filter((a) => a.text);
}
