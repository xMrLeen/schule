---
titel: Switching
kurz: Wie ein Switch lernt, welche Eigenschaften zählen und warum es Spanning Tree braucht.
quellen:
  - titel: Skript Block 04, Switching
    art: unterricht
    privat: M129_Sc04_Switching_2627.pdf
  - titel: "Wikipedia: Switch (Netzwerktechnik)"
    art: web
    url: https://de.wikipedia.org/wiki/Switch_(Netzwerktechnik)
  - titel: "Wikipedia: MAC-Flooding"
    art: web
    url: https://de.wikipedia.org/wiki/MAC-Flooding
  - titel: "Wikipedia: Spanning Tree Protocol"
    art: web
    url: https://de.wikipedia.org/wiki/Spanning_Tree_Protocol
  - titel: "Elektronik-Kompendium: Spanning Tree Protocol"
    art: web
    url: https://www.elektronik-kompendium.de/sites/net/0907091.htm
  - titel: Video zu Spanning Tree
    art: video
    url: https://www.youtube.com/watch?v=1dK8KyASGpQ
  - titel: "Wikipedia: Power over Ethernet"
    art: web
    url: https://de.wikipedia.org/wiki/Power_over_Ethernet
  - titel: "Lewis W. (2009): LAN-Switching und Wireless"
    art: buch
---

Moderne LANs sind sternförmig aufgebaut: Jedes Gerät hängt mit einem eigenen Kabel an einem Switch. Früher stand dort ein Hub. Von aussen sehen beide gleich aus, innen ist der Unterschied gross.

## Hub und Switch

| | Hub | Switch |
|---|---|---|
| Schicht | 1 | 2 |
| Leitet weiter an | immer alle Ports | nur den Port des Empfängers |
| Kollisionsdomäne | alle Ports zusammen eine | jeder Port eine eigene |
| Gleichzeitig senden und empfangen | nein (Halbduplex) | ja (Vollduplex) |
| Mithören | jeder hört alles | nicht ohne Weiteres |

Eine **Kollisionsdomäne** ist der Bereich, in dem sich zwei gleichzeitig sendende Geräte stören. Beim Switch hat jeder Anschluss seine eigene, und mit Vollduplex gibt es gar keine Kollisionen mehr. Einen alten Hub kann man eins zu eins durch einen Switch ersetzen.

Die **Broadcastdomäne** trennt ein Switch dagegen nicht. Ein Broadcast geht an alle Ports. Getrennt wird sie erst durch einen Router oder durch VLANs.

## So lernt ein Switch

Ein Switch funktioniert ohne Konfiguration. Er merkt sich, an welchem Port welche MAC-Adresse hängt. Diese Liste heisst **Source Address Table** (SAT), bei Cisco MAC Address Table oder CAM. Bei jedem Frame macht er zwei Dinge:

1. **Lernen:** Er liest die **Quell-MAC** und trägt sie mit dem Port ein. Steht sie schon da, beginnt der Timer neu. Nach üblicherweise 300 Sekunden ohne Frame wird der Eintrag gelöscht (Aging).
2. **Weiterleiten:** Er sucht die **Ziel-MAC** in der Tabelle.
   - Gefunden: Der Frame geht nur an diesen Port.
   - Nicht gefunden: Der Frame geht an alle Ports ausser den, an dem er ankam. Das heisst **Fluten**.

![Drei Schritte, in denen ein Switch die Adressen von A und B lernt und danach gezielt weiterleitet](grafiken/sat-lernt.svg "Gelb sendet, blau empfängt. Nach zwei Frames muss der Switch zwischen A und B nicht mehr fluten.")

::: beispiel Mehrere Switches hintereinander
A hängt an SW1, B an SW2, und beide Switches sind über Port 8 verbunden. A sendet an B. SW1 lernt A an seinem eigenen Port, flutet, und der Frame kommt an Port 8 von SW2 an. SW2 lernt deshalb **A an Port 8**. An einem Port zwischen zwei Switches stehen am Ende viele MAC-Adressen, nämlich alle, die dahinter liegen. Ein Switch, bei dem ein Frame nie vorbeikommt, lernt auch nichts.
:::

Beim Lösen solcher Aufgaben Frame für Frame vorgehen: Welche Switches erreicht er wirklich? Nur diese tragen die **Quell**-Adresse ein, und zwar an dem Port, an dem der Frame hereinkam.

## Angriffe auf Schicht 2

| Angriff | Was passiert | Gegenmittel |
|---|---|---|
| MAC-Flooding | Der Angreifer schickt Tausende falsche Absender-MACs, bis die SAT voll ist. Der Switch kann nichts mehr lernen, flutet wie ein Hub, und der Angreifer hört mit. | Port Security: nur wenige MACs je Port |
| MAC-Spoofing | Der Angreifer sendet mit fremder MAC. Der Eintrag in der SAT zeigt danach auf seinen Port. | Port Security, 802.1X |
| ARP-Spoofing | Gefälschte ARP-Antworten lenken Verkehr über den Angreifer (Man-in-the-Middle). | Dynamic ARP Inspection, Verschlüsselung |

