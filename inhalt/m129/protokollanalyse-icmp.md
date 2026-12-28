---
titel: "Protokollanalyse: ICMP"
kurz: Was ein Protokoll festlegt, wie Ping und Traceroute funktionieren und wie man Fehler eingrenzt.
quellen:
  - titel: Skript Block 05 bis 07, Protokollanalyse
    art: unterricht
    privat: Sc05_06_07_M129_Rueckblick_Protokollanalyse_2627.pdf
  - titel: "RFC 792: Internet Control Message Protocol"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc792
  - titel: "RFC 791: Internet Protocol (TTL)"
    art: norm
    url: https://www.rfc-editor.org/rfc/rfc791
  - titel: "Wikipedia: Traceroute"
    art: web
    url: https://de.wikipedia.org/wiki/Traceroute
  - titel: "Microsoft: ping"
    art: web
    url: https://learn.microsoft.com/de-de/windows-server/administration/windows-commands/ping
  - titel: "Microsoft: tracert"
    art: web
    url: https://learn.microsoft.com/de-de/windows-server/administration/windows-commands/tracert
  - titel: Wireshark User's Guide
    art: web
    url: https://www.wireshark.org/docs/wsug_html_chunked/
---

In den Blöcken 05 bis 07 geht es um die Protokolle, die man in fast jedem Netz sieht. Dieses Kapitel beginnt mit der Frage, was ein Protokoll überhaupt ist, und nimmt dann ICMP auseinander, das Protokoll hinter `ping`.

## Was ein Protokoll festlegt

Ein Protokoll ist eine Abmachung zwischen zwei Seiten. Wer selbst eines erfindet, merkt schnell, was alles geregelt sein muss:

- **Aufbau der Nachricht:** Welche Felder gibt es, in welcher Reihenfolge, wie lang?
- **Adressierung:** Wer ist gemeint, wer hat gesendet?
- **Ablauf:** Wer beginnt, was darf darauf folgen, wie endet das Gespräch?
- **Fehler:** Was passiert, wenn etwas fehlt, doppelt kommt oder falsch ist? Wie lange wartet man?
- **Version:** Woran erkennt man, dass die Gegenseite etwas Neueres spricht?

Damit andere es nachbauen können, muss es aufgeschrieben sein. Genau das ist ein RFC.

### Steckbrief der fünf Protokolle

