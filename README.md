# Schule

Meine Schulmodule als Webseite, dazu der Kite School Editor, mit dem ich sie pflege.

- **Webseite:** https://xmrleen.github.io/schule/
- **Meine andere Seite:** https://xmrleen.github.io/website/

## Was wo liegt

| Ordner | Inhalt |
|---|---|
| `inhalt/` | alle Texte, Grafiken, Quellen und Quizfragen. Die einzige Quelle für Webseite, Chat und Editor |
| `kern/` | gemeinsamer Code: Markdown-Renderer, Suche, Kite-Farben |
| `site/` | Webseite (Astro) |
| `editor/` | Kite School Editor (Rust, WebView2) mit Claude Code als Chat |
| `docs/` | Dokumentation |
| `privat/` | Unterlagen nur auf dem PC. Nicht im Repo |

## Loslegen

```
npm install
npm run dev        # Webseite auf http://localhost:4321/schule/
npm run build      # prüft inhalt/ und baut nach dist/
npm test
npm run editor     # baut den Editor
```

Es braucht Node 22 oder neuer, für den Editor zusätzlich Rust und Git für Windows.

## Mehr

- [Neues Modul oder Kapitel anlegen](docs/NEUES-MODUL.md)
- [Format der Inhalte](docs/INHALT-FORMAT.md)
- [Aufbau und Entscheide](docs/AUFBAU.md)
- [Veröffentlichen](docs/VEROEFFENTLICHEN.md)
- [Chat auf der Webseite und im Editor](docs/CHAT.md)
- [Sicherheit und Anmeldung](docs/SICHERHEIT.md)
- [Editor](editor/README.md)
