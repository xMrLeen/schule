# Format der Inhalte

Alles, was auf der Webseite steht, liegt in `inhalt/`. Webseite, Chat und Kite School Editor lesen dieselben Dateien. Wer ein Modul oder Kapitel ändert, fasst keinen Code an.

```
inhalt/
  seite.json              Titel, Links, Adresse des Chat-Workers, Reihenfolge der Module
  m129/
    modul.json            Nummer, Titel, Lehrjahr, Status, Reihenfolge der Kapitel
    switching.md          ein Kapitel (Dateiname = Adresse: /m129/switching/)
    quiz.json             Selbsttest des Moduls
    grafiken/             SVG, PNG, WebP
    quellen/              Dateien, die veröffentlicht werden dürfen
privat/
  m129/                   Unterlagen nur auf dem PC. Steht in .gitignore und kommt nie ins Repo.
```

Die Nummer eines Kapitels (01, 02, …) ist seine Stelle in `modul.json`. Umordnen heisst: Zeile verschieben.

## modul.json

| Feld | Bedeutung |
|---|---|
| `nummer`, `titel`, `kurz` | «M129», voller Titel, ein Satz |
| `lehrjahr`, `semester`, `lehrperson` | Lehrperson nur als Kürzel |
| `status` | `aktiv` = eigene Seiten, `geplant` = nur auf der Startseite angekündigt |
| `kapitel` | Dateinamen ohne `.md`, in der gewünschten Reihenfolge |

## Kapitel

```markdown
---
titel: Switching
kurz: Ein Satz, der in Listen und in der Suche steht.
quellen:
  - titel: Skript Block 04, Switching
    art: unterricht
    privat: M129_Sc04_Switching_2627.pdf
  - titel: RFC 826, ARP
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc826
  - titel: Meine Zusammenfassung
    art: pdf
    datei: quellen/zusammenfassung.pdf
---

Text mit Verweis auf die erste Quelle [Q1].
```

Jede Quelle hat `titel`, `art` (`unterricht`, `gruppe`, `pdf`, `web`, `video`, `buch`, `norm`) und **höchstens eines** von:

- `url`: Link ins Web
- `datei`: Datei im Repo, für alle abrufbar
- `privat`: Datei in `privat/<modul>/`. Die Webseite nennt sie, verlinkt sie aber nicht.

### Was im Text geht

- normales Markdown mit Tabellen, `##` und `###` als Überschriften (`#` ist der Kapiteltitel und wird nicht geschrieben)
- `[Q1]` verweist auf die erste Quelle
- Links auf andere Kapitel: `[ARP](protokollanalyse-arp-dhcp.md#ablauf)`
- Kästen: `merke`, `beispiel`, `achtung`, `skript` (für Stellen, an denen das Schulskript etwas anderes sagt)

```markdown
::: merke Titel des Kastens
Text, auch mit Listen.
:::
```

- `::subnetz` allein auf einer Zeile setzt den Subnetz-Rechner ein
- Abbildung: `![Beschreibung](grafiken/osi.svg "Bildunterschrift")` allein in einem Absatz

### Grafiken

Eigene Grafiken sind SVG mit `<svg class="g" viewBox="0 0 800 …">`, ohne `width`/`height`, ohne eigene Farben und ohne `<style>`. Sie benutzen die Klassen aus `kern/inhalt.css` und passen sich so an Hell und Dunkel an:

- Flächen: `f` (neutral), `f-leer` (nur Rahmen), `t-gelb` `t-himmel` `t-koralle` `t-gruen` (getönt), `f-gelb` usw. (voll)
- Linien: `l`, `l-gelb`, `l-himmel`, `l-koralle`, dazu `strich` für gestrichelt; Symbole: `symbol`
- Text: Standard 15, `titel`, `leise`, `mono`, `mitte`, `rechts`, `auf-farbe` (auf vollem Gelb)
- schmale Grafiken (viewBox bis etwa 420 breit) bekommen `class="g g-schmal"`

SVG ohne `class="g"` und alle anderen Bilder werden als normales Bild eingebunden.

## quiz.json

```json
{ "fragen": [
  { "frage": "Auf welcher Schicht arbeitet ein Switch?", "kapitel": "switching",
    "antworten": ["Schicht 1", "Schicht 2", "Schicht 3"], "richtig": [1],
    "erklaerung": "Er liest MAC-Adressen, und die stehen im Frame der Schicht 2." },
  { "frage": "Welches Suffix hat ein Netz mit 64 Adressen?", "kapitel": "ip-subnetting",
    "loesung": ["/26", "26"], "erklaerung": "64 = 2⁶, also 32 − 6 = 26." }
] }
```

`richtig` zählt ab 0; mehrere Einträge machen daraus eine Mehrfachauswahl. Mit `loesung` statt `antworten` wird die Antwort eingetippt, Gross- und Kleinschreibung und Leerzeichen sind egal.
