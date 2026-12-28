# Chat und Sprachmodell

## Reihenfolge

1. Die Frage wird in den eigenen Unterlagen gesucht: Kapitel, Quizfragen und veröffentlichte Dateien (`/suche.json`, entsteht beim Bau).
2. Steht dort genug dazu, kommt die Antwort von dort, mit Link zur Stelle.
3. Erst sonst wird das Web gefragt. Die Antwort sagt immer dazu, welche der beiden Stufen es war.

«Genug» heisst: Eine Stelle deckt mindestens 60 % der Frage ab, wobei seltene Wörter mehr zählen (`SCHWELLE` in `kern/suche.mjs`).

Private Unterlagen sind nicht im Index der Webseite, sonst könnte jeder ihren Text herunterladen. Der Kite School Editor durchsucht sie auf deinem PC mit.

## Ohne und mit Sprachmodell

| | ohne (Standard) | mit Worker |
|---|---|---|
| Antwort | die passenden Sätze, wörtlich | ausformuliert, mit Nummern zu den Stellen |
| Web | deutsche Wikipedia | Websuche von Claude |
| Kosten | keine | Claude API nach Verbrauch |

Fällt der Worker aus, antwortet die Seite von selbst ohne ihn.

## Sprachmodell einschalten

Es braucht ein Konto bei Cloudflare (gratis) und einen API-Schlüssel von https://platform.claude.com (kostet nach Verbrauch, getrennt vom Claude-Abo). Setz dort zuerst ein Monatslimit: Der Chat ist öffentlich.

```
cd worker
npm install
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler deploy
```

Die ausgegebene Adresse (`https://schule-chat.….workers.dev`) in `inhalt/seite.json` bei `chat` eintragen und veröffentlichen.

**Modell:** `MODELL` in `wrangler.toml`. Voreingestellt ist `claude-opus-5-6` (4 $ je Million Token hinein, 20 $ heraus). `claude-haiku-5-5` kostet 0.10 $ und 0.50 $. Stand Dezember 2026.

**Schutz:** nur Anfragen von der eigenen Seite, höchstens 8 Fragen je Minute und Besucher, höchstens 400 Zeichen. Die Herkunft lässt sich fälschen, darum ist das Monatslimit die eigentliche Sicherung.

Tests ohne Schlüssel und Kosten: `cd worker && npm test`.
