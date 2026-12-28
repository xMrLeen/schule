---
titel: Netzwerkgeräte
kurz: Vom Modem bis zum VPN-Gateway, was welches Gerät tut und auf welcher Schicht es arbeitet.
quellen:
  - titel: Skript Block 03, Netzwerkgeräte
    art: unterricht
    privat: M129_Sc03_Netzwerkgeraete_2627.pdf
  - titel: "Gruppe 1: Netzabschluss und Internetzugang"
    art: gruppe
    privat: M129_M03_Gruppe1_WAN 1.pdf
  - titel: "Gruppe 3: Funkzugang"
    art: gruppe
    privat: M129_M03_Gruppe3_Funkzugang.pdf
  - titel: "Gruppe 4: Routing und Sicherheit"
    art: gruppe
    privat: M129_M03_Gruppe4_Routing & Sicherheit.pdf
  - titel: Austausch der Gruppenarbeiten
    art: gruppe
    privat: Austausch Gruppenarbeit.pdf
  - titel: "RFC 5415: CAPWAP"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc5415
  - titel: "CableLabs: DOCSIS 4.0"
    art: web
    url: https://www.cablelabs.com/technologies/docsis-4-0-technology
  - titel: "Wikipedia: Passive Optical Network"
    art: web
    url: https://de.wikipedia.org/wiki/Passive_Optical_Network
  - titel: "Wikipedia: Wireless Access Point"
    art: web
    url: https://de.wikipedia.org/wiki/Wireless_Access_Point
  - titel: "NIST SP 800-41: Guidelines on Firewalls"
    art: pdf
    url: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-41r1.pdf
  - titel: "RFC 4301: Security Architecture for IP (IPsec)"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc4301
  - titel: "Wikipedia: Very High Speed Digital Subscriber Line"
    art: web
    url: https://de.wikipedia.org/wiki/Very_High_Speed_Digital_Subscriber_Line
---

Ein Netzwerkgerät leitet Daten weiter, verwaltet sie oder macht die Verbindung überhaupt erst möglich. Zu Hause stecken fast alle diese Geräte in einer einzigen Box. In einer Firma sind sie getrennt, und dort sieht man, dass jedes eine eigene Aufgabe hat.

![Netzplan vom Internet über Modem, Router und Firewall zum Switch mit PC, Server und Access Point](grafiken/geraete-im-netz.svg "Ein typischer Aufbau. In kleinen Netzen sind Router und Firewall oft dasselbe Gerät.")

## Überblick

| Gerät | Schicht | Entscheidet nach | Aufgabe |
|---|---|---|---|
| Modem, ONT | 1 bis 2 | – | Signal des Providers in Ethernet umwandeln |
| Repeater | 1 bis 2 | – | WLAN empfangen und wieder aussenden |
| Switch (L2) | 2 | Ziel-MAC | Frames im LAN gezielt zustellen |
| Access Point | 2 | Ziel-MAC | WLAN mit dem LAN verbinden |
| L3-Switch | 2 und 3 | Ziel-MAC oder Ziel-IP | zusätzlich zwischen VLANs routen |
| Router | 3 | Ziel-IP | verschiedene Netze verbinden |
| Firewall | 3 bis 7 | Regeln, Verbindung, Inhalt | erlauben oder sperren |
| VPN-Gateway | ab 3 | Tunnel und Anmeldung | verschlüsselte Verbindung über ein fremdes Netz |

## Internetzugang

Welches Gerät man braucht, bestimmt die Leitung, die ins Haus kommt.

| | DSL-Modem | Kabelmodem | ONT / ONU | Mobilfunkrouter |
|---|---|---|---|---|
| Leitung | Telefonkabel | Koaxialkabel | Glasfaser | Funk (4G, 5G) |
| Technik | ADSL, VDSL2 | DOCSIS | GPON, XGS-PON | LTE, 5G NR |
| Gegenstelle beim Provider | DSLAM | CMTS | OLT | eNodeB, gNodeB |
| Anschluss | RJ11 | F-Stecker | meist LC/APC | SIM |
| Tempo (Grössenordnung) | VDSL2 meist bis 100 Mbit/s, mit Supervectoring bis etwa 300 | DOCSIS 4.0 bis 10 Gbit/s down und 6 up | GPON 2.5 / 1.25 Gbit/s, XGS-PON 10 / 10 Gbit/s | stark vom Empfang abhängig, 5G über 1 Gbit/s möglich |
| Schwäche | lange Leitung dämpft und macht langsam | Bandbreite mit Nachbarn geteilt | Installation durch Fachperson | Empfang, höhere Latenz |

