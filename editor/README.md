# Kite School Editor

Schreibt die Dateien in `inhalt/` und bringt sie auf GitHub. Ein Fenster auf WebView2 (in Windows 11 dabei), Rust dahinter, kein Server, kein offener Port. Braucht [Git für Windows](https://git-scm.com).

## Starten

`editor/dist/Kite School Editor.exe` doppelklicken. Der Editor sucht das Repo vom eigenen Ordner aufwärts, sonst nimmt er das zuletzt geöffnete. Findet er keines, kannst du einen Ordner wählen oder das Repo von GitHub holen. Die exe darf auch auf dem Desktop liegen.

## Bauen

```
npm install
node editor/bauen.mjs
```

Braucht Rust (MSVC) und die Visual Studio Build Tools. `editor/ui/` ist die Oberfläche in reinem JavaScript, `editor/ui/bauen.mjs` bündelt sie mit dem gemeinsamen Kern aus `kern/`. Die Vorschau benutzt also denselben Renderer wie die Webseite.

| Datei | Aufgabe |
|---|---|
| `src/main.rs` | Fenster, Befehle, Rechte |
| `src/ablage.rs` | Dateien und Papierkorb, Pfadschutz |
| `src/git.rs` | Stand, Abgleich, Klonen |
| `src/claude.rs` | Startet Claude Code und gibt ihm seine Rechte |
| `src/github.rs` | Prüft das Konto bei GitHub |
| `src/schutz.rs` | Verschlüsselung (DPAPI), zweiter Faktor (TOTP) |

## Tasten

Ctrl+S speichert (geht auch von selbst), Ctrl+Umschalt+S öffnet «Hochladen», Ctrl+K sucht, Ctrl+J öffnet Claude, Ctrl+F sucht im Text, Ctrl+B fett, Ctrl+Alt+2 und 3 Überschriften, Alt+Pfeil verschiebt Module, Kapitel, Quellen und Fragen.

## Claude

«Claude» oben rechts (Ctrl+J) öffnet einen Chat mit Claude Code, das im Hintergrund in diesem Ordner läuft. Es benutzt die Anmeldung von Claude Code auf diesem PC, einen API-Schlüssel braucht es nicht. Nicht angemeldet? Im Terminal `claude` starten und `/login` eingeben.

- Man sieht jeden Schritt: was es liest, sucht und ändert. Der runde Knopf hält es an.
- Fragen beantwortet es zuerst aus `inhalt/` und `privat/`, erst danach aus dem Web.
- Schreiben darf es nur in `inhalt/`, und nur, wenn der Editor selbst schreiben dürfte. Kein Terminal, kein git, nichts ausserhalb des Ordners.
- Unter jeder Änderung steht «Rückgängig». Online geht erst etwas mit «Hochladen».
- Was es aus `privat/` liest, geht zur Beantwortung an Anthropic, wie bei Claude Code im Terminal.

## Hochladen

Der Editor committet nur `inhalt/`, holt den Stand von GitHub (`pull --rebase --autostash`) und lädt hoch. Frühere Commits, die noch warten, gehen mit. Bei einem Konflikt bricht er ab und erzwingt nichts: Dein Stand bleibt als Commit auf dem PC. Vorher sucht er in den geänderten Texten und Dokumenten nach Passwörtern und Schlüsseln.

## Sicherheit

- **Schreiben darf, wen GitHub kennt.** Die Anmeldung macht der Git Credential Manager im Browser, mit dem zweiten Faktor deines GitHub-Kontos. Der Editor fragt danach bei GitHub, ob das Konto der Besitzer des Repos ist oder dort schreiben darf. Den Token benutzt er nur für diese Frage und speichert ihn nicht.
- **Ohne Netz** kann das zuletzt bestätigte Konto 30 Tage lang weiter lokal speichern. Hochladen geht nur mit GitHub.
- **Zweiter Faktor im Editor** (Einstellungen): sechs Ziffern aus einer Authenticator-App nach jedem Start. Er schützt den offenen Editor. Wer an deinem Windows-Konto sitzt, kann die Dateien trotzdem anders ändern oder den Faktor zurücksetzen. Der eigentliche Schutz ist dein GitHub-Konto.
- Handy verloren? Editor schliessen und `%APPDATA%\Kite School Editor\zweiter-faktor.bin` löschen.
- Die Oberfläche erreicht nur `inhalt/` und `privat/` und nur bekannte Dateiarten. Rust prüft jeden Schreibbefehl selbst.

## Wo liegt was?

| Ort | Inhalt |
|---|---|
| `%APPDATA%\Kite School Editor` | Einstellungen, Papierkorb (60 Tage), gemerktes Konto und zweiter Faktor (verschlüsselt) |
| `%LOCALAPPDATA%\Kite School Editor` | Browserdaten, darin der Text der Unterlagen für die Suche |
| `privat/<modul>/` im Repo | Unterlagen, die nur auf dem PC bleiben (`.gitignore`) |

## Testen

```
cd editor && cargo test
cargo build
cd .. && node editor/test/durchlauf.mjs <neuer Arbeitsordner> [eine PDF-Datei]
```

Der Durchlauf legt im angegebenen Ordner (neu oder von einem früheren Durchlauf) ein Wegwerf-Repo mit eigenem Remote an und bedient die Debug-exe ausserhalb des Bildschirms. `KSE_TEST_ANMELDUNG` gibt es nur im Debug-Bau. `editor/test/claude.mjs` prüft den Chat mit dem echten Claude Code gegen einen Wegwerf-Klon.
