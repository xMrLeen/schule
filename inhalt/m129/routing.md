---
titel: Routing
kurz: Routingtabellen lesen und schreiben, Standardroute, statisches und dynamisches Routing.
quellen:
  - titel: Skript Block 09, Routing
    art: unterricht
    privat: Sc09_M129_Routing_2627.pdf
  - titel: Arbeitsblatt Statisches Routing
    art: unterricht
    privat: M129_Routing.pdf
  - titel: Arbeitsblatt Dynamisches Routing
    art: unterricht
    privat: M129_Dynamisches_Routing.pdf
  - titel: "leyoNET-Wiki: Statisches Routing"
    art: web
    url: https://leyonet.ch/wiki/statisches-routing.html
  - titel: "leyoNET-Wiki: RIP"
    art: web
    url: https://leyonet.ch/wiki/rip.html
  - titel: "leyoNET-Wiki: OSPF"
    art: web
    url: https://leyonet.ch/wiki/ospf.html
  - titel: "RFC 2453: RIP Version 2"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc2453
  - titel: "RFC 2328: OSPF Version 2"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc2328
  - titel: "RFC 4271: BGP-4"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc4271
  - titel: "RFC 1812: Requirements for IP Version 4 Routers"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc1812
  - titel: "RFC 3022: Traditional NAT"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc3022
  - titel: "Easy-Network: Dynamisches Routing"
    art: web
    url: https://www.easy-network.de/dynamisches-routing.html
  - titel: Netz zur Vorbereitung auf LB3 (leyoNET-Projekt)
    art: unterricht
    privat: M129_Vorbereitung_LB3_leyoNET.json
---

Geräte im selben Netz erreichen sich direkt. Für jedes andere Ziel braucht es einen Router. Er arbeitet auf Schicht 3, liest die Ziel-IP und schlägt in seiner **Routingtabelle** nach, wohin das Paket muss. Was auf den Schichten 4 bis 7 steht, ist ihm egal.

## Was ein Router tut

