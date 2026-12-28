---
titel: IP-Subnetting
kurz: Netze in gleich und ungleich grosse Teile zerlegen, mit Kreisdiagramm und von Hand gerechnet.
quellen:
  - titel: Skript Block 08, IP-Subnetting (Folien)
    art: unterricht
    privat: Sc08_M129_IP_Subnetting_2627.pdf
  - titel: Begleitmaterial M08A, IP-Subnetting mit Übungen
    art: unterricht
    privat: M08A_M129_IP_Subnetting.pdf
  - titel: Arbeitsblatt IP-Berechnung
    art: unterricht
    privat: Arbeitsblatt IP-Berechnung_VoM.docx
  - titel: "RFC 4632: Classless Inter-domain Routing (CIDR)"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc4632
  - titel: "RFC 1918: Private Adressen"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc1918
  - titel: "RFC 3021: /31 für Punkt-zu-Punkt-Verbindungen"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc3021
  - titel: "Wikipedia: Subnetz"
    art: web
    url: https://de.wikipedia.org/wiki/Subnetz
  - titel: "Wikipedia: Netzklasse"
    art: web
    url: https://de.wikipedia.org/wiki/Netzklasse
---

Subnetting heisst, ein grosses Netz in kleinere zu zerlegen. An der Prüfung zählt, dass man es ohne IP-Rechner kann. Mit zwei Zahlen im Kopf geht das schnell: der Grösse des Netzes und der Stelle, an der es beginnt.

## IPv4 in Kürze

Eine IPv4-Adresse hat **32 Bit**, aufgeteilt in vier Oktette zu **8 Bit**. Jedes Oktett reicht von 0 bis 255. Insgesamt gibt es 2³² ≈ 4.3 Milliarden Adressen.

| Bit | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
|---|---|---|---|---|---|---|---|---|
| 74 = | 0 | 1 | 0 | 0 | 1 | 0 | 1 | 0 |

Umrechnen geht von links: Passt die Zahl hinein? Dann 1 schreiben und abziehen. 74 − 64 = 10, 10 − 8 = 2, 2 − 2 = 0, also `01001010`.

### Private Adressen

Diese Bereiche darf jeder intern verwenden. Im Internet werden sie nicht weitergeleitet, darum braucht es dort NAT. [Q5]

| Bereich | CIDR |
|---|---|
| 10.0.0.0 bis 10.255.255.255 | 10.0.0.0/8 |
| 172.16.0.0 bis 172.31.255.255 | 172.16.0.0/12 |
| 192.168.0.0 bis 192.168.255.255 | 192.168.0.0/16 |

## Warum Subnetze?

- **Weniger Broadcasts:** Jeder Broadcast erreicht alle Geräte im Netz. In kleineren Netzen betrifft er weniger.
- **Sicherheit:** Zwischen Subnetzen steht ein Router oder eine Firewall. Dort lässt sich regeln, wer wohin darf.
- **Ordnung:** Abteilung, Stockwerk oder Gerätetyp haben je ein eigenes Netz. Fehler bleiben auf ihr Teilnetz begrenzt.
- **Adressen sparen:** Jedes Netz bekommt nur so viele, wie es braucht.

Das Skript begründet es mit Kollisionen auf einem gemeinsamen Bus (CSMA/CD). So ist die Idee entstanden. Mit Switches und Vollduplex gibt es keine Kollisionen mehr, heute zählen die Gründe oben.

## Maske und CIDR

Die **Subnetzmaske** ist wie die Adresse 32 Bit lang. Wo sie 1 hat, ist **Netzanteil**, wo sie 0 hat, ist **Hostanteil**. Die Einsen stehen immer lückenlos links.

![Adresse 172.20.40.74 und Maske /26 in Bits, 26 Bit Netzanteil und 6 Bit Hostanteil](grafiken/bitgrenze.svg "Netz- und Broadcastadresse erhält man, indem man alle Hostbits auf 0 oder auf 1 setzt.")

- **Netzadresse:** alle Hostbits 0. Sie bezeichnet das Netz selbst.
- **Broadcastadresse:** alle Hostbits 1. Sie erreicht alle Geräte im Netz.
- Beide darf kein Gerät bekommen. Darum gilt: **Hosts = 2ⁿ − 2**, mit n = Anzahl Hostbits.

Zwei Geräte sind genau dann im selben Netz, wenn ihr Netzanteil gleich ist. Nur dann reden sie direkt miteinander, sonst geht es über das Gateway.

### Von den Klassen zu CIDR

