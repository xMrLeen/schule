---
titel: "Protokollanalyse: ARP und DHCP"
kurz: Wie ein Gerät zu seiner IP-Adresse kommt und wie es die MAC-Adresse der anderen findet.
quellen:
  - titel: Skript Block 05 bis 07, Protokollanalyse
    art: unterricht
    privat: Sc05_06_07_M129_Rueckblick_Protokollanalyse_2627.pdf
  - titel: "RFC 826: Address Resolution Protocol"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc826
  - titel: "RFC 2131: Dynamic Host Configuration Protocol"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc2131
  - titel: "RFC 2132: DHCP Options"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc2132
  - titel: "RFC 3927: Adressen aus 169.254.0.0/16"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc3927
  - titel: "Wikipedia: Address Resolution Protocol"
    art: web
    url: https://de.wikipedia.org/wiki/Address_Resolution_Protocol
  - titel: "Wikipedia: Dynamic Host Configuration Protocol"
    art: web
    url: https://de.wikipedia.org/wiki/Dynamic_Host_Configuration_Protocol
---

Beide Protokolle laufen im Hintergrund, bevor man überhaupt eine Seite öffnen kann. **DHCP** gibt dem Gerät seine Netzwerkeinstellungen, **ARP** sucht danach zu jeder IP-Adresse im eigenen Netz die passende MAC-Adresse.

## ARP

Ein Programm kennt die IP-Adresse des Ziels. Ethernet braucht aber eine MAC-Adresse, sonst weiss der Switch nicht, wohin mit dem Frame. Das **Address Resolution Protocol** schliesst diese Lücke. Es steckt direkt im Ethernet-Frame (EtherType `0x0806`), nicht in einem IP-Paket, und funktioniert nur im eigenen Netz. [Q2]

### Ablauf