- Er verbindet Netze: Subnetz mit Subnetz, LAN mit Internet, Standort mit Standort.
- Er trennt **Broadcastdomänen**. Ein Broadcast an `FF-FF-FF-FF-FF-FF` endet an seinem Anschluss, das entlastet die anderen Netze.
- Er braucht mindestens zwei Anschlüsse (Interfaces), und jeder liegt in einem **anderen** Netz. Ethernet-Anschlüsse heissen oft `eth0`, `eth1`, serielle WAN-Anschlüsse `s0`.
- Er zieht bei jedem Paket 1 von der [TTL](protokollanalyse-icmp.md#ttl) ab.

### Adresse des Routers

Technisch geht jede freie Adresse im Netz. Üblich ist die **erste oder die letzte Hostadresse**, damit man sie ohne Nachschauen findet. Router-Adressen trägt man immer fest ein, nie per DHCP.

| Netz | Erste | Letzte |
|---|---|---|
| 10.55.7.0/24 | 10.55.7.1 | 10.55.7.254 |
| 10.55.7.64/26 | 10.55.7.65 | 10.55.7.126 |

Im logischen Netzplan gehört die Adresse zu jedem Anschluss, denn genau sie braucht man auf den PCs als Standardgateway.

## Die Routingtabelle

![Zwei Router mit drei Netzen und dem Internet, darunter die Routingtabelle von R1 mit vier Zeilen](grafiken/routing-netzplan.svg "Netzplan und Tabelle gehören zusammen: Jede Zeile beschreibt ein Netz aus dem Plan.")

| Spalte | Bedeutung |
|---|---|
| Zielnetz | Netzadresse **mit** Maske, nie die Adresse eines einzelnen PCs |
| Next Hop | Adresse des nächsten Routers. Bei eigenen Netzen «direkt» |
| Metrik | Kosten des Wegs, hier die Anzahl Router bis zum Ziel |
| Interface | eigener Anschluss, durch den das Paket hinausgeht |

### Regeln für eine richtige Tabelle

1. Netze, die direkt angeschlossen sind, kennt der Router von selbst (Metrik 0).
2. Für jedes andere Netz braucht er eine Route.
3. Der **Next Hop liegt immer in einem direkt angeschlossenen Netz**. Es ist die Adresse des Nachbarn auf der gemeinsamen Leitung, nicht die eigene.
4. Auch die Verbindung zwischen zwei Routern ist ein eigenes IP-Netz, meist ein [/30](ip-subnetting.md#verbindung-zwischen-zwei-routern).
5. Jedes Paket braucht auch einen **Rückweg**. Kennt der andere Router das Absendernetz nicht, kommt keine Antwort, obwohl der Hinweg stimmt.

### Welche Zeile gilt?

Passen mehrere Einträge, gewinnt der mit dem **längsten Präfix**, also der genaueste. [Q10] Die Metrik zählt nur unter Routen zum gleichen Ziel.

::: beispiel Longest Prefix Match
Tabelle: `10.0.0.0/8` über X, `10.40.0.0/16` über Y, `0.0.0.0/0` über Z.

- Ziel `10.40.20.5`: passt zu allen drei, /16 ist am genauesten, also **Y**.
- Ziel `10.99.1.1`: passt zu /8 und /0, also **X**.
- Ziel `198.51.100.7`: nur /0 passt, also **Z**.
:::

## Standardroute

Niemand kann jedes Netz der Welt eintragen. Die **Standardroute** (Default Route) `0.0.0.0/0` gilt für alles, wofür es keine genauere Zeile gibt. Sie hat das kürzeste Präfix und kommt deshalb immer zuletzt dran. Netze, die ohnehin über die Standardroute erreichbar sind, trägt man nicht noch einmal einzeln ein.

Gibt es weder eine passende Route noch eine Standardroute, verwirft der Router das Paket und meldet «Destination Unreachable».

::: achtung Zwei Standardrouten, die aufeinander zeigen
Schickt R1 alles Unbekannte an R2 und R2 alles Unbekannte an R1, kreist ein Paket zu einem nicht vorhandenen Netz hin und her, bis die TTL auf 0 ist. In `tracert` sieht man dann abwechselnd dieselben zwei Adressen.
:::

### Beim PC heisst sie Standardgateway

Auch ein PC hat eine kleine Routingtabelle (`route print`). Liegt das Ziel nicht im eigenen Subnetz, schickt er das Paket an sein **Standardgateway**, die Adresse des Routers im eigenen Netz. Fehlt sie oder ist sie falsch, funktioniert im eigenen Netz alles, nach draussen aber nichts.

## Statisches Routing

Jemand trägt die Routen von Hand ein. Auf der Befehlszeile sieht das zum Beispiel so aus (R1 aus der Grafik oben):

```text
enable
configure terminal
interface eth0
 ip address 10.40.10.1/24
interface eth1
 ip address 10.40.99.1/30
exit
ip route 10.40.20.0/24 10.40.99.2
ip route 0.0.0.0/0 10.40.99.2
end
show ip route
copy running-config startup-config
```

In dieser Tabelle wäre die Zeile für `10.40.20.0/24` eigentlich überflüssig, weil sie zum gleichen Next Hop führt wie die Standardroute. Sie steht hier, damit man beide Formen sieht.

::: achtung Speichern nicht vergessen
Die **running-config** gilt sofort, liegt aber nur im Arbeitsspeicher. Erst als **startup-config** übersteht sie einen Neustart.
:::

## Dynamisches Routing

Die Router tauschen ihre Netze selbst aus. Man sagt jedem nur, welche eigenen Netze er bekannt geben soll. Fällt eine Leitung aus, suchen sie einen Ersatzweg.

### Ablauf

1. **Hello:** Der Router meldet sich per Multicast bei seinen Nachbarn. Antwortet einer, entsteht eine Nachbarschaft.
2. **Austausch:** Beide teilen einander mit, welche Netze sie kennen.
3. **Bild des Netzes:** Aus allen Angaben entsteht eine Übersicht.
4. **Beste Wege:** Für jedes Netz wird der günstigste Weg berechnet und in die Routingtabelle geschrieben.
5. **Änderungen:** Fällt etwas aus, wird neu gerechnet.

Der Zustand, in dem alle Router wieder dasselbe, richtige Bild haben, heisst **Konvergenz**. Die Zeit vom Ausfall bis dahin ist die **Konvergenzzeit**. Sie hängt von Protokoll, Grösse und Aufbau des Netzes ab. Je kürzer, desto besser.

::: skript Nicht jeder Router kennt das ganze Netz
Das Skript beschreibt es so, als kenne am Ende jeder Router die gesamte Topologie. Das gilt für **Link-State**-Protokolle wie OSPF. Bei **Distanzvektor**-Protokollen wie RIP kennt ein Router nur seine Nachbarn und weiss: «Netz X ist über diesen Nachbarn n Sprünge entfernt.» [Q7] [Q8] RIP kennt auch keine Hello-Pakete.
:::

![Links fällt eine Leitung aus und der Verkehr steht, rechts weichen die Router über R2 aus](grafiken/statisch-dynamisch.svg "Dynamisches Routing hilft nur, wenn es einen zweiten Weg gibt.")

### Statisch oder dynamisch?

| | Statisch | Dynamisch |
|---|---|---|
| Aufwand am Anfang | klein bei wenigen Netzen | Protokoll einrichten |
| Aufwand bei Änderungen | jede Route an jedem Router | fast keiner |
| Ausfall einer Leitung | bleibt, bis jemand eingreift | Ersatzweg wird gesucht |
| Belastung | keine | etwas Rechenzeit und Verkehr |
| Kontrolle | Weg genau vorgegeben | Router entscheiden |
| Passt für | kleine Netze, Weg zum Provider | grössere Netze mit mehreren Wegen |

Oft mischt man beides: innen dynamisch, zum Provider eine statische Standardroute, die das Protokoll an die anderen Router weitergibt.

### Die Protokolle

Ein **autonomes System** ist ein Netz unter einer gemeinsamen Verwaltung, zum Beispiel das eines Providers. Innerhalb arbeitet ein **IGP** (Interior Gateway Protocol), zwischen autonomen Systemen ein **EGP** (Exterior Gateway Protocol).

| Protokoll | Art | Metrik | Einsatz |
|---|---|---|---|
| RIP | IGP, Distanzvektor | Hops, höchstens 15 | sehr kleine Netze, veraltet |
| OSPF | IGP, Link-State | Kosten nach Bandbreite | Firmennetze, herstellerunabhängig |
| EIGRP | IGP, erweiterter Distanzvektor | Bandbreite und Verzögerung | Netze mit Cisco-Geräten |
| IS-IS | IGP, Link-State | Kosten | grosse Provider |
| BGP | EGP, Pfadvektor | Weg über autonome Systeme und Regeln | Internet, zwischen Providern |

### RIP und OSPF im Vergleich

| | RIP Version 2 | OSPF |
|---|---|---|
| Ein Router kennt | Entfernung und Nachbar | die ganze Karte seines Bereichs |
| Updates | ganze Tabelle alle 30 Sekunden | bei Änderungen, dazu regelmässige Hello-Pakete |
| Grenze | 15 Hops, 16 gilt als unerreichbar | sehr gross, unterteilt in Areas |
| Konvergenz | langsam | schnell |
| Buchstabe in `show ip route` | R | O |

RIP zählt nur Router. Ein Weg über zwei langsame Leitungen gewinnt deshalb gegen einen über drei schnelle. OSPF rechnet mit der Bandbreite und nimmt die schnellen. [Q7] [Q8]

Bei beiden gibt `network` an, welche **eigenen, direkt angeschlossenen** Netze der Router bekannt gibt. Fremde Netze lernt er. Ein Routingprotokoll ersetzt nur die Routen, die Adressen an den Anschlüssen braucht es trotzdem.

## NAT: mit privaten Adressen ins Internet

Private Adressen werden im Internet nicht weitergeleitet. Der Router am Übergang ersetzt darum die Absenderadresse durch seine öffentliche und merkt sich über die Portnummern, welche Antwort zu welchem Gerät gehört. Das heisst **Source-NAT** oder NAPT. [Q11] Bei **Masquerade** nimmt der Router automatisch die Adresse, die sein Ausgang gerade hat.

## Befehle zur Kontrolle

| Zweck | Windows | Router |
|---|---|---|
| Eigene Adresse und Gateway | `ipconfig /all` | `show ip interface brief` |
| Routingtabelle | `route print` | `show ip route` |
| Erreichbarkeit | `ping <Ziel>` | `ping <Ziel>` |
| Weg | `tracert <Ziel>` | `traceroute <Ziel>` |
| Einstellungen | – | `show running-config` |

Reihenfolge bei Problemen: Haben alle Anschlüsse eine Adresse? Antwortet der direkte Nachbar? Steht die Route in der Tabelle? Kennt die Gegenseite den Rückweg?

Verwaltet wird ein Router über **SSH**, nicht über Telnet, und wenn möglich aus einem eigenen Verwaltungsnetz.

::: merke Das muss sitzen
- Routingtabelle: Zielnetz mit Maske, Next Hop, Metrik, Interface. Next Hop ist der Nachbar im gemeinsamen Netz.
- Das genaueste Präfix gewinnt, `0.0.0.0/0` kommt zuletzt.
- Hin- **und** Rückweg müssen stimmen.
- RIP zählt Hops (höchstens 15), OSPF rechnet mit Bandbreite, BGP verbindet Provider.
:::
