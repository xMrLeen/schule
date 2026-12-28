# Neues Modul oder Kapitel

Beispiel: M123 «Serverdienste in Betrieb nehmen», 2. Lehrjahr, 2. Semester, Lehrperson LiD. Es steht schon als «geplant» auf der Startseite.

## Im Kite School Editor

1. Neues Modul anlegen oder bei M123 die Angaben öffnen, Status auf «aktiv».
2. Kapitel hinzufügen, in die richtige Reihenfolge ziehen.
3. Unterlagen hineinziehen. Sie bleiben privat, bis du sie einzeln veröffentlichst.
4. Schreiben, Vorschau ansehen, Quizfragen ergänzen.
5. «Hochladen». Ein paar Minuten später ist die Webseite aktuell.

## Von Hand

1. Ordner `inhalt/m123/` mit `modul.json` (Felder in [INHALT-FORMAT.md](INHALT-FORMAT.md)):

   ```json
   {
     "nummer": "M123",
     "titel": "Serverdienste in Betrieb nehmen",
     "kurz": "DHCP, DNS und Dateidienste einrichten und testen.",
     "lehrjahr": 2, "semester": 2, "lehrperson": "LiD",
     "status": "aktiv",
     "kapitel": ["einfuehrung", "dhcp-server"]
   }
   ```

2. Je Kapitel eine Datei, hier `einfuehrung.md` und `dhcp-server.md`.
3. `"m123"` in `inhalt/seite.json` unter `module` eintragen. Die Reihenfolge dort ist die Reihenfolge auf der Startseite.
4. `npm run build`. Der Bau bricht ab und sagt, was fehlt, zum Beispiel ein toter Link oder ein Verweis `[Q4]` ohne vierte Quelle.
5. Committen und pushen.

Ein Modul ohne Kapitel oder mit Status `geplant` erscheint nur als Ankündigung.

## Mit einer KI

Leg die Unterlagen nach `privat/m123/` und lass den Agenten `CLAUDE.md` lesen. Dort stehen die Regeln, auch was nicht veröffentlicht werden darf.
