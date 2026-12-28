---
titel: "Protokollanalyse: DNS und HTTP"
kurz: Vom Namen zur Adresse und von der Adresse zur Webseite, mit Ports, Versionen und Verschlüsselung.
quellen:
  - titel: Skript Block 05 bis 07, Protokollanalyse
    art: unterricht
    privat: Sc05_06_07_M129_Rueckblick_Protokollanalyse_2627.pdf
  - titel: "RFC 1034: Domain Names, Concepts and Facilities"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc1034
  - titel: "RFC 1035: Domain Names, Implementation"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc1035
  - titel: "RFC 7766: DNS Transport over TCP"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc7766
  - titel: "RFC 9110: HTTP Semantics"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc9110
  - titel: "RFC 9114: HTTP/3"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc9114
  - titel: "RFC 8446: TLS 1.3"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc8446
  - titel: "Elektronik-Kompendium: DNS"
    art: web
    url: https://www.elektronik-kompendium.de/sites/net/0901141.htm
  - titel: Die erste Webseite der Welt (CERN)
    art: web
    url: http://info.cern.ch/
---

Wer eine Adresse in den Browser tippt, löst zuerst eine DNS-Anfrage aus und erst danach eine HTTP-Anfrage. Beide Protokolle gehören zur Schicht 7.

## DNS

Menschen merken sich Namen, Router brauchen IP-Adressen. Das **Domain Name System** übersetzt. Es ist ein weltweites, hierarchisches Verzeichnis, verteilt auf sehr viele Server. Kein einzelner davon kennt alles. [Q2]

### Aufbau eines Namens

Gelesen wird von rechts nach links, vom Allgemeinen zum Genauen:

| Teil von `www.example.ch.` | Name | Wer weiss Bescheid? |
|---|---|---|
| `.` | Root | Root-Server |
| `ch` | Top-Level-Domain | Registerbetreiber der Endung |
| `example` | Domain | Nameserver des Inhabers |
| `www` | Hostname | derselbe Nameserver |

### Ablauf

![Der Client fragt den Resolver, dieser fragt nacheinander Root-Server, Server für .ch und Server von example.ch](grafiken/dns-aufloesung.svg "Der Client stellt eine einzige Frage. Die Arbeit macht der Resolver.")

1. Der PC schaut zuerst selbst nach: im DNS-Cache und in der Datei `hosts`.
2. Er fragt den **Resolver**, den er per DHCP bekommen hat, meistens den Router oder den Provider. Diese Anfrage ist **rekursiv**: Der Resolver soll die fertige Antwort liefern.
3. Der Resolver fragt **iterativ**: Jeder Server nennt ihm, wen er als Nächstes fragen soll.
4. Die Antwort kommt zurück und wird unterwegs gespeichert. Wie lange, bestimmt die TTL des Eintrags. Mit der TTL eines IP-Pakets hat sie nichts zu tun, sie wird in Sekunden gemessen.

Wegen der Caches dauert es nach einer DNS-Änderung oft eine Weile, bis alle die neue Adresse sehen.

### Wichtige Einträge

| Typ | Inhalt |
|---|---|
| A | IPv4-Adresse |
| AAAA | IPv6-Adresse |
| CNAME | anderer Name, auf den verwiesen wird |
| MX | Mailserver der Domain |
| NS | zuständiger Nameserver |
| TXT | freier Text, oft für Nachweise |
| PTR | umgekehrt: Name zu einer IP-Adresse |

### Ports

DNS benutzt **Port 53**, normalerweise mit UDP, weil eine Frage und eine Antwort in je ein Paket passen. TCP kommt zum Einsatz, wenn die Antwort zu gross ist, und bei Zonenübertragungen zwischen Nameservern. Jeder DNS-Server muss beides können. [Q4]

### Befehle

```text
nslookup example.com               fragt den eingestellten DNS-Server
nslookup -type=MX example.com      fragt nach einem bestimmten Eintrag
nslookup example.com 9.9.9.9       fragt gezielt einen anderen Server
ipconfig /displaydns               zeigt den Cache
ipconfig /flushdns                 leert ihn
```

### Sicherheit

Klassisches DNS ist unverschlüsselt und ungeprüft. Wer die Antwort fälscht (**DNS-Spoofing, Cache Poisoning**), schickt Leute auf einen falschen Server, obwohl sie die richtige Adresse eingetippt haben. **DNSSEC** unterschreibt Einträge, sodass Fälschungen auffallen. **DNS over HTTPS** oder **DNS over TLS** verschlüsselt den Weg zum Resolver.

