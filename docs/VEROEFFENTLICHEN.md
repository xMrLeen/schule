# Veröffentlichen

Jeder Push auf `main` startet `.github/workflows/seite.yml`: Inhalte prüfen, Tests, bauen, auf GitHub Pages legen. Schlägt die Prüfung fehl, bleibt die alte Version online.

**Einmal einrichten:** auf GitHub unter Settings, Pages, Source «GitHub Actions» wählen.

Von Hand starten: Reiter Actions, «Webseite», «Run workflow».

Andere Adresse: `site` und `base` in `site/astro.config.mjs`, `SEITE` und `ERLAUBT` in `worker/wrangler.toml`.