Früher legte die erste Zahl der Adresse die Maske fest: [Q8]

| Klasse | Erstes Oktett | Standardmaske |
|---|---|---|
| A | 1 bis 126 | 255.0.0.0 (/8) |
| B | 128 bis 191 | 255.255.0.0 (/16) |
| C | 192 bis 223 | 255.255.255.0 (/24) |

Das war zu grob. Eine Firma mit 500 Geräten brauchte ein Klasse-B-Netz und verschwendete über 65 000 Adressen. Seit 1993 gibt es **CIDR** (Classless Inter-Domain Routing): Die Grenze darf an jeder Stelle liegen und wird als Suffix angegeben. `/26` heisst 26 Einsen. [Q4] Ohne Suffix oder Maske ist eine Adresse deshalb unvollständig.

### Die Tabelle zum Auswendiglernen

| Suffix | Letztes Oktett der Maske | Adressen | Hosts | Teile eines /24 |
|---|---|---|---|---|
| /24 | 0 | 256 | 254 | 1 |
| /25 | 128 | 128 | 126 | 2 |
| /26 | 192 | 64 | 62 | 4 |
| /27 | 224 | 32 | 30 | 8 |
| /28 | 240 | 16 | 14 | 16 |
| /29 | 248 | 8 | 6 | 32 |
| /30 | 252 | 4 | 2 | 64 |

Trick: **Maske = 256 − Netzgrösse.** Ein 32er-Netz hat 256 − 32 = 224.

## Eine Adresse auswerten

Gegeben: `10.70.5.171/28`

1. Netzgrösse: 32 − 28 = 4 Hostbits, 2⁴ = **16** Adressen. Maske 256 − 16 = 240, also 255.255.255.240.
2. Netzadresse: grösstes Vielfaches von 16, das in 171 passt. 10 × 16 = 160, also **10.70.5.160**.
3. Broadcast: eine Adresse vor dem nächsten Netz. 160 + 16 − 1 = 175, also **10.70.5.175**.
4. Hosts: 10.70.5.161 bis 10.70.5.174, das sind 14.

::: beispiel Sind zwei PCs im selben Netz?
`192.168.77.93` und `192.168.77.101`

- Bei /27 (32er-Netze): 93 liegt in 64 bis 95, 101 liegt in 96 bis 127. **Nein.**
- Bei /26 (64er-Netze): beide liegen in 64 bis 127. **Ja.**
:::

## Gleich grosse Teile

Jedes Bit, das man vom Hostanteil zum Netzanteil verschiebt, verdoppelt die Anzahl Netze und halbiert ihre Grösse.

| Verschobene Bits | Teile | Neues Suffix bei /24 |
|---|---|---|
| 1 | 2 | /25 |
| 2 | 4 | /26 |
| 3 | 8 | /27 |
| 4 | 16 | /28 |

![Kreis mit vier gleichen Vierteln, die bei 0, 64, 128 und 192 beginnen](grafiken/kreis-gleich.svg "Das /24-Netz als Kreis mit 256 Adressen. Es beginnt oben bei 0 und läuft im Uhrzeigersinn.")

Gerechnet kommt dasselbe heraus. Die zwei neuen Netzbits können 00, 01, 10 oder 11 sein:

| Netz | Letztes Oktett von | bis |
|---|---|---|
| A (00) | `00`000000 = 0 | `00`111111 = 63 |
| B (01) | `01`000000 = 64 | `01`111111 = 127 |
| C (10) | `10`000000 = 128 | `10`111111 = 191 |
| D (11) | `11`000000 = 192 | `11`111111 = 255 |

::: achtung Fünf, sechs oder sieben Teile gibt es nicht
Möglich sind nur Zweierpotenzen. Wer sechs gleich grosse Netze braucht, macht acht (/27) und behält zwei als Reserve.
:::

### Zum Ausprobieren

::subnetz

## Ungleich grosse Teile

In der Praxis braucht jedes Netz eine andere Grösse. Zu den Geräten kommen immer noch dazu:

- 1 Netzadresse
- 1 Broadcastadresse
- mindestens 1 Adresse für den Router
- Adressen für verwaltbare Switches, Drucker und Access Points

Danach auf die nächste Zweierpotenz **aufrunden**.

::: beispiel 192.168.60.0/24 aufteilen
Gebraucht werden Netze für 100, 40 und 20 PCs und eine Verbindung zwischen zwei Routern.

