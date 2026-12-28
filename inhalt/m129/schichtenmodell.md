---
titel: Schichtenmodell
kurz: OSI und TCP/IP, Kapselung, PDU und der Weg eines Pakets durch zwei Router.
quellen:
  - titel: Skript Block 02, Schichten-Modell
    art: unterricht
    privat: M129_Sc02_Schichten_Modell_2627.pdf
  - titel: "Studyflix: OSI-Modell"
    art: video
    url: https://studyflix.de/informatik/osi-modell-5524
  - titel: "Elektronik-Kompendium: ISO/OSI-7-Schichtenmodell"
    art: web
    url: https://www.elektronik-kompendium.de/sites/kom/0301201.htm
  - titel: "RFC 1122: Requirements for Internet Hosts (TCP/IP-Schichten)"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc1122
  - titel: "RFC 791: Internet Protocol"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc791
  - titel: "Wikipedia: Datenframe"
    art: web
    url: https://de.wikipedia.org/wiki/Datenframe
  - titel: "Badach A., Hoffmann E. (2023): Technik der IP-Netze, Hanser"
    art: buch
---

Damit Geräte verschiedener Hersteller Daten austauschen können, müssen sehr viele Dinge geregelt sein: Spannung auf dem Kabel, Adressen, Reihenfolge, Verschlüsselung, Inhalt. Ein Schichtenmodell teilt diese Aufgabe in überschaubare Teile. Es ist ein Denkmodell und kein Standard, den man «einbaut».

## Die Idee der Schichten

- Jede Schicht hat **eine** klar umrissene Aufgabe.
- Sie nutzt den **Dienst** der Schicht darunter und bietet selbst einen Dienst nach oben an.
- Dazwischen liegt eine **Schnittstelle** (Interface). Sie legt fest, wie die obere Schicht auf die untere zugreift.

Der grosse Vorteil: Eine Schicht lässt sich austauschen, ohne dass die anderen etwas merken. Wer ein Kupferkabel durch Glasfaser ersetzt, ändert nur Schicht 1. Der Browser läuft genau gleich weiter.

