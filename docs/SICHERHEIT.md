# Sicherheit und Anmeldung

**Lesen darf jeder, schreiben nur ich.** Die Webseite besteht aus fertigen Dateien und hat keinen Bearbeitungsmodus, den man knacken könnte. Jede Änderung ist ein Commit in diesem Repo, und den nimmt GitHub nur von Konten mit Schreibrecht an.

| Weg | Anmeldung |
|---|---|
| Kite School Editor | GitHub-Login im Browser über den Git Credential Manager, samt 2FA. Der Editor prüft, dass das Konto in dieses Repo schreiben darf |
| «Auf GitHub bearbeiten» unter jedem Kapitel | GitHub-Login im Browser |
| Zusätzlich im Editor | Sperre mit Authenticator-App (einschaltbar) |

- Im Code steht kein Passwort und kein Token. Der Git Credential Manager bewahrt das Token in der Windows-Anmeldeinformationsverwaltung auf.
- **2FA auf GitHub einschalten** (Settings, Password and authentication, Authenticator-App). Das ist der wirksame Schutz. Die Sperre im Editor hilft nur gegen jemanden, der an den offenen PC geht.
- Der API-Schlüssel des Chats liegt verschlüsselt bei Cloudflare, nie im Repo.

## Was nicht ins Repo darf

Das Repo ist öffentlich, und auch Gelöschtes bleibt im Verlauf sichtbar.

- **Schulskripte, Arbeitsblätter, Folien:** Sie gehören der Schule oder der Lehrperson. Ohne Erlaubnis bleiben sie in `privat/`; die Webseite nennt sie nur als Quelle.
- **Gruppenarbeiten** nur mit Einverständnis aller.
- **Zugangsdaten.** Auf Folien stehen manchmal Passwörter. Editor und Bau prüfen darauf, auch in PDFs, finden aber nicht jedes.
- **Namen** von Mitschülern und Lehrpersonen. Kürzel genügen.