[Q3] ARP-Spoofing ist im Kapitel [ARP und DHCP](protokollanalyse-arp-dhcp.md#arp-spoofing) genauer beschrieben.

### Schwachstelle Verwaltung

Ein konfigurierbarer Switch oder Router ist selbst ein Ziel. Typische Fehler:

- **Standardpasswort** nicht geändert. Es steht im Handbuch, also kennt es jeder.
- **Telnet** statt SSH. Telnet überträgt alles im Klartext, auch das Passwort.
- Weboberfläche nur über **HTTP** oder aus jedem Netz erreichbar.
- Alte Firmware mit bekannten Lücken.
- Unbenutzte Ports, die offen in einer Wanddose enden.

## Eigenschaften von Switches

| Eigenschaft | Bedeutung |
|---|---|
| Autosensing, Autonegotiation | Beide Seiten handeln Tempo und Duplex selbst aus. |
| Auto-MDI-X | Der Port erkennt, ob ein gerades oder gekreuztes Kabel steckt, und passt sich an. |
| Uplink-Port | Schnellerer Anschluss Richtung Server oder nächster Switch. |
| SFP-Einschub | Genormter Steckplatz für Module, zum Beispiel für Glasfaser, im Betrieb wechselbar. |
| PoE | Strom über das Netzwerkkabel für Access Points, Kameras und Telefone. |
| Manageable | Lässt sich über Web, SSH oder SNMP einrichten und überwachen. |
| Stackable | Mehrere Switches werden zu einem logischen Gerät verbunden. |
| VLAN (802.1Q) | Teilt einen Switch in mehrere getrennte logische Netze. |
| Link Aggregation | Bündelt mehrere Leitungen zu einer logischen, für mehr Bandbreite und Ausfallsicherheit. |
| Spanning Tree | Verhindert Schleifen, siehe unten. |

Bei PoE zählt neben der Leistung pro Port (15.4 W nach 802.3af, 30 W nach 802.3at, 60 bis 90 W nach 802.3bt) auch das Budget des ganzen Geräts. [Q7]

### Leistungsangaben im Datenblatt

- **Grösse der SAT:** wie viele MAC-Adressen Platz haben.
- **Forwarding Rate:** wie viele Frames pro Sekunde der Switch verarbeitet.
- **Switching Fabric** (Backplane): wie viele Daten er intern gleichzeitig bewegen kann. Damit alle Ports voll arbeiten können, braucht es Ports × Tempo × 2, weil Vollduplex in beide Richtungen läuft.

::: beispiel Reicht die Backplane?
24 Ports mit 1 Gbit/s und 2 Uplinks mit 10 Gbit/s: (24 × 1 + 2 × 10) × 2 = **88 Gbit/s**. Steht im Datenblatt mindestens dieser Wert, ist der Switch «non-blocking».
:::

::: achtung Link Aggregation macht eine einzelne Verbindung nicht schneller
Zwei gebündelte 1-Gbit-Leitungen ergeben zusammen 2 Gbit/s für viele Verbindungen. Ein einzelner Download läuft normalerweise trotzdem nur über eine der beiden.
:::

## Schleifen

Verbindet man Switches doppelt, hat man Ersatz, falls ein Kabel ausfällt. Leider entsteht damit auch ein Kreis, und das führt zu drei Problemen:

- **Broadcast-Sturm:** Ein Broadcast wird immer wieder geflutet und kreist endlos. Frames haben auf Schicht 2 keinen TTL-Wert, der sie stoppen würde. Nach Sekunden ist das Netz überlastet.
- **Doppelte Frames:** Ein geflutetes Unicast-Frame erreicht das Ziel auf zwei Wegen und kommt zweimal an.
- **Instabile SAT:** Dieselbe Quell-MAC taucht abwechselnd an verschiedenen Ports auf, die Tabelle springt hin und her.

![Links drei Switches im Kreis, ein Broadcast läuft endlos. Rechts ist eine Leitung durch Spanning Tree gesperrt.](grafiken/schleife-stp.svg "Das Kabel bleibt eingesteckt, wird aber nur im Notfall benutzt.")

## Spanning Tree Protocol

**STP** macht aus dem Kreis einen Baum: Zwischen zwei Punkten bleibt genau ein aktiver Weg. Die Switches tauschen dazu alle zwei Sekunden kleine Nachrichten aus, die **BPDUs** (Bridge Protocol Data Units). [Q4]

1. **Root Bridge wählen.** Der Switch mit der tiefsten Bridge-ID gewinnt. Sie besteht aus Priorität (Standard 32768) und MAC-Adresse. Wer nichts einstellt, bekommt also bei gleicher Priorität den Switch mit der tiefsten MAC, oft den ältesten.
2. **Root Port bestimmen.** Jeder andere Switch wählt den Port mit dem günstigsten Weg zur Root Bridge. Schnelle Leitungen haben tiefere Kosten.
3. **Rest entscheiden.** Pro Leitung bleibt ein Port zuständig (Designated Port), überzählige werden **blockiert**.

Bleiben die BPDUs aus, gilt die Verbindung als unterbrochen. Der Baum wird neu berechnet und ein blockierter Port geöffnet. Beim ursprünglichen STP (802.1D) dauert das 30 bis 50 Sekunden, bei **RSTP** (802.1w) höchstens wenige Sekunden.

::: merke Das muss sitzen
- Ein Switch lernt aus der **Quell**-MAC und leitet nach der **Ziel**-MAC weiter. Unbekannt heisst fluten.
- Kollisionsdomäne: pro Port. Broadcastdomäne: der ganze Switch, bis zum Router oder zur VLAN-Grenze.
- STP: Root Bridge = tiefste Bridge-ID, überzählige Ports werden blockiert, BPDUs halten alles aktuell.
:::
