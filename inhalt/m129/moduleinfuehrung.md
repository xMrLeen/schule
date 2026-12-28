---
titel: Moduleinführung
kurz: Worum es im Modul geht, wer die Normen macht und welche LAN-Technologien es gibt.
quellen:
  - titel: Skript Block 01, Einführung
    art: unterricht
    privat: Sc01_M129_Moduleinfuehrung_2627.pdf
  - titel: Ethernet Roadmap 2026, Ethernet Alliance
    art: unterricht
    privat: M129_M01A_EthernetRoadmap_2026.pdf
  - titel: Ethernet Roadmap (aktuelle Ausgabe)
    art: web
    url: https://ethernetalliance.org/technology/ethernet-roadmap/
  - titel: "RFC 2026: The Internet Standards Process"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc2026
  - titel: "RFC 6410: Reducing the Standards Track to Two Maturity Levels"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc6410
  - titel: "IEEE 802.3bq: 25GBASE-T und 40GBASE-T"
    art: norm
    url: https://standards.ieee.org/ieee/802.3bq/5809/
  - titel: "Mediasat: IEEE approves 1.6 Tb/s Ethernet standard (11.12.2026)"
    art: web
    url: https://mediasat.info/en/2026/12/11/ieee-approves-1-6-tbs-ethernet-standard/
  - titel: About the IAB
    art: web
    url: https://www.iab.org/about/
  - titel: "NetworkChuck: What is a Network?"
    art: video
    url: https://www.youtube.com/watch?v=S7MNX_UD7vY
  - titel: "Zisler H. (2020): Computer-Netzwerke, Rheinwerk"
    art: buch
---

Im Modul 129 geht es darum, die Geräte eines lokalen Netzes zu verstehen, auszuwählen und einzurichten: Switch, Router, Access Point und alles, was dazwischen steckt. Dieses Kapitel legt die Grundlage: Wer bestimmt die Regeln, nach denen Geräte miteinander reden, und welche Techniken gibt es im LAN?

## Aufbau und Note

Die Modulnote besteht aus drei schriftlichen Prüfungen. [Q1]

| Prüfung | Gewicht | Semesterwoche |
|---|---|---|
| LB1 | 40 % | 6 |
| LB2 | 20 % | 11 |
| LB3 | 40 % | 16 |

Die genauen Daten stehen im Schulnetz.

## Warum es Normen braucht

In einem Netz hängen Notebooks, Server, Drucker, Fernseher und Telefone von ganz verschiedenen Herstellern. Ein solches Netz heisst **heterogen**. Es funktioniert nur, weil alle dieselben, frei zugänglichen Standards einhalten.

### Die Gremien

| Kürzel | Name | Zuständig für |
|---|---|---|
| ISO | International Organization for Standardization | Normen in allen Bereichen, hier das OSI-Modell |
| IEEE | Institute of Electrical and Electronics Engineers | LAN- und WLAN-Technik (Projekt 802) |
| IETF | Internet Engineering Task Force | Internetprotokolle, veröffentlicht als RFC |
| IAB | Internet Architecture Board | Aufsicht über die Architektur des Internets und den Standardprozess |
| ISOC | Internet Society | Dachorganisation von IETF und IAB |
| IANA | Internet Assigned Numbers Authority | weltweite Zuteilung von IP-Adressblöcken, Portnummern und DNS-Wurzel |
| RIPE NCC | Réseaux IP Européens, Network Coordination Centre | Vergabe der IP-Adressen in Europa, im Nahen Osten und in Zentralasien |
| W3C | World Wide Web Consortium | Techniken des Webs wie HTML und CSS |

Faustregel: **IEEE** regelt Kabel, Funk und Frames (Schichten 1 und 2), die **IETF** alles ab IP aufwärts, das **W3C** das, was im Browser ankommt. Die IANA verteilt Adressen nicht direkt an Firmen, sondern an regionale Stellen wie das RIPE NCC, und diese geben sie an Provider weiter. [Q8]

### RFC: die Dokumente der IETF

RFC heisst **Request for Comments**. Jedes Internetprotokoll ist in einem oder mehreren RFCs beschrieben, zum Beispiel ARP in RFC 826. Ein veröffentlichter RFC wird nie mehr geändert. Gibt es eine neue Fassung, bekommt sie eine neue Nummer und löst die alte ab.

| Status | Bedeutung |
|---|---|
| Proposed Standard | geprüft und stabil, auf dem Weg zum Standard |
| Internet Standard | ausgereift, im Betrieb bewährt |
| Experimental | Versuch, noch nicht für den normalen Betrieb |
| Historic | überholt, nicht mehr verwenden |

Früher lag zwischen den ersten beiden Stufen noch der «Draft Standard». Er wurde 2011 gestrichen. [Q5] Viele Protokolle bleiben jahrelang «Proposed Standard» und laufen trotzdem überall, HTTP/2 etwa.

## LAN-Technologien

Das IEEE sammelt die Techniken für lokale Netze unter der Nummer **802**. Die wichtigsten Gruppen:

- **802.3** Ethernet, also LAN über Kabel
- **802.11** WLAN
- **802.1** alles rund um Brücken und Switches, zum Beispiel VLAN (802.1Q)
- **802.15.1** Bluetooth

### Ethernet über Kupferkabel