1. Der PC prüft mit der [Subnetzmaske](ip-subnetting.md#maske-und-cidr), ob das Ziel im eigenen Subnetz liegt.
2. Er schaut im **ARP-Cache** nach, ob er die MAC schon kennt.
3. Wenn nicht, schickt er einen **ARP-Request** als Broadcast an `FF-FF-FF-FF-FF-FF`: «Wer hat diese IP?»
4. Alle im Netz lesen die Frage. Wer nicht gemeint ist, verwirft sie. Der Gesuchte antwortet mit einem **ARP-Reply** direkt an den Fragenden.
5. Der PC speichert die Antwort im Cache und schickt den eigentlichen Frame ab.

![PC A fragt per Broadcast nach der IP von PC C, B verwirft die Frage, C antwortet direkt](grafiken/arp-ablauf.svg "Die Frage geht an alle, die Antwort nur an einen.")

### Wenn das Ziel in einem anderen Netz liegt

Dann fragt der PC nicht nach der MAC des Ziels, sondern nach der MAC des **Standardgateways**. Ein Broadcast kommt nämlich nicht über den Router hinaus. Der Frame geht an die MAC des Routers, das Paket darin trägt weiterhin die IP des Ziels. Dahinter macht der Router für den nächsten Abschnitt dasselbe.

::: beispiel Zwei Ziele, zwei Fragen
PC `10.20.30.11/24`, Gateway `10.20.30.1`.

- Ziel `10.20.30.40`: gleiches Netz, ARP fragt nach **10.20.30.40**.
- Ziel `198.51.100.7`: anderes Netz, ARP fragt nach **10.20.30.1**.
:::

### Der Cache

`arp -a` zeigt die gespeicherten Einträge. Sie verfallen nach kurzer Zeit, damit ein ausgetauschtes Gerät nicht dauerhaft unter der falschen MAC gesucht wird. Mit `arp -d *` löscht man sie (als Administrator).

### ARP-Spoofing

ARP prüft nicht, ob eine Antwort stimmt. Ein Angreifer im selben Netz kann deshalb behaupten: «Die IP des Routers gehört zu meiner MAC.» Der Verkehr der anderen läuft dann über ihn, und er kann mitlesen oder verändern (**Man-in-the-Middle**).

Schutz: Dynamic ARP Inspection auf dem Switch, getrennte Netze für Gäste und vor allem Verschlüsselung wie HTTPS. Wer verschlüsselte Daten abfängt, kann damit wenig anfangen.

## DHCP

Ohne DHCP müsste man an jedem Gerät Adresse, Maske, Gateway und DNS-Server von Hand eintragen und aufpassen, dass keine Adresse doppelt vorkommt. Das **Dynamic Host Configuration Protocol** erledigt das automatisch. Der Server hört auf **UDP 67**, der Client auf **UDP 68**. [Q3]

### Vier Schritte: DORA

![Client und Server tauschen Discover, Offer, Request und Acknowledge aus](grafiken/dhcp-dora.svg "Discover, Offer, Request, Acknowledge: die Anfangsbuchstaben ergeben DORA.")

- Der Client hat noch keine Adresse. Er sendet darum von `0.0.0.0` an `255.255.255.255`.
- Auch der **Request** ist ein Broadcast. Haben mehrere Server etwas angeboten, sehen so alle, welches Angebot angenommen wurde, und die anderen geben ihre Adresse wieder frei.

### Was der Server mitgibt

| Einstellung | Option |
|---|---|
| Subnetzmaske | 1 |
| Standardgateway | 3 |
| DNS-Server (einer oder mehrere) | 6 |
| Domänenname | 15 |
| Zeitserver (NTP) | 42 |
| Laufzeit (Lease) | 51 |

[Q4]

### Lease: Adresse auf Zeit

Die Adresse ist nur geliehen, die Dauer heisst **Lease**. Nach der Hälfte der Zeit fragt der Client beim gleichen Server nach einer Verlängerung. Klappt das nicht, versucht er es nach 87.5 % bei allen Servern. Erst wenn die Zeit ganz abgelaufen ist, muss er die Adresse abgeben. [Q3]

Für Server, Drucker und Router eignen sich wechselnde Adressen nicht. Router bekommen eine feste Adresse von Hand. Für Drucker und Server nimmt man oft eine **Reservierung**: Der DHCP-Server gibt einer bestimmten MAC immer dieselbe IP.

### DHCP über mehrere Netze

Ein Discover ist ein Broadcast und endet am Router. Man bräuchte also in jedem Netz einen eigenen DHCP-Server. Einfacher ist ein **DHCP-Relay**: Der Router nimmt die Anfrage entgegen und leitet sie als normales Paket an den zentralen Server weiter.

### Wenn kein Server antwortet

Der PC gibt sich dann selbst eine Adresse aus `169.254.0.0/16` (**APIPA**). [Q5] Damit erreicht er höchstens Geräte im selben Netz, denen es gleich geht, aber kein Internet. Sieht man eine solche Adresse, sucht man beim DHCP-Server, beim Kabel oder beim VLAN.

```text
ipconfig /all        zeigt Adresse, Gateway, DNS, DHCP-Server und Lease
ipconfig /release    gibt die Adresse zurück
ipconfig /renew      fordert eine neue an
```

### Angriffe

DHCP-Clients vertrauen dem ersten Server, der antwortet. Das lässt sich ausnutzen:

- **Starvation:** Der Angreifer fordert mit erfundenen MAC-Adressen so lange Adressen an, bis keine mehr frei sind.
- **Rogue DHCP:** Ein fremder Server verteilt falsche Einstellungen, zum Beispiel sich selbst als Gateway oder DNS-Server. Das passiert auch ohne Absicht, wenn jemand einen Heimrouter am falschen Port einsteckt.

Dagegen hilft **DHCP-Snooping** auf dem Switch: DHCP-Antworten sind nur an dem Port erlaubt, an dem der echte Server hängt.

::: merke Das muss sitzen
- ARP: IP zu MAC, nur im eigenen Netz. Request als Broadcast, Reply direkt. Fremdes Netz: nach dem Gateway fragen.
- DHCP: Discover, Offer, Request, Acknowledge. UDP 67 Server, 68 Client.
- 169.254.x.x = kein DHCP-Server erreicht.
- Beide Protokolle prüfen niemanden. Darum funktionieren ARP-Spoofing und Rogue DHCP.
:::