| Protokoll | Schicht | Port | RFC | Aufgabe | Befehl unter Windows |
|---|---|---|---|---|---|
| ICMP | 3 | keiner | 792 (1981) | Fehler- und Testmeldungen zu IP | `ping`, `tracert` |
| [ARP](protokollanalyse-arp-dhcp.md) | 2/3 | keiner | 826 (1982) | IP-Adresse zu MAC-Adresse | `arp -a` |
| [DHCP](protokollanalyse-arp-dhcp.md#dhcp) | 7 | UDP 67, 68 | 2131 (1997) | Netzwerkeinstellungen verteilen | `ipconfig /all` |
| [DNS](protokollanalyse-dns-http.md) | 7 | UDP und TCP 53 | 1034, 1035 (1987) | Name zu IP-Adresse | `nslookup` |
| [HTTP](protokollanalyse-dns-http.md#http) | 7 | TCP 80, 443; UDP 443 | 9110 bis 9114 (2022) | Webseiten übertragen | `curl` |

ICMP und ARP haben keine Ports, weil Ports erst auf Schicht 4 dazukommen.

## ICMP

IP selbst ist einfach gebaut: Es verschickt Pakete, garantiert aber nichts. Geht etwas schief, braucht es jemanden, der Bescheid gibt. Das macht das **Internet Control Message Protocol**. Seine Nachrichten stecken direkt im IP-Paket (Protokollnummer 1), ohne TCP oder UDP.

| Typ | Name | Bedeutung |
|---|---|---|
| 0 | Echo Reply | Antwort auf Ping |
| 3 | Destination Unreachable | Netz, Host oder Port nicht erreichbar |
| 5 | Redirect | «Nimm einen anderen Router, der ist näher» |
| 8 | Echo Request | Anfrage von Ping |
| 11 | Time Exceeded | TTL ist abgelaufen |

[Q2] Zu einigen Typen gehört ein **Code**, der es genauer sagt. Bei Typ 3 heisst Code 0 «Netz nicht erreichbar», Code 1 «Host nicht erreichbar» und Code 3 «Port nicht erreichbar».

## Ping

`ping` schickt einen Echo Request und misst, wie lange es bis zum Echo Reply dauert.

```text
> ping 10.20.30.1

Antwort von 10.20.30.1: Bytes=32 Zeit=1ms TTL=64
```

- **Zeit** ist der Hin- und Rückweg zusammen.
- **TTL** ist der Restwert im Antwortpaket. Linux beginnt üblicherweise bei 64, Windows bei 128. Steht hier zum Beispiel 57, hat die Antwort wohl 64 − 57 = 7 Router durchlaufen.

| Meldung | Was sie bedeutet |
|---|---|
| Antwort von … | Schichten 1 bis 3 funktionieren in beide Richtungen |
| Zeitüberschreitung der Anforderung | Es kam nichts zurück: Gerät aus, Rückweg fehlt oder eine Firewall sperrt |
| Zielhost nicht erreichbar | Ein Router oder der eigene PC weiss nicht, wie das Ziel zu erreichen ist |
| Gültigkeitsdauer wurde bei der Übertragung überschritten | TTL abgelaufen, meistens eine Routingschleife |

::: achtung Keine Antwort heisst nicht «Gerät ist aus»
Viele Firewalls lassen Ping nicht durch, auch die von Windows in öffentlichen Netzen. Umgekehrt beweist ein erfolgreicher Ping nur die Schichten 1 bis 3. Der Webserver darauf kann trotzdem abgestürzt sein.
:::

## TTL

Jedes IPv4-Paket trägt einen Zähler, die **Time To Live**. Jeder Router zieht 1 ab. Kommt er auf 0, wird das Paket verworfen, und der Router meldet das dem Absender. So kreist bei einer falschen Route kein Paket ewig. Bei IPv6 heisst das Feld ehrlicher **Hop Limit**.

::: skript TTL 0 heisst «Time Exceeded», nicht «Host unreachable»
Im Skript zum Routing steht als Rückmeldung «Host unreachable». Laut RFC 792 ist es **Time Exceeded (Typ 11)**. [Q2] «Host unreachable» ist Typ 3, Code 1, und bedeutet, dass das Ziel nicht erreichbar ist. Der Unterschied hilft bei der Fehlersuche: Typ 11 deutet auf eine Schleife, Typ 3 auf eine fehlende Route oder ein ausgeschaltetes Gerät.
:::

## Traceroute

Traceroute macht aus der Fehlermeldung ein Werkzeug. Es schickt Pakete mit absichtlich zu kleiner TTL: zuerst 1, dann 2, dann 3. Jeder Router auf dem Weg meldet sich dadurch einmal, und am Ende steht die ganze Strecke da.

![Vier Versuche mit TTL 1 bis 4, die ersten drei enden je bei einem Router, der vierte erreicht das Ziel](grafiken/ttl-traceroute.svg "Mit jedem Versuch kommt das Paket einen Router weiter.")

- Unter Windows heisst der Befehl `tracert` und sendet Echo Requests. Unter Linux heisst er `traceroute` und benutzt standardmässig UDP. [Q4]
- Drei Sterne `* * *` bedeuten nur, dass dieser Router nicht antwortet. Geht es dahinter weiter, ist alles in Ordnung.
- `pathping` läuft den Weg ebenfalls ab und misst zusätzlich, wo Pakete verloren gehen.

## Fehler eingrenzen

Statt zu raten, geht man die Schichten von unten nach oben durch und schliesst Teil um Teil aus.

| Schritt | Prüfen | Schicht | Befehl oder Handgriff |
|---|---|---|---|
| 1 | Leuchtet die LED, steckt das Kabel, ist WLAN verbunden? | 1/2 | hinschauen |
| 2 | Hat der PC eine gültige Adresse, Maske, Gateway, DNS? | 3 | `ipconfig /all` |
| 3 | Läuft der eigene Netzwerkstapel? | 3 | `ping 127.0.0.1` |
| 4 | Ist der Router erreichbar? | 3 | `ping <Gateway>` |
| 5 | Kommt man ins Internet? | 3 | `ping 8.8.8.8` |
| 6 | Funktionieren Namen? | 7 | `nslookup example.com` |
| 7 | Antwortet der Dienst? | 4/7 | Browser, `Test-NetConnection example.com -Port 443` |

::: beispiel Ping auf 8.8.8.8 geht, Webseiten nicht
Schichten 1 bis 3 und der Weg ins Internet sind damit in Ordnung. Der Fehler liegt weiter oben, am wahrscheinlichsten bei DNS. `nslookup` bestätigt es.
:::

Eine Adresse, die mit **169.254** beginnt, zeigt, dass kein DHCP-Server geantwortet hat. Mehr dazu bei [DHCP](protokollanalyse-arp-dhcp.md#wenn-kein-server-antwortet).

### Wireshark

Wireshark zeichnet Frames auf und zeigt jeden Header nach Schichten geordnet. [Q7] Nützliche Anzeigefilter: `icmp`, `arp`, `dhcp`, `dns`, `http`, `ip.addr == 10.20.30.11`. An einem Switch sieht man nur den eigenen Verkehr und Broadcasts. Aufzeichnen darf man nur im eigenen Netz oder mit Erlaubnis.

## Missbrauch von ICMP

- **Ping-Flood:** sehr viele Echo Requests, bis Leitung oder Gerät überlastet ist (DoS, von vielen Rechnern aus DDoS).
- **Erkundung:** Mit Ping und Traceroute findet man heraus, welche Geräte es gibt und wie das Netz aufgebaut ist.

ICMP ganz zu sperren, ist trotzdem keine gute Idee, denn auch nützliche Fehlermeldungen gehen dann verloren. Besser begrenzt man die Menge pro Sekunde.

::: merke Das muss sitzen
- ICMP: Schicht 3, kein Port, RFC 792. Typ 8 Anfrage, Typ 0 Antwort, Typ 3 nicht erreichbar, Typ 11 Zeit abgelaufen.
- TTL schützt vor endlos kreisenden Paketen, Traceroute nutzt sie zum Aufspüren des Wegs.
- Fehlersuche von unten nach oben: Kabel, Adresse, Gateway, Internet, Name, Dienst.
:::