| Netz | Bedarf | Grösse | Netzadresse | Hosts | Broadcast |
|---|---|---|---|---|---|
| A | 100 + 3 = 103 | 128 (/25) | .0 | .1 bis .126 | .127 |
| B | 40 + 3 = 43 | 64 (/26) | .128 | .129 bis .190 | .191 |
| C | 20 + 3 = 23 | 32 (/27) | .192 | .193 bis .222 | .223 |
| D | 2 + 2 = 4 | 4 (/30) | .224 | .225 und .226 | .227 |

Ab .228 bleiben 28 Adressen frei.
:::

![Kreis mit einer Hälfte, einem Viertel, einem Achtel und einem schmalen Stück](grafiken/kreis-ungleich.svg "Bei 12 Uhr mit dem grössten Netz beginnen, dann im Uhrzeigersinn immer kleiner.")

Die Regel **gross vor klein** ist im Unterricht verbindlich. [Q2] So beginnt jedes Netz automatisch an einer erlaubten Stelle.

::: achtung Die Falle bei 30 Geräten
Ein 32er-Netz hat 30 Hostadressen. 30 PCs passen nur hinein, wenn kein Router dabei ist. Mit Router sind es 31 Geräte, und es braucht ein 64er-Netz. Immer zuerst alles zusammenzählen, dann aufrunden.
:::

### Nachträglich ein Netz einfügen

Passt es in eine Lücke? Dafür müssen zwei Dinge stimmen: Die Lücke ist gross genug, **und** das Netz kann dort an einem Vielfachen seiner Grösse beginnen. Im Beispiel oben sind ab .228 zwar 28 Adressen frei, ein 16er-Netz darf aber erst bei .240 beginnen. Dort passt es bis .255 genau hinein.

## Überlappung

Ein Netz darf nur an einem **Vielfachen seiner Grösse** beginnen. Ein 128er-Netz also bei 0 oder 128, ein 64er-Netz bei 0, 64, 128 oder 192.

![Ein geplantes 128er-Netz ab 64 überlappt mit Netz A, ab 128 funktioniert es](grafiken/ueberlappung.svg "Oben der Fehler, unten die Lösung.")

Warum das schiefgeht: Mit der Maske /25 entscheidet das erste Bit im letzten Oktett über das Netz. Nimmt man zwei PCs aus dem geplanten Bereich 64 bis 191, zum Beispiel .100 (`0`1100100) und .150 (`1`0010110), ist dieses Bit verschieden. Sie sehen sich gegenseitig in einem fremden Netz, obwohl sie im selben sein sollten. Und .100 glaubt, das ganze Netz A gehöre zu ihm.

Test für eine Aufgabe wie «Ist `10.9.8.20/29` eine gültige Netzadresse?»: 8er-Netze beginnen bei 0, 8, 16, 24. 20 ist kein Vielfaches von 8, also **nein**. Die Adresse liegt im Netz .16.

## Verbindung zwischen zwei Routern

Zwischen zwei Routern stehen keine PCs, zwei Adressen genügen. Üblich ist ein **/30**: 4 Adressen, davon 2 nutzbar. Es gibt dafür sogar **/31** mit genau zwei Adressen, ohne Netz- und Broadcastadresse. [Q6] Im Unterricht wird mit /30 gerechnet.

## Üben

1. Netzadresse, Broadcast und Anzahl Hosts von `172.30.8.200/27`?
2. Welche Maske hat ein Netz mit 16 Adressen?
3. Ein Büro hat 25 PCs, 3 Switches mit Weboberfläche und einen Router. Wie gross muss das Netz sein?
4. Teile `192.168.90.0/24` auf: 60 PCs, 25 PCs, 10 PCs, jedes Netz mit einem Router.

::: beispiel Lösungen
1. 32er-Netze: 200 liegt in 192 bis 223. Netz `172.30.8.192`, Broadcast `172.30.8.223`, 30 Hosts.
2. 256 − 16 = 240, also `255.255.255.240` (/28).
3. 25 + 3 + 1 + 2 = 31, es passt in ein **32er-Netz** (/27). Reserve: eine Adresse, in der Praxis nähme man /26.
4. 60 + 3 = 63: `.0/26`. 25 + 3 = 28: `.64/27`. 10 + 3 = 13: `.96/28`. Frei ab `.112`.
:::

::: merke Das muss sitzen
- Grösse = 2 hoch Hostbits, Hosts = Grösse − 2, Maske = 256 − Grösse.
- Netzadresse = grösstes Vielfaches der Grösse, das in die Zahl passt.
- Bedarf = Geräte + Router + Netzadresse + Broadcast, dann aufrunden.
- Im Kreis gross vor klein, dann überlappt nichts.
:::
