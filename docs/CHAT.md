# Chat

## Auf der Webseite

1. Die Frage wird in den eigenen Unterlagen gesucht: Kapitel, Quizfragen und veröffentlichte Dateien (`/suche.json`, entsteht beim Bau).
2. Steht dort genug dazu, zeigt der Chat die passenden Sätze mit Link zur Stelle.
3. Erst sonst fragt er die deutsche Wikipedia. Die Antwort sagt immer dazu, welche der beiden Stufen es war.

«Genug» heisst: Eine Stelle deckt mindestens 60 % der Frage ab, wobei seltene Wörter mehr zählen (`SCHWELLE` in `kern/suche.mjs`). Alles läuft im Browser, ohne Sprachmodell, Schlüssel und Kosten.

Private Unterlagen sind nicht im Index der Webseite, sonst könnte jeder ihren Text herunterladen.

## Im Kite School Editor

Dort antwortet Claude Code, das im Hintergrund läuft und auch die privaten Unterlagen liest. Mehr dazu: [editor/README.md](../editor/README.md#claude).
