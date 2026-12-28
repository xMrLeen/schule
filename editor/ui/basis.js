// Verbindung zu Rust, gemeinsamer Stand, kleine Bausteine der Oberfläche
import { lies } from '../../kern/kapitel.mjs';

let nr = 0;
const offen = new Map();
export const ruf = (cmd, args = {}) => new Promise((ja, nein) => { offen.set(++nr, [ja, nein]); window.ipc.postMessage(JSON.stringify({ id: nr, cmd, args })); });
window.__antwort = (id, ok, wert) => { const o = offen.get(id); offen.delete(id); if (o) ok ? o[0](wert) : o[1](new Error(wert)); };

export const S = { lage: null, einst: {}, version: '', dateien: new Map(), ort: { art: 'leer' }, stand: { aenderungen: [], wartet: [] }, pruefe: false };

/* ── DOM ── */
export function h(was, eig, ...kinder) {
  const [tag, ...kl] = was.split('.');
  const e = document.createElement(tag || 'div');
  if (kl.length) e.className = kl.join(' ');
  if (eig instanceof Node || typeof eig === 'string' || Array.isArray(eig)) { kinder.unshift(eig); eig = null; }
  for (const [k, v] of Object.entries(eig || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className += ' ' + v;
    else if (k in e && !['list', 'form', 'role'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kinder.flat(3).filter((k) => k != null && k !== false));
  return e;
}
const ICONS = {
  suche: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', leiste: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', zu: '<path d="m6 6 12 12M18 6 6 18"/>', rad: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  chat: '<path d="M20 11.500a7.800 7.800 0 0 1-11.400 6.900L4 20l1.600-4.500A7.800 7.800 0 1 1 20 11.500Z"/>',
  sync: '<path d="M12 19V6M6.5 11 12 5.5 17.5 11"/>', schloss: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  auf: '<path d="m6 15 6-6 6 6"/>', ab: '<path d="m6 9 6 6 6-6"/>', rechts: '<path d="m9 6 6 6-6 6"/>', korb: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10 11v5M14 11v5"/>',
  stift: '<path d="m5 19 1-4L16 5l3 3L9 18z"/>', quiz: '<path d="M4 6.5h2M4 12h2M4 17.5h2"/><path d="M10 6.5h10M10 12h10M10 17.5h6"/>', h: '<path d="M5 5v14M13 5v14M5 12h8M17 12l2.5-1.5V19"/>',
  liste: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="17.5" r=".8"/>',
  zahlen: '<path d="M10 6.5h10M10 12h10M10 17.5h10M4 5.5l1.5-1v5M4 14.5c0-1.5 2.5-1.5 2.5 0 0 1-2.5 2-2.5 3.5h2.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>', bild: '<rect x="3.500" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.500"/><path d="m4.500 17 4.500-4 3 2.500 3.500-3.500 4.500 4"/>',
  kasten: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 9.500h5M8 13.500h8"/>', quelle: '<path d="M7 4.500h7l4 4v11H7z"/><path d="M14 4.500v4h4M10 13h5M10 16h5"/>', ordner: '<path d="M3.500 7a2 2 0 0 1 2-2H10l2 2.500h6.500a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  web: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c5 5 5 11 0 16-5-5-5-11 0-16"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', griff: '<circle cx="9" cy="7" r=".6"/><circle cx="15" cy="7" r=".6"/><circle cx="9" cy="12" r=".6"/><circle cx="15" cy="12" r=".6"/><circle cx="9" cy="17" r=".6"/><circle cx="15" cy="17" r=".6"/>',
  mehr: '<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>', raus: '<path d="M10 5H6.500A1.500 1.500 0 0 0 5 6.500v11A1.500 1.500 0 0 0 6.500 19H10M14 8l4 4-4 4M18 12H9"/>', zurueck: '<path d="M9 6 4.500 10.500 9 15M4.500 10.500H15a4.500 4.500 0 0 1 0 9h-3"/>',
};
export function icon(n) { const t = document.createElement('template'); t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`; return t.content.firstChild; }
export function drachen(g = 26) {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="drachen" width="${g}" height="${g}" viewBox="0 0 1000 1000" aria-hidden="true"><path class="segel" d="M729.2 24.1Q757.3 20 741 43.2L258.3 732.6Q242 755.8 243 727.5L262.5 121Q263.4 92.700 291.500 88.500Z"/><path d="M785.500 74.400Q801.800 51.200 807.500 79L896.700 512.300Q902.500 540.100 876.100 550.700L312.900 776.500Q286.600 787 302.800 763.800Z"/><path d="M178.400 807.600Q185.700 797.200 196.100 804.500L256.600 846.800Q267 854.100 259.700 864.600L186.200 969.500Q178.900 980 168.400 972.700L108 930.400Q97.500 923.100 104.900 912.600Z"/></svg>`;
  return t.content.firstChild;
}
export const knopf = (text, tun, { art = '', ic, ...eig } = {}) => h('button.knopf', { type: 'button', class: art, onclick: tun, ...eig }, ic && icon(ic), text);
export const nurIcon = (ic, name, tun, eig = {}) => h('button.knopf.nur.still', { type: 'button', title: name, 'aria-label': name, onclick: tun, ...eig }, icon(ic));
export const feld = (name, eingabe, hilfe) => { const id = 'f' + ++nr; eingabe.id = id; return h('div.zeile', h('label', { htmlFor: id }, name), eingabe, hilfe && h('p.hilfe', hilfe)); };
export const wahl = (werte, jetzt, tun) => { const s = h('select.feld', { onchange: () => tun(s.value) }, Object.entries(werte).map(([v, t]) => h('option', { value: v, selected: v === String(jetzt) }, t))); return s; };
export function schalter(werte, jetzt, tun, name) {
  const b = h('div.schalter', { role: 'radiogroup', 'aria-label': name });
  const setz = (v) => [...b.children].forEach((k) => { const an = k.dataset.v === v; k.setAttribute('aria-checked', an); k.tabIndex = an ? 0 : -1; });
  Object.entries(werte).forEach(([v, t]) => b.append(h('button', { type: 'button', role: 'radio', 'data-v': v, onclick: () => { setz(v); tun(v); } }, t)));
  b.addEventListener('keydown', (e) => {
    const r = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!r) return;
    e.preventDefault(); const l = [...b.children], k = l[(l.indexOf(document.activeElement) + r + l.length) % l.length]; k.focus(); k.click();
  });
  setz(String(jetzt)); b.setz = setz; return b;
}

/* ── Meldungen, Dialoge, Menüs ── */
export function meldung(text, { tun, was, fehler } = {}) {
  const m = h('div.meldung', { class: fehler ? 'fehler' : '', role: fehler ? 'alert' : null }, h('span', text), tun && h('button', { type: 'button', onclick: () => { weg(); tun(); } }, was), fehler && nurIcon('zu', 'Schliessen', () => weg()));
  const weg = () => { m.classList.add('geht'); setTimeout(() => m.remove(), 180); };
  const alle = document.getElementById('meldungen'); while (alle.children.length > 2) alle.firstChild.remove();
  alle.append(m); setTimeout(weg, fehler ? 12000 : tun ? 9000 : 3200);
}
export const fehler = (e) => meldung(e?.message || String(e), { fehler: true });
export const sicher = (f) => async (...a) => { try { return await f(...a); } catch (e) { fehler(e); } };

/** Öffnet einen Dialog; das Versprechen gibt den Wert des Knopfs zurück, null bei Esc. */
export function dialog(titel, inhalt, knoepfe = [], { breit, klasse = '' } = {}) {
  return new Promise((fertig) => {
    let wert = null;
    const d = h('dialog', { class: (breit ? 'breit ' : '') + klasse, 'aria-label': titel });
    d.ende = (v) => { wert = v; d.close(); };
    const form = h('form', { onsubmit: (e) => { e.preventDefault(); const los = d.querySelector('.knopf.los'); if (los && !los.disabled) los.click(); } },
      titel && h('h2', titel), typeof inhalt === 'function' ? inhalt(d) : inhalt,
      knoepfe.length > 0 && h('div.dialog-fuss', knoepfe.map((k) => knopf(k.text, () => { if (!k.pruef || k.pruef()) d.ende(k.wert); }, { art: k.art || '' }))));
    d.append(form);
    d.addEventListener('close', () => { d.remove(); fertig(wert); });
    d.addEventListener('mousedown', (e) => { if (e.target === d) d.close(); });
    document.body.append(d); d.showModal();
    (d.querySelector('[autofocus]') || d.querySelector('input,textarea') || d.querySelector('.knopf.los') || d).focus();
  });
}
export const frage = (titel, text, ja, { gefahr } = {}) => dialog(titel, h('p.dialog-text', text), [{ text: 'Abbrechen', wert: false, art: 'still' }, { text: ja, wert: true, art: gefahr ? 'gefahr' : 'los' }]);
export function fragText(titel, felder, ja) {
  const ein = felder.map((f) => h('input.feld', { value: f.wert || '', placeholder: f.platz || '', spellcheck: false, oninput: () => f.beim?.(ein) }));
  return dialog(titel, h('div.felder', felder.map((f, i) => feld(f.name, ein[i], f.hilfe))), [{ text: 'Abbrechen', wert: null, art: 'still' }, { text: ja, wert: true, art: 'los', pruef: () => { const i = felder.findIndex((f, n) => !f.leer && !ein[n].value.trim()); if (i >= 0) ein[i].focus(); return i < 0; } }])
    .then((v) => v && ein.map((e) => e.value.trim()));
}
export function menue(anker, eintraege) {
  document.querySelector('.menue')?.hidePopover();
  const m = h('div.menue', { popover: 'auto', role: 'menu' }, eintraege.map((e) => e === '-' ? h('hr') : h('button', { type: 'button', role: 'menuitem', class: e.gefahr ? 'gefahr' : '', disabled: e.aus, onclick: () => { m.hidePopover(); e.tun(); } }, e.ic && icon(e.ic), h('span', e.text), e.neben && h('small', e.neben))));
  document.body.append(m); m.showPopover();
  const r = anker.getBoundingClientRect(), b = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - b.width - 8)) + 'px';
  m.style.top = (r.bottom + 6 + b.height > innerHeight ? Math.max(8, r.top - b.height - 6) : r.bottom + 6) + 'px';
  m.querySelector('button:not(:disabled)')?.focus();
  m.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const l = [...m.querySelectorAll('button:not(:disabled)')]; l[(l.indexOf(document.activeElement) + d + l.length) % l.length].focus(); });
  m.addEventListener('toggle', (e) => { if (e.newState === 'closed') { const drin = m.contains(document.activeElement); m.remove(); if (drin) anker.focus(); } });
}