Der zweite Vorteil ist die **Fehlersuche**. Man prüft Schicht um Schicht und weiss dadurch, wo der Fehler nicht liegt. Mehr dazu unter [Fehler eingrenzen](protokollanalyse-icmp.md#fehler-eingrenzen).

## OSI und TCP/IP

Das **OSI-Modell** (Open Systems Interconnection) wurde 1984 von der ISO veröffentlicht und hat sieben Schichten. Das **TCP/IP-Modell** hat vier und ist auf die Internetprotokolle zugeschnitten. [Q4]

![OSI-Modell mit sieben Schichten neben dem TCP/IP-Modell mit vier Schichten](grafiken/osi-tcpip.svg "Links OSI, rechts TCP/IP. Gleiche Farbe heisst gleiche Aufgabe.")

| Schicht | Name | Aufgabe | Beispiele |
|---|---|---|---|
| 7 | Anwendung | Dienste für Programme | HTTP, DNS, DHCP, FTP |
| 6 | Darstellung | Zeichensatz, Kompression, Verschlüsselung | UTF-8, JPEG, TLS |
| 5 | Sitzung | Gespräch aufbauen, steuern, beenden | Sitzungen, RPC |
| 4 | Transport | Daten dem richtigen Programm zustellen | TCP, UDP |
| 3 | Vermittlung | Weg durch mehrere Netze finden | IP, ICMP, Router |
| 2 | Sicherung | Frames im eigenen Netz zustellen, Fehler erkennen | Ethernet, MAC-Adresse, Switch |
| 1 | Bitübertragung | Bits als Strom, Licht oder Funk senden | Kabel, RJ45, 10GBASE-T, Hub |

Eselsbrücke von oben nach unten (Application bis Physical): **A**lle **P**riester **s**aufen **T**equila **n**ach **d**er **P**redigt.

Manche Dinge passen nicht sauber hinein. **ARP** verbindet Schicht 2 und 3. **TLS** (früher SSL) sitzt zwischen Transport und Anwendung und wird meist Schicht 5 oder 6 zugeordnet. Daneben gibt es noch das **Cisco-3-Schichten-Modell** (Access, Distribution, Core). Es beschreibt etwas anderes, nämlich wie man ein grosses Firmennetz aufbaut.

## Kapselung

Beim Senden wandern die Daten von Schicht 7 nach 1. Jede Schicht setzt ihren **Header** davor, Ethernet hängt zusätzlich hinten eine Prüfsumme an. Das heisst **Encapsulation** (Kapselung). Beim Empfänger läuft es umgekehrt: Jede Schicht liest ihren Header, entfernt ihn und gibt den Rest nach oben. Das ist die **Decapsulation**.

![Daten werden zu Segment, Paket, Frame und Bits, wobei jede Schicht einen Header ergänzt](grafiken/kapselung.svg "Von oben nach unten wächst die Einheit mit jedem Header.")

Header plus Inhalt heisst **Protocol Data Unit** (PDU). Jede Schicht hat für ihre PDU einen eigenen Namen und eine eigene Adresse:

| Schicht | PDU | Adresse oder Kennung |
|---|---|---|
| 5 bis 7 | Daten | – |
| 4 | Segment (TCP) oder Datagramm (UDP) | Port |
| 3 | Paket | IP-Adresse |
| 2 | Frame | MAC-Adresse |
| 1 | Bit | – |

::: beispiel Was macht die Kapselung aus 100 Byte?
Eine Anwendung schickt 100 Byte über TCP. Dazu kommen 20 Byte TCP-Header, 20 Byte IP-Header und bei Ethernet 14 Byte Header plus 4 Byte Prüfsumme. Aus 100 werden 158 Byte. Bei vielen kleinen Nachrichten besteht also ein grosser Teil des Verkehrs aus Headern.
:::

## Vertikale und horizontale Kommunikation

- **Vertikal** (real): Die Daten gehen im eigenen Gerät von Schicht zu Schicht nach unten oder nach oben.
- **Horizontal** (virtuell): Schicht 4 des Clients «spricht» mit Schicht 4 des Servers, Schicht 7 mit Schicht 7. Die Regeln dafür sind ein **Protokoll**.

Virtuell heisst es, weil zwischen den beiden keine direkte Leitung besteht. In Wirklichkeit geht alles hinunter bis Schicht 1, über das Medium und auf der anderen Seite wieder hinauf.

Beispiel Webseite: Der Browser schreibt eine HTTP-Anfrage (7). TCP nummeriert die Daten und setzt den Zielport 443 (4). IP setzt die Adresse des Servers (3). Ethernet setzt die MAC-Adresse des Routers (2), und die Karte sendet Bits (1). Der Server packt in umgekehrter Reihenfolge aus und antwortet auf demselben Weg.

## Protokollstapel und Dual Stack

Alle Protokolle, die zusammengehören, bilden einen **Protokollstapel** (Protocol Suite). Zum IPv4-Stapel gehören IPv4, ICMP, ARP, TCP, UDP und viele mehr. Läuft ein Gerät gleichzeitig mit IPv4 und IPv6, nennt man das **Dual Stack**. Bei heutigen Betriebssystemen ist das der Normalfall.

Die Bausteine einer Schicht sind austauschbar, auch im laufenden Betrieb: Steckt man statt eines 100-Mbit-Geräts eines mit 1 Gbit/s ein, wechselt nur der Baustein auf Schicht 1.

## Woher weiss die Schicht, wem sie das Paket geben muss?

Beim Auspacken muss jede Schicht wissen, welches Protokoll darüber zuständig ist. Darum trägt jeder Header eine Kennung der nächsthöheren Schicht:

| Im Header von | Feld | Werte |
|---|---|---|
| Ethernet (Schicht 2) | EtherType, 2 Byte | `0x0800` IPv4, `0x0806` ARP, `0x86DD` IPv6 |
| IPv4 (Schicht 3) | Protocol, 1 Byte | 1 ICMP, 6 TCP, 17 UDP |
| TCP und UDP (Schicht 4) | Zielport, 2 Byte | 53 DNS, 80 HTTP, 443 HTTPS |

::: skript Wo das Protokollfeld im IPv4-Header steht
Im Skript steht, das Feld komme **nach** Quell- und Ziel-IP. Laut RFC 791 kommt es davor: TTL, Protocol, Header-Prüfsumme, dann Quell-IP und Ziel-IP. [Q5]
:::

## Der Ethernet-Frame

![Felder des Ethernet-II-Frames mit ihrer Länge in Byte](grafiken/ethernet-frame.svg "Der Frame, wie ihn heutige Netze verwenden.")

- **Präambel und SFD:** Bitmuster 1010…, damit sich der Empfänger auf den Takt einstellt. Das letzte Byte (`10101011`) heisst Start Frame Delimiter: Jetzt geht es los.
- **Ziel-MAC zuerst**, dann Quell-MAC. So kann ein Switch schon nach sechs Byte entscheiden, wohin der Frame muss.
- **Typ:** sagt, was in den Nutzdaten steckt.
- **Nutzdaten:** 46 bis 1500 Byte. Ist weniger da, wird aufgefüllt (Padding).
- **FCS** (Frame Check Sequence): Prüfsumme. Stimmt sie nicht, wird der Frame verworfen. Er wird nicht repariert und auch nicht neu angefordert. Darum kümmert sich TCP.

## Adressen auf dem Weg durch zwei Router

Das ist die wichtigste Tabelle des Kapitels. Ein Paket geht von Sender S über zwei Router zu Empfänger E:

![Ein Paket geht durch drei Netze, die MAC-Adressen wechseln in jedem Netz, die IP-Adressen bleiben](grafiken/weg-zwei-router.svg "«R1 links» ist die MAC-Adresse des linken Anschlusses von Router 1.")

- **IP-Adressen bleiben** bis zum Ziel gleich. Sie sagen, wer mit wem spricht.
- **MAC-Adressen wechseln** in jedem Netz. Sie sagen nur, wer als Nächstes dran ist.

Ein Router packt bis Schicht 3 aus, liest die Ziel-IP und baut einen neuen Frame. Die PDU eines Routers ist also das **Paket**. Ein Switch schaut nur in den Frame und ändert nichts daran.

Die einzige Ausnahme bei den IP-Adressen ist NAT: Am Übergang ins Internet ersetzt der Router die private Absenderadresse.

## Zuordnen üben

| Begriff | Schicht | Warum |
|---|---|---|
| RJ45, Glasfaser, 10GBASE-T, Hub | 1 | Stecker, Medium, Signal; ein Hub verstärkt nur Bits |
| MAC-Adresse, Switch | 2 | arbeiten mit Frames |
| ARP | 2/3 | sucht zu einer IP die MAC |
| IP, ICMP, Router | 3 | Adressierung und Weg über Netze hinweg |
| TCP, UDP | 4 | Ports |
| TLS (SSL) | 5/6 | verschlüsselt zwischen Transport und Anwendung |
| HTTP, FTP, DNS, DHCP | 7 | Dienste für Programme und Geräte |
| Broadcast | 2 und 3 | `FF-FF-FF-FF-FF-FF` als MAC, zum Beispiel `10.20.30.255` als IP |

::: merke Das muss sitzen
- Reihenfolge und Namen der sieben Schichten, dazu die vier von TCP/IP.
- Segment, Paket, Frame, Bit und dazu Port, IP, MAC.
- Encapsulation beim Senden, Decapsulation beim Empfangen.
- Durch einen Router: IP bleibt, MAC wechselt.
:::
