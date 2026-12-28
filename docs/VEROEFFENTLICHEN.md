# Veröffentlichen

Jeder Push auf `main` startet `.github/workflows/seite.yml`: Inhalte prüfen, Tests, bauen, das Ergebnis auf den Zweig `gh-pages` legen. GitHub Pages zeigt diesen Zweig. Schlägt die Prüfung fehl, bleibt die alte Version online.

Zeigt GitHub die Seite nicht: Settings, Pages, Source «Deploy from a branch», Zweig `gh-pages`, Ordner `/ (root)`.

Von Hand starten: Reiter Actions, «Webseite», «Run workflow».

Andere Adresse: `site` und `base` in `site/astro.config.mjs`, `SEITE` und `ERLAUBT` in `worker/wrangler.toml`.
