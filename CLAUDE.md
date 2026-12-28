# Schule: Regeln für KI-Agenten

Öffentliche Schulwebseite von Lean plus Kite School Editor. Inhalte liegen in `inhalt/`, Format: `docs/INHALT-FORMAT.md`, Aufbau: `docs/AUFBAU.md`.

- Quelle für neue Kapitel sind die Dateien in `privat/<modul>/` (nicht im Repo). Eigene Worte, nichts abschreiben. Fehler im Skript richtigstellen, Kasten `::: skript` nur, wo es für die Prüfung zählt.
- **Nie veröffentlichen:** Dateien aus `privat/`, Passwörter und Mitteilungen aus Folien, Namen von Mitschülern, volle Namen von Lehrpersonen, Leans Nachname, Lösungen zu Abgaben. Private Unterlagen nur als `privat:` mit Titel nennen.
- Schweizer Rechtschreibung (ss), sachlich, kurze Sätze.
- Kein Code für neue Module: `docs/NEUES-MODUL.md`.
- `kern/` wird von Webseite, Worker und Editor benutzt. Nach einer Änderung dort alle drei prüfen: `npm test`, `npm run build`, `cd worker && npm test`, `npm run editor`.
- Pushen veröffentlicht sofort.