## HTTP

Das **Hypertext Transfer Protocol** überträgt Webseiten und fast alles andere, was im Browser und in Apps läuft. Es arbeitet nach dem Muster Frage und Antwort: Der Client stellt einen **Request**, der Server schickt eine **Response**. [Q5]

```text
GET /index.html HTTP/1.1
Host: www.example.ch

HTTP/1.1 200 OK
Content-Type: text/html
```

HTTP ist **zustandslos**: Der Server erinnert sich nicht an die vorige Anfrage. Damit man angemeldet bleibt, schickt der Browser jedes Mal ein Cookie mit.

| Methode | Zweck |
|---|---|
| GET | etwas holen |
| POST | etwas senden, zum Beispiel ein Formular |
| PUT, PATCH | ersetzen, teilweise ändern |
| DELETE | löschen |

| Statuscode | Bedeutung | Beispiel |
|---|---|---|
| 2xx | hat geklappt | 200 OK |
| 3xx | Umleitung | 301 dauerhaft verschoben |
| 4xx | Fehler beim Client | 403 verboten, 404 nicht gefunden |
| 5xx | Fehler beim Server | 500 interner Fehler, 503 nicht verfügbar |

### HTTP und HTTPS

HTTP sendet **im Klartext**. Jeder auf dem Weg kann Passwörter und Inhalte lesen oder verändern. **HTTPS** ist dasselbe HTTP in einer TLS-Verbindung. TLS bringt drei Dinge: [Q7]

- **Vertraulichkeit:** Niemand liest mit.
- **Integrität:** Veränderungen fallen auf.
- **Echtheit:** Ein Zertifikat belegt, dass der Server zu diesem Namen gehört.

::: achtung Das Schloss sagt nichts über den Inhalt
HTTPS belegt, dass man mit `example.ch` verbunden ist und niemand mithört. Ob die Seite selbst seriös ist, sagt es nicht. Auch Phishing-Seiten haben gültige Zertifikate.
:::

### Die Versionen

![Protokollstapel von HTTP/1.1 und HTTP/2 über TCP und von HTTP/3 über QUIC und UDP](grafiken/http-versionen.svg "Bei HTTP/3 ersetzt QUIC sowohl TCP als auch die separate TLS-Schicht.")

| Version | RFC (Fassung von 2022) | Transport | Neu daran |
|---|---|---|---|
| HTTP/1.1 | 9112 | TCP | eine Anfrage nach der anderen je Verbindung |
| HTTP/2 | 9113 | TCP | viele Anfragen gleichzeitig über eine Verbindung, Header komprimiert |
| HTTP/3 | 9114 | QUIC über **UDP** | schnellerer Aufbau, ein verlorenes Paket bremst nicht mehr alle anderen |

::: skript Port 443 gibt es auch mit UDP
Auf der Folie stehen für HTTP nur TCP 80 und TCP 443. Das stimmt für HTTP/1.1 und HTTP/2. HTTP/3 läuft über QUIC und damit über UDP, normalerweise ebenfalls auf Port 443. [Q6] In der Firewall muss UDP 443 offen sein, sonst weicht der Browser auf HTTP/2 aus.
:::

## Alles zusammen: eine Seite öffnen

Ein frisch gestarteter PC öffnet `https://www.example.ch`:

1. **DHCP:** Der PC bekommt Adresse, Maske, Gateway und DNS-Server.
2. **ARP:** Er sucht die MAC des Gateways (oder des DNS-Servers, falls der im gleichen Netz steht).
3. **DNS:** Er fragt nach der Adresse von `www.example.ch`.
4. **TCP und TLS:** Er baut eine Verbindung zu Port 443 auf und handelt die Verschlüsselung aus. Mit HTTP/3 übernimmt QUIC beides.
5. **HTTP:** Er schickt `GET /` und bekommt die Seite.

Diese Reihenfolge ist auch ein guter Plan für die [Fehlersuche](protokollanalyse-icmp.md#fehler-eingrenzen).

::: merke Das muss sitzen
- DNS: Name zu IP, Port 53, meist UDP, bei grossen Antworten und Zonenübertragung TCP.
- Der Client fragt rekursiv, der Resolver iterativ: Root, Endung, Domain.
- HTTP 80 im Klartext, HTTPS 443 mit TLS. HTTP/3 läuft über UDP.
- 4xx liegt am Client, 5xx am Server.
:::