Der Name verrät die Eckdaten: **1000BASE-T** heisst 1000 Mbit/s, Basisbandübertragung, Twisted Pair.

| Technologie | Norm | Tempo | Kabel | Reichweite | Typischer Einsatz |
|---|---|---|---|---|---|
| 100BASE-TX | 802.3u | 100 Mbit/s | Cat 5 | 100 m | IP-Telefone, einfache IoT-Geräte |
| 1000BASE-T | 802.3ab | 1 Gbit/s | Cat 5e | 100 m | Heimnetz, Büro-PC, Fernseher |
| 2.5GBASE-T | 802.3bz | 2.5 Gbit/s | Cat 5e | 100 m | schnelle Access Points, neuere PCs |
| 5GBASE-T | 802.3bz | 5 Gbit/s | Cat 6 | 100 m | Access Points, NAS |
| 10GBASE-T | 802.3an | 10 Gbit/s | Cat 6A | 100 m | Server, Verbindung zwischen Switches |
| 25GBASE-T | 802.3bq | 25 Gbit/s | Cat 8 | 30 m | Rechenzentrum, Server im gleichen Rack |
| 40GBASE-T | 802.3bq | 40 Gbit/s | Cat 8 | 30 m | Rechenzentrum, Server im gleichen Rack |

Mit normalem Cat 6 schafft 10GBASE-T nur kürzere Strecken von rund 55 m.

::: skript Norm von 25GBASE-T, und kein 100GBASE-T
Auf der Folie stehen 25GBASE-T bei 802.3bz und ein «100GBASE-T» bei 802.3bj. Richtig ist: 25GBASE-T und 40GBASE-T gehören beide zu **802.3bq**. [Q6] Ein 100GBASE-T über Twisted Pair mit RJ45 gibt es nicht. 802.3bj beschreibt 100 Gbit/s über Backplanes und kurze Twinax-Kabel. Ab 100 Gbit/s nimmt man Twinax oder Glasfaser.
:::

### Wohin die Reise geht

2024 kam 800-Gbit-Ethernet (802.3df). Am 9. Dezember 2026 hat das IEEE **1.6 Tbit/s** (802.3dj) verabschiedet. [Q7] Das Skript nennt dafür noch den Juli 2026.

Solche Bandbreiten braucht man dort, wo sich der Verkehr sehr vieler Geräte bündelt oder Rechner pausenlos Daten austauschen: in Clustern für KI-Training, in Rechenzentren der Cloud-Anbieter, an Internetknoten und in den Kernnetzen der Provider. [Q2]

Ein Büro-PC hat davon nichts. Ein 4K-Film braucht ungefähr 15 bis 25 Mbit/s, Office und Mail noch weniger. Das Netz wäre auch nie der Engpass: Eine SSD, der Server am anderen Ende oder der Internetanschluss bremsen vorher. Dazu kosten Karten, Switches und Kabel viel mehr und brauchen mehr Strom.

## Symbole für den Netzplan

In einem logischen Netzplan steht für jedes Gerät ein Symbol. Verbreitet sind die Symbole von Cisco. Entscheidend ist, dass man sie auf den ersten Blick auseinanderhält: Der Router ist rund, der Switch eckig mit Pfeilen in zwei Richtungen, die Firewall eine Mauer.

![Symbole für Router, Switch, L3-Switch, Firewall, Access Point, Modem, PC, Notebook, Server, Drucker, Smartphone und die drei Medien](grafiken/symbole.svg "Die Symbole in diesem Modul. Sie sind selbst gezeichnet und an die üblichen Cisco-Symbole angelehnt.")

- **Endgerät:** Hier beginnt oder endet eine Nachricht (PC, Server, Drucker).
- **Netzwerkgerät:** Es leitet Nachrichten weiter (Switch, Router, Firewall, Access Point).
- **Medium:** der Weg dazwischen (Kupferkabel, Glasfaser, Funk).

## Logische und physische Adresse

Jedes Gerät hat zwei Adressen, und beide werden gebraucht:

| | MAC-Adresse | IP-Adresse |
|---|---|---|
| Art | physisch, gehört zur Netzwerkkarte | logisch, gehört zum Ort im Netz |
| Länge | 48 Bit, zum Beispiel `3C-52-82-1A-0F-7E` | 32 Bit bei IPv4, zum Beispiel `10.20.30.11` |
| Schicht | 2 | 3 |
| Gilt | im eigenen Netz | über Netzgrenzen hinweg |
| Vergeben von | Hersteller (vordere Hälfte vom IEEE zugeteilt) | Administrator oder DHCP |

Beim Umzug in ein anderes Netz bleibt die MAC-Adresse, die IP-Adresse wechselt. Wie beide zusammenspielen, steht im Kapitel [Schichtenmodell](schichtenmodell.md#adressen-auf-dem-weg-durch-zwei-router).

::: merke Das muss sitzen
- ISO macht das OSI-Modell, IEEE 802.3 ist Ethernet, 802.11 ist WLAN, RFCs kommen von der IETF.
- 1000BASE-T = 1 Gbit/s, Basisband, Twisted Pair, 802.3ab, ab Cat 5e, 100 m.
- MAC ist physisch und gilt im eigenen Netz, IP ist logisch und gilt bis zum Ziel.
:::
