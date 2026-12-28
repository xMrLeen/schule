import { netz, gleich, ungleich } from '../lib/subnetz.mjs';

const FARBEN = ['gelb', 'himmel', 'koralle', 'gruen'];
const punkt = (a: number, r: number) => `${(160 + r * Math.sin(a)).toFixed(2)} ${(160 - r * Math.cos(a)).toFixed(2)}`;
function bogen(von: number, bis: number, a: number, i: number) {
  const x = von * 2 * Math.PI, y = Math.min(bis, 0.99999) * 2 * Math.PI, g = y - x > Math.PI ? 1 : 0;
  return `M${punkt(x, a)}A${a} ${a} 0 ${g} 1 ${punkt(y, a)}L${punkt(y, i)}A${i} ${i} 0 ${g} 0 ${punkt(x, i)}Z`;
}

export function start() {
  document.querySelectorAll<HTMLElement>('[data-werkzeug="subnetz"]').forEach((ort, nummer) => {
    ort.innerHTML = `<form class="sn glas"><div class="sn-eingabe">
      <label>Netz<input class="feld" name="netz" value="192.168.10.0/24" inputmode="text" autocomplete="off" spellcheck="false"></label>
      <fieldset class="umschalter"><legend class="sprung">Aufteilung</legend><label><input type="radio" name="art${nummer}" value="gleich" checked><span>Gleich gross</span></label><label><input type="radio" name="art${nummer}" value="ungleich"><span>Nach Geräten</span></label></fieldset>
      <label data-bei="gleich">Anzahl Teile<input class="feld" name="teile" type="number" min="1" max="64" value="4"></label>
      <label data-bei="ungleich" hidden>Geräte je Netz<input class="feld" name="geraete" value="100, 40, 25, 10" autocomplete="off"></label>
      <p class="fein" role="status"></p></div>
      <svg class="g g-schmal sn-kreis" viewBox="0 0 320 320" role="img"></svg>
      <div class="tab sn-tab" tabindex="0"><table><thead><tr><th>Netzadresse</th><th>Erster Host</th><th>Letzter Host</th><th>Broadcast</th><th>Maske</th></tr></thead><tbody></tbody></table></div></form>`;
    const f = ort.querySelector('form')!, wert = (n: string) => (f.querySelector(`[name=${n}]`) as HTMLInputElement).value;
    const svg = f.querySelector('svg.sn-kreis')!, tb = f.querySelector('tbody')!, sag = f.querySelector('[role=status]')!;
    const rechne = () => {
      const art = (f.querySelector('[type=radio]:checked') as HTMLInputElement).value;
      f.querySelectorAll<HTMLElement>('[data-bei]').forEach((e) => (e.hidden = e.dataset.bei !== art));
      const n: any = netz(wert('netz')), zahlen = wert('geraete').split(/[^\d]+/).filter(Boolean).map(Number).filter((x) => x > 0);
      const r: any = n.fehler ? n : art === 'gleich' ? gleich(n, Math.floor(+wert('teile'))) : zahlen.length ? ungleich(n, zahlen.slice(0, 32)) : { fehler: 'Schreib auf, wie viele Geräte jedes Netz braucht, zum Beispiel 100, 40, 25, 10.' };
      sag.classList.toggle('fehler', !!r.fehler);
      if (r.fehler) { sag.textContent = r.fehler; return; }
      const frei = art === 'gleich' ? r.netze.filter((x: any) => x.frei).length : r.rest;
      sag.textContent = (n.verschoben ? `Das Netz beginnt bei ${r.netze[0].netz}. ` : '') + (art === 'gleich'
        ? `${r.netze.length} Netze mit je ${r.netze[0].hosts} Hosts.${frei ? ` ${frei} davon bleiben frei, weil es immer eine Zweierpotenz ist.` : ''}`
        : `Je Netz sind Netzadresse, Broadcast und ein Router eingerechnet. ${frei ? `${frei} Adressen bleiben frei.` : 'Alles ist vergeben.'}`);
      const teil = (x: any, i: number) => {
        const a = (x.start - n.start) / n.groesse, b = a + x.groesse / n.groesse, m = (a + b) * Math.PI;
        const [tx, ty] = punkt(m, 108).split(' ');
        return `<path class="${x.frei ? 'f-leer strich' : 't-' + FARBEN[i % 4]}" d="${bogen(a, b, 150, 66)}"><title>${x.netz}/${x.praefix}</title></path>` + (b - a >= 1 / 17 ? `<text class="mitte" x="${tx}" y="${ty}" dy="5">/${x.praefix}</text>` : '');
      };
      const alle = [...r.netze]; if (r.rest) alle.push({ start: n.start + n.groesse - r.rest, groesse: r.rest, praefix: '', netz: 'frei', frei: true });
      svg.innerHTML = alle.map(teil).join('').replace(/<text[^>]*>\/<\/text>/g, '') + `<text class="mitte titel" x="160" y="158">${n.groesse.toLocaleString('de-CH')}</text><text class="mitte leise" x="160" y="177">Adressen</text>`;
      svg.setAttribute('aria-label', `Kreisdiagramm: ${r.netze.map((x: any) => `${x.netz}/${x.praefix}`).join(', ')}`);
      tb.innerHTML = r.netze.map((x: any, i: number) => `<tr${x.frei ? ' class="frei"' : ''}><td><i class="farbe ${x.frei ? '' : FARBEN[i % 4]}"></i>${x.netz}/${x.praefix}${x.geraete ? `<small>für ${x.geraete} Geräte</small>` : x.frei ? '<small>frei</small>' : ''}</td><td>${x.erste}</td><td>${x.letzte}</td><td>${x.broadcast ?? 'keine'}</td><td>${x.maske}</td></tr>`).join('');
    };
    f.addEventListener('input', rechne); f.addEventListener('submit', (e) => e.preventDefault()); rechne();
  });
}