/** Zeilen mit der Maus ziehen oder mit Alt+Pfeil verschieben. Zeilen sind die Kinder mit data-zeile. */
export function sortierbar(kiste, fertig, griff) {
  const zeilen = () => [...kiste.children].filter((k) => 'zeile' in k.dataset);
  kiste.addEventListener('keydown', (e) => {
    const d = e.altKey && { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return;
    const z = zeilen(), von = z.findIndex((k) => k.contains(document.activeElement)), nach = von + d;
    if (von < 0) return; e.preventDefault(); e.stopPropagation(); if (nach >= 0 && nach < z.length) fertig(von, nach, true);
  });
  kiste.addEventListener('pointerdown', (e) => {
    if (e.button || !S.darf || (griff && !e.target.closest(griff)) || (!griff && e.target.closest('input,textarea,select'))) return;
    const z = zeilen(), z0 = z.find((k) => k.contains(e.target)); if (!z0) return;
    const von = z.indexOf(z0), orte = z.map((k) => k.getBoundingClientRect()); let nach = von, zieht = false;
    const zug = (m) => {
      const dy = m.clientY - e.clientY;
      if (!zieht) { if (Math.abs(dy) < 5) return; zieht = true; kiste.classList.add('zieht'); z0.classList.add('gezogen'); }
      z0.style.transform = `translateY(${dy}px)`;
      const mitte = orte[von].top + orte[von].height / 2 + dy;
      nach = orte.reduce((n, o, i) => (i < von ? mitte < o.top + o.height / 2 ? Math.min(n, i) : n : i > von && mitte > o.top + o.height / 2 ? Math.max(n, i) : n), von);
      z.forEach((k, i) => { if (k !== z0) k.style.transform = i > von && i <= nach ? `translateY(${-orte[von].height}px)` : i < von && i >= nach ? `translateY(${orte[von].height}px)` : ''; });
    };
    const aus = (m) => {
      removeEventListener('pointermove', zug); removeEventListener('pointerup', aus); removeEventListener('pointercancel', aus);
      if (!zieht) return;
      kiste.classList.remove('zieht'); z.forEach((k) => { k.style.transform = ''; k.classList.remove('gezogen'); });
      const schluck = (c) => { c.stopPropagation(); c.preventDefault(); }; addEventListener("click", schluck, { capture: true, once: true });
      setTimeout(() => removeEventListener("click", schluck, true), 0);
      if (m.type === 'pointerup' && nach !== von) fertig(von, nach, false);
    };
    addEventListener('pointermove', zug); addEventListener('pointerup', aus); addEventListener('pointercancel', aus);
  });
}
export const umordnen = (l, von, nach) => { const n = [...l]; n.splice(nach, 0, ...n.splice(von, 1)); return n; };

/* ── Inhalte ── */
export const text = (pfad) => S.dateien.get(pfad)?.text ?? null;
const json = (pfad, sonst) => { try { return JSON.parse(text(pfad)) ?? sonst; } catch { return sonst; } };
export const seite = () => json('inhalt/seite.json', { module: [] });
export const modul = (id) => ({ nummer: id.toUpperCase(), titel: '', kurz: '', status: 'geplant', ...json(`inhalt/${id}/modul.json`, {}), kapitel: json(`inhalt/${id}/modul.json`, {}).kapitel || [] });
export const kaputt = (pfad) => { const t = text(pfad); if (t == null) return false; try { JSON.parse(t); return false; } catch { return true; } };
export const quiz = (id) => json(`inhalt/${id}/quiz.json`, { fragen: [] });
export const kapitel = (id, slug) => { const t = text(`inhalt/${id}/${slug}.md`); return t == null ? null : lies(t); };
export const module = () => {
  const da = new Set([...S.dateien.keys()].map((p) => /^inhalt\/([^/]+)\/modul\.json$/.exec(p)?.[1]).filter(Boolean)), liste = seite().module.filter((m) => da.has(m));
  return [...liste, ...[...da].filter((m) => !liste.includes(m))];
};
/** Kapiteldateien, die in modul.json fehlen (z.B. nach «Zurückholen») */
export const lose = (id) => [...S.dateien.keys()].map((p) => new RegExp(`^inhalt/${id}/([^/]+)\\.md$`).exec(p)?.[1]).filter((s) => s && !modul(id).kapitel.includes(s));
export const zwei = (n) => String(n).padStart(2, '0');

let kette = Promise.resolve();
/** Schreibt der Reihe nach und nur, wenn auf der Platte noch der bekannte Stand liegt. */
export function schreibe(pfad, inhalt, { ueber } = {}) {
  const lauf = kette.then(async () => {
    const vorher = text(pfad); if (vorher === inhalt && !ueber) return;
    await ruf('schreib', { pfad, text: inhalt, vorher, ueber });
    S.dateien.set(pfad, { ...S.dateien.get(pfad), groesse: inhalt.length, zeit: Date.now(), text: inhalt });
    melde('geschrieben');
  });
  kette = lauf.catch(() => {});
  return lauf;
}
export const schreibJson = async (pfad, wert) => {
  try { await schreibe(pfad, JSON.stringify(wert, null, 2) + '\n'); }
  catch (e) { if (e.message !== 'KONFLIKT') throw e; await laden(); melde('neu'); throw new Error(`${pfad} wurde ausserhalb des Editors geändert. Ich habe die neue Fassung geladen, mach deine Änderung bitte nochmals.`); }
};
export async function laden() { S.dateien = new Map((await ruf('lade')).map(({ pfad, ...d }) => [pfad, d])); }

export const alsBase64 = (blob) => new Promise((ja, nein) => { const l = new FileReader(); l.onload = () => ja(l.result.split(',')[1] || ''); l.onerror = () => nein(new Error('Die Datei liess sich nicht lesen.')); l.readAsDataURL(blob); });
export const sauber = (name) => { const m = /^(.*?)(\.[^.]*)?$/.exec(name.normalize('NFC')); return (m[1].replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '') || 'datei') + (m[2] || '').toLowerCase(); };
export async function legeAb(pfad, blob) {
  if (blob.size > 60e6) throw new Error('Die Datei ist grösser als 60 MB. Das ist für das Repo zu viel.');
  const wo = await ruf('legeAb', { pfad, daten: await alsBase64(blob) });
  const svg = /\.svg$/i.test(wo) && wo.startsWith('inhalt/');
  S.dateien.set(wo, { groesse: blob.size, zeit: Date.now(), text: svg ? await blob.text() : undefined }); melde('geschrieben');
  return wo;
}
export function dateiWaehlen(endungen, mehrere) {
  return new Promise((ja) => { const e = h('input', { type: 'file', accept: endungen, multiple: !!mehrere, hidden: true, onchange: () => { ja([...e.files]); e.remove(); }, oncancel: () => { ja([]); e.remove(); } }); document.body.append(e); e.click(); });
}

/* ── Ereignisse zwischen den Teilen ── */
const hoerer = {};
export const hoere = (was, f) => (hoerer[was] ||= []).push(f);
export const melde = (was, wert) => (hoerer[was] || []).forEach((f) => f(wert));
