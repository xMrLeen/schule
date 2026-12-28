type Frage = { id: number; frage: string; kapitel?: string; antworten?: string[]; richtig?: number[]; loesung?: string[]; erklaerung: string };
type Daten = { modul: string; kapitel: { id: string; titel: string; url: string; n: number }[]; fragen: Frage[] };

const glatt = (s: string) => s.toLowerCase().replace(/\s+/g, '');
const misch = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function start(ort: HTMLElement, daten: Daten) {
  const schluessel = 'schule-quiz-' + daten.modul;
  let kapitel = new URLSearchParams(location.search).get('kapitel') || '';
  if (!daten.kapitel.some((k) => k.id === kapitel)) kapitel = '';
  let liste: Frage[] = [], nr = 0, falsch: Frage[] = [], ganz = false;
  const h = (html: string) => { ort.innerHTML = html; };

  function auswahl() {
    let best: any = null; try { best = JSON.parse(localStorage.getItem(schluessel) || 'null'); } catch { /* egal */ }
    h(`<div class="quiz-start"><fieldset><legend>Was willst du üben?</legend>
      ${[{ id: '', titel: 'Alles gemischt', n: daten.fragen.length }, ...daten.kapitel].map((k) => `<label><input type="radio" name="k" value="${k.id}"${k.id === kapitel ? ' checked' : ''}><span>${k.titel}</span><small>${k.n}</small></label>`).join('')}</fieldset>
      <button class="knopf los gross">Starten</button>${best ? `<p class="fein">Bestes Ergebnis über alles: ${best.richtig} von ${best.von}</p>` : ''}</div>`);
    ort.querySelector('button')!.onclick = () => { kapitel = (ort.querySelector('input:checked') as HTMLInputElement).value; los(daten.fragen.filter((f) => !kapitel || f.kapitel === kapitel), !kapitel); };
  }
  function los(f: Frage[], alles = false) { liste = misch(f); nr = 0; falsch = []; ganz = alles; zeig(); }

  function zeig() {
    const f = liste[nr], mehr = (f.richtig?.length || 0) > 1, k = daten.kapitel.find((k) => k.id === f.kapitel);
    const reihe = f.antworten ? misch(f.antworten.map((_, i) => i)) : [];
    h(`<div class="quiz-lauf"><div class="stand" role="progressbar" aria-valuemin="0" aria-valuemax="${liste.length}" aria-valuenow="${nr}" aria-label="Fortschritt"><i style="transform:scaleX(${nr / liste.length})"></i></div>
      <p class="fein">Frage ${nr + 1} von ${liste.length}${k ? ' · ' + k.titel : ''}</p>
      <form><fieldset><legend tabindex="-1">${f.frage}</legend>
      ${f.antworten ? reihe.map((i) => `<label><input type="${mehr ? 'checkbox' : 'radio'}" name="a" value="${i}"><span>${f.antworten![i]}</span></label>`).join('') + (mehr ? '<p class="fein">Mehrere Antworten sind richtig.</p>' : '') : '<input class="feld" name="t" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Deine Antwort" placeholder="Antwort eintippen">'}
      </fieldset><div class="urteil" role="status"></div><button class="knopf los">Prüfen</button></form></div>`);
    const form = ort.querySelector('form')!, knopf = form.querySelector('button')!, eingaben = [...form.querySelectorAll('input')];
    (f.antworten ? form.querySelector<HTMLElement>('legend')! : eingaben[0]).focus({ preventScroll: true });
    let geprueft = false;
    form.onsubmit = (e) => {
      e.preventDefault();
      if (geprueft) { nr++; nr < liste.length ? zeig() : ende(); return; }
      let gut: boolean;
      if (f.antworten) {
        const wahl = eingaben.filter((x) => x.checked).map((x) => +x.value); if (!wahl.length) return;
        gut = wahl.length === f.richtig!.length && wahl.every((w) => f.richtig!.includes(w));
        eingaben.forEach((x) => { const r = f.richtig!.includes(+x.value); x.parentElement!.classList.add(r ? 'richtig' : x.checked ? 'falsch' : 'aus'); if (r || x.checked) x.parentElement!.insertAdjacentHTML('beforeend', `<small>${r ? 'richtig' : 'falsch'}</small>`); });
      } else {
        if (!eingaben[0].value.trim()) return;
        gut = f.loesung!.some((l) => glatt(l) === glatt(eingaben[0].value)); eingaben[0].classList.add(gut ? 'richtig' : 'falsch');
      }
      geprueft = true; eingaben.forEach((x) => (x.disabled = true)); if (!gut) falsch.push(f);
      const u = form.querySelector('.urteil')!; u.className = 'urteil ' + (gut ? 'gut' : 'schlecht');
      u.innerHTML = `<p><b>${gut ? 'Stimmt.' : f.antworten ? 'Noch nicht.' : 'Noch nicht. Richtig ist '}</b>${gut || f.antworten ? '' : `<code></code>`} ${f.erklaerung}${!gut && k ? ` <a href="${k.url}">Kapitel ${k.titel}</a>` : ''}</p>`;
      const c = u.querySelector('code'); if (!gut && !f.antworten && c) c.textContent = f.loesung![0];
      knopf.textContent = nr + 1 < liste.length ? 'Weiter' : 'Auswertung'; knopf.focus({ preventScroll: true }); knopf.scrollIntoView({ block: 'nearest' });
      ort.querySelector<HTMLElement>('.stand i')!.style.transform = `scaleX(${(nr + 1) / liste.length})`;
    };
  }

  function ende() {
    const gut = liste.length - falsch.length;
    if (ganz) try { const b = JSON.parse(localStorage.getItem(schluessel) || 'null'); if (!b || gut / liste.length >= b.richtig / b.von) localStorage.setItem(schluessel, JSON.stringify({ richtig: gut, von: liste.length })); } catch { /* egal */ }
    const luecken = daten.kapitel.map((k) => ({ ...k, f: falsch.filter((f) => f.kapitel === k.id).length })).filter((k) => k.f).sort((a, b) => b.f - a.f);
    h(`<div class="quiz-ende"><p class="ergebnis" tabindex="-1"><b>${gut}</b> von ${liste.length} richtig</p>
      ${luecken.length ? `<p>Hier lohnt sich Nachlesen:</p><ul>${luecken.map((k) => `<li><a href="${k.url}">${k.titel}</a><small>${k.f} falsch</small></li>`).join('')}</ul>` : '<p>Alles richtig. Dieses Thema sitzt.</p>'}
      <div class="tun">${falsch.length ? '<button class="knopf los" data-w="falsch">Nur die falschen nochmals</button>' : ''}<button class="knopf" data-w="neu">Neu auswählen</button></div></div>`);
    ort.querySelector<HTMLElement>('.ergebnis')!.focus();
    ort.querySelectorAll<HTMLButtonElement>('[data-w]').forEach((b) => (b.onclick = () => (b.dataset.w === 'falsch' ? los(falsch) : auswahl())));
  }
  auswahl();
}