Angaben nach [Q2], ergänzt mit [Q7] [Q8] [Q12].

- **DSL** nutzt die alte Telefonleitung. Kupfer dämpft das Signal, deshalb zählt die Entfernung zur Zentrale. Das Verfahren heisst DMT (Discrete Multitone): Die Leitung wird in viele schmale Frequenzkanäle aufgeteilt.
- **DOCSIS** nutzt das Fernsehkabel. Alle Haushalte an einem Strang teilen sich die Bandbreite, das Kabel ist ein **Shared Medium**.
- **ONT** (Optical Network Terminal) wandelt Licht in elektrisches Ethernet. Bei PON teilt ein passiver Splitter eine Faser auf viele Kunden auf. Auch das ist geteilte Bandbreite. Ob der Anschluss symmetrisch ist, hängt vom Standard ab: XGS-PON ja, GPON nein.
- **Mobilfunk** passt für Baustellen, als Ersatzleitung oder dort, wo kein Kabel liegt.

::: achtung Modem ist nicht gleich Router
Ein Modem oder ONT wandelt nur das Signal um. Es verbindet keine Netze und verteilt keine Adressen. Verwechselt wird das, weil die Box vom Provider meistens beides enthält.
:::

### CPE

**CPE** heisst Customer Premises Equipment und ist der Sammelbegriff für alle Geräte des Anschlusses, die beim Kunden stehen: Modem, ONT oder Provider-Router. Ein CPE vom Provider hat den Vorteil, dass Support und Updates geregelt sind. Ein eigenes gibt mehr Kontrolle, dafür ist man selbst verantwortlich. Manche Anbieter lassen nur eigene Modelle zu (Provider-Lock).

## Switch

Verbindet Geräte im selben Netz und schickt Frames nur dorthin, wo sie hingehören.

| | Unmanaged | Managed L2 | L3-Switch |
|---|---|---|---|
| Einrichten | nichts, einstecken genügt | Weboberfläche oder Befehlszeile | wie Managed, dazu Routing |
| Kann | weiterleiten | VLAN, STP, Link Aggregation, Überwachung | zusätzlich zwischen VLANs routen |
| Einsatz | zu Hause, kleines Büro | Firmennetz | Kern eines Firmennetzes |

Wie ein Switch lernt und was die Eigenschaften bedeuten, steht im Kapitel [Switching](switching.md).

## WLAN

### Access Point

Ein **Access Point** (AP) ist eine Brücke zwischen Funk und Kabel. Er arbeitet auf Schicht 2: Er vergibt keine IP-Adressen und routet nicht. Angeschlossen wird er mit RJ45, meist mit Strom über dasselbe Kabel (PoE). Funk ist ein Shared Medium, alle Geräte am gleichen AP teilen sich die Sendezeit. Die Anmeldung läuft über WPA2 oder WPA3, in Firmen über 802.1X mit einem RADIUS-Server, sodass jede Person ein eigenes Login hat.

::: skript Access Point: Schicht 2
In einer der Gruppenarbeiten steht, der AP übertrage Pakete auf Layer 3. Er gibt aber Frames anhand der MAC-Adresse weiter, das ist Schicht 2. So steht es auch im Quiz derselben Gruppe.
:::

### Wireless LAN Controller

Bei zwei APs stellt man jeden von Hand ein. Bei fünfzig übernimmt das ein **WLC**. Er verteilt WLAN-Name, VLAN und Sicherheitsregeln, wählt Kanal und Sendeleistung und hilft beim Roaming, also beim Wechsel von einem AP zum nächsten.

AP und Controller sprechen über **CAPWAP** (Control And Provisioning of Wireless Access Points). Das Protokoll baut einen Tunnel über UDP auf: Port 5246 für die Steuerung und 5247 für die Daten. [Q6]

Nachteile: Kosten, Lizenzen und ein **Single Point of Failure**. Fällt der einzige Controller aus, betrifft es alle APs, darum setzt man in grossen Netzen zwei ein.

### Repeater und Mesh

- Ein **Repeater** empfängt das WLAN und sendet es weiter. Er vergrössert die Reichweite, nicht das Tempo: Nutzt er für beides denselben Kanal, geht jede Nachricht zweimal durch die Luft, und die Bandbreite sinkt auf etwa die Hälfte.
- Ein **Mesh** besteht aus mehreren Stationen, die zusammenarbeiten und wie ein einziges WLAN auftreten. Gute Systeme benutzen für die Verbindung untereinander ein eigenes Funkband oder ein Kabel.

