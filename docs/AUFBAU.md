# Aufbau und Entscheide

```
            inhalt/  (Markdown, JSON, SVG)
           /        \
   kern/markdown     kern/suche
     /      \           /     \
 Webseite  Vorschau   Chat    Suche im Editor
 (site/)   (editor/)  (site/, worker/)
```

| Entscheid | Grund |
|---|---|
| **Astro** für die Webseite | Baut fertige HTML-Seiten aus Dateien, schickt fast kein JavaScript mit, läuft auf GitHub Pages. Docusaurus und Next.js brächten React mit, das hier niemand braucht |
| **Eigener Renderer** (`kern/markdown.mjs`, markdown-it) statt der Astro-Pipeline | Webseite und Editor zeigen garantiert dasselbe |
| **Rust mit WebView2** für den Editor | Derselbe Unterbau wie Kite Lite: eine kleine `.exe`, kein mitgeliefertes Chrome wie bei Electron |
| **Suche im Browser** statt Vektordatenbank | Bei einigen hundert Textstellen genügt BM25 mit deutschem Wortstamm. Kein Server, keine Kosten, und man sieht immer, woher eine Antwort kommt |
| **Sprachmodell als Zusatz** | Der Chat funktioniert ohne. Ein Schlüssel darf nie in eine öffentliche Seite, darum läuft das Modell in einem eigenen Worker |
| **Kein Bearbeiten auf der Webseite** | Eine statische Seite kann kein Passwort prüfen. Schreiben geht nur über GitHub, und dort gilt dein Login mit 2FA |

Das Aussehen kommt aus Kite (`bridgeforge/public/sky.css`): klares Glas vor dem Himmel, ein Gelb, DM Sans. Die Drachenschnur in der Seitenleiste zeigt, wie weit man im Modul ist. Farben und Schrift stehen zuoberst in `kern/theme.css`.

`werkzeug/pruefen.mjs` läuft vor jedem Bau und hält ihn an bei fehlenden Dateien, toten internen Links, fehlerhaften Quizfragen und allem, was nach Passwort oder Schlüssel aussieht, auch in PDFs.