Am besten ist immer der AP am Kabel. In einem Betongebäude mit vielen Leuten führt kein Weg daran vorbei.

## Router

Ein Router verbindet Netze. Kommt ein Paket an, passiert Folgendes: [Q4]

1. Er verkleinert den TTL-Wert um 1.
2. Er vergleicht die Ziel-IP mit seiner Routingtabelle. Passen mehrere Einträge, gewinnt der genaueste (**Longest Prefix Match**).
3. Er bestimmt Ausgang und nächsten Router (Next Hop) und sucht dessen MAC-Adresse per ARP.
4. Er baut einen neuen Frame und schickt ihn hinaus.
5. Am Übergang ins Internet übersetzt er zusätzlich die Adressen (NAT).

Ein Heimrouter ist ein Kombigerät: Router, Switch, Access Point, DHCP-Server, einfache Firewall und oft auch Modem. Mehr im Kapitel [Routing](routing.md).

## Firewall

Eine Firewall entscheidet anhand von Regeln, was durchdarf. [Q10]

| Art | Schaut auf |
|---|---|
| Paketfilter | IP-Adressen, Ports, Protokoll (Schicht 3 und 4) |
| Stateful Inspection | zusätzlich den Zustand: Gehört das Paket zu einer Verbindung, die von innen aufgebaut wurde? |
| NGFW / UTM | zusätzlich Anwendung und Inhalt bis Schicht 7, dazu Angriffserkennung (IPS), Virenschutz, Webfilter |

Dank **Stateful Inspection** braucht es keine eigene Regel für Antworten. Die Firewall merkt sich, dass jemand von innen gefragt hat, und lässt die Antwort herein. Alles Unverlangte bleibt draussen.

Weil heute fast aller Verkehr verschlüsselt über Port 443 läuft, sagt der Port wenig aus. Mit **TLS-Inspection** kann eine NGFW den Verkehr entschlüsseln, prüfen und wieder verschlüsseln. Das kostet Rechenleistung und berührt den Datenschutz, es braucht also klare Regeln und Ausnahmen, etwa für E-Banking.

Eine Firewall ersetzt den Schutz auf den Endgeräten nicht. Ein Virus auf einem USB-Stick kommt nie an ihr vorbei.

## VPN-Gateway

Ein **VPN** baut einen verschlüsselten Tunnel durch ein unsicheres Netz. Das Gateway tut drei Dinge: Es prüft, wer sich verbindet (**Authentifizierung**), packt das ganze Paket in ein neues (**Tunneling**) und schützt es vor Mitlesen und Verändern (**Verschlüsselung und Integrität**). [Q11]

| | Site-to-Site | Client-to-Site |
|---|---|---|
| Verbindet | zwei Netze über ihre Gateways | ein einzelnes Gerät mit dem Firmennetz |
| Software auf dem PC | keine | VPN-Client nötig |
| Dauer | ständig | bei Bedarf |
| Beispiel | Hauptsitz und Filiale | Homeoffice |

Übliche Verfahren sind IPsec mit IKEv2, OpenVPN und WireGuard. Meist steckt die Funktion in der Firewall oder im Router. Ein Firmen-VPN macht übrigens nicht anonym: Die Firma sieht, wer sich anmeldet.

## Ein Gerät oder mehrere?

| | Alles in einem | Getrennte Geräte |
|---|---|---|
| Kosten | tief | höher |
| Verwaltung | ein Ort | mehrere Systeme |
| Ausfall | alles steht | nur ein Teil fällt aus |
| Leistung | teilt sich auf | jedes Gerät hat seine eigene |
| Passt für | Zuhause, kleines Büro | Firma, Schule |

## Was kostet das ungefähr?

Die Gruppenarbeiten nennen für zu Hause Beträge von einigen Dutzend bis ein paar hundert Franken pro Gerät. Für Firmen reicht es von einigen hundert Franken für einen Access Point bis zu fünfstelligen Beträgen für grosse Router und Firewalls, oft mit jährlichen Lizenzen dazu. Das sind grobe Spannen aus dem Unterricht und keine aktuellen Marktpreise.

::: merke Das muss sitzen
- Modem wandelt Signale, Switch verteilt im Netz (MAC), Router verbindet Netze (IP), Firewall entscheidet, was darf.
- Access Point: Schicht 2, keine Adressvergabe. WLC steuert viele APs über CAPWAP.
- Zwei Standorte dauerhaft verbinden: Site-to-Site-VPN. Homeoffice: Client-to-Site.
:::
