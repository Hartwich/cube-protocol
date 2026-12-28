# Cube Protocol — Mechaniken-Katalog & Level-Ideen

Dieses Dokument hält alle **bereits umgesetzten** Spielmechaniken sowie Ideen für zukünftige Testkammern fest, damit neue Level jederzeit gezielt darauf aufbauen können.

## 1. Bereits umgesetzte Mechaniken (v1 + v2)

### Grundelemente & Architektur
- **Standard-Kacheln (`tiles: "standard"`)**: begehbare Keramik-Plattformen (Ebene `elevation: 0` oder Hochdeck `elevation: 1` auf `y = 0.85`).
- **Wandpfeiler (`tiles: "wall"`)**: blockieren Würfel und Laserstrahlen vollständig.
- **Abgrund (Void)**: Würfel ohne Bodenunterstützung fallen per Schwerkraft in die Tiefe und lösen den Kammer-Respawn aus.
- **Zielplatten (`goals`)**: farbgebundene Zielpads; alle aktiven Spieler müssen gleichzeitig `650 ms` auf ihren Zielen stehen.

### Schalter & Brücken
- **Halte-Schalter (`buttons.mode: "hold"`)**: Kanal ist nur aktiv, solange ein passender Würfel stehen bleibt (nutzbar für Brücken, Stacheln, Laser-Abschaltung, Fähren, Lifte).
- **Umschalter (`buttons.mode: "toggle"`)**: schaltet den Kanal beim Betreten dauerhaft um.
- **Farbfilter-Schalter (`buttons.colorFilter`)**: reagiert nur auf Würfel einer bestimmten Farbe.
- **Einziehbare Brücken (`bridges`)**: erscheinen/verschwinden über Kanäle (optional invertierbar mit `invert: true`).

### Gefahren & Timing
- **Getaktete Stacheln (`spikes.triggerMode: "timed"`)**: fahren rhythmisch mit konfigurierbarem `periodMs` und `phaseOffsetMs` aus.
- **Kanal-Stacheln (`spikes.triggerMode: "channel"`)**: werden durch Halte- oder Umschalter aktiviert bzw. eingefahren (`invert: true` = dauerhaft aktiv, bis der Schalter gedrückt wird).
- **Versteckte Näherungs-Stacheln (`spikes.triggerMode: "proximity"`, `hidden: true`)**: ohne gelbe Warnmarkierung! Ab **v2.2 sofort tödlich** (`radius <= 0.48`, mit Swept-Mittelpunktprüfung — kein Durchfahren mit Anlauf mehr möglich).
- **Unmarkierte Zonen-Stacheln (`spikes.triggerMode: "zone"`, `hidden: true`)**: fahren immer dann aus, wenn eine andere (oder bestimmte) Person ein unmarkiertes Feld/Areal (`zoneTiles`) betritt.
- **Bröckel-Kacheln (`crumbleTiles`)**: wackeln nach Betreten (`crumbleDelayMs`, Standard `800 ms`), stürzen danach in den Abgrund und können optional nach `respawnMs` wieder erscheinen.
- **Förderbänder (`conveyors`)**: verschieben Würfel und Schiebe-Blöcke stetig in `dir` — optional kanal-gesteuert oder umkehrbar (`reverseOnChannel: true`).
- **Eis-Kacheln (`iceTiles`)**: stark verringerte Reibung und Beschleunigung; Würfel und Blöcke gleiten weit nach!
- **Explosions-Minen (`mines`)**: aktivieren sich bei Annäherung (`triggerRadius`), blinken während `fuseMs`, detonieren mit Flächenschaden (`blastRadius`) und lösen Nachbar-Minen per Kettenreaktion aus.

### Laser-Systeme (mit exakter Winkel-, Multi-Bounce- & Swept-Hitbox)
- **Statischer Farb-Laser (`lasers.aimMode: "fixed"`)**: blockt gleichfarbige Würfel sicher ab (und schützt alle dahinter!), tötet andersfarbige Würfel sofort.
- **Unblockbarer Barriere-Laser (`lasers.color: "all"`, `#e879f9`)**: tötet **alle** Farben sofort — niemand kann ihn mit dem Körper abblocken, sodass Halte-/Umschalter oder Schiebe-/Schild-Blöcke zwingend erforderlich sind.
- **Schalt-/Halte-Laser (`channelId`, `invert`)**: kann je nach Level per Umschalter *oder* nur solange ein Spieler auf einem Halte-Feld steht deaktiviert werden.
- **Zielsuchender Laser (`aimMode: "track_nearest"` / `"track_slot"`)**: dreht sich kontinuierlich in Richtung eines andersfarbigen Teampartners (oder bei `color: "all"` zum nächstgelegenen Würfel) — der passende Farbpartner muss aktiv in den Strahl fahren, um ihn abzuschirmen!
- **Bewegungsgekoppelter Dreh-Laser (`aimMode: "linked_rotate"`)**: der Laserwinkel folgt direkt der X- oder Z-Position eines bestimmten Teammitglieds (`linkedSlot`, `linkedAxis`, `minAngleRad`..`maxAngleRad`).
- **Patrouillierende Laser-Türme (`patrolToX`, `patrolToZ`, `patrolSpeed`, `patrolChannelId`)**: fahren entlang einer Schiene hin und her und bleiben dabei solide und aktiv.
- **Spiegel-Prismen (`mirrors`)**: reflektieren Laserstrahlen um **90°** (`"ne_sw"` ↔ `"nw_se"`, bis zu 8 Bounces). Optional schiebbar (`pushable: true`) oder per Kanal drehbar (`rotatableChannelId`).
- **Laser-Sensoren (`laserSensors`)**: aktivieren ihren `channelId`, sobald ein passender Laserstrahl (`colorFilter`) auf sie trifft — z. B. zum Ausfahren von Brücken oder Öffnen von Toren.

### Dynamische Plattformen, Blöcke, Farben, Portale & Vertikalität
- **Schalter-/Auto-Fähren (`movers`)**: horizontale Shuttle-Plattformen, die aufstehende Würfel mitnehmen.
- **Bewegungsgekoppelte Plattformen (`movers.linkedSlot`)**: verschieben sich proportional zur X- oder Z-Bewegung eines anderen Spielers.
- **Synchron- & Spiegel-Blöcke (`syncBlocks`)**: folgen der Bewegung eines verknüpften Spielers auf `x`, `z` oder frei in `xy` (mit `scaleX`/`scaleZ`, z. B. `-1` für vollständige Spiegelbewegung!). Als `role: "platform"` tragen sie Teampartner, als `role: "shield"` blockieren sie Laser, Würfel und halten Schalter gedrückt.
- **Schiebbare Blöcke (`pushBlocks`)**: lassen sich von Würfeln verschieben, halten Schalter gedrückt, **blockieren Laserstrahlen**, gleiten auf Eis/Förderbändern und können mit `bridgeOnFall: true` bündig in Abgründe fallen, um **dauerhafte Brücken** zu bauen!
- **Mehrfach-Gewichtsplatten (`buttons.requiredWeight`)**: verlangen gleichzeitig 2+ Würfel/Blöcke/Spiegel auf demselben Großfeld (inkl. leuchtender Status-Punkte am Rand).
- **Gespiegelte Steuerungs-Zonen (`mirrorZones`)**: kehren Joystick-Achsen (`invertX`, `invertY`) lokal um (erkennbar an Vortex-Ringen am Boden und Halo über dem Würfel).
- **Einbahn-Energietore (`oneWayGates`)**: lassen Würfel und Schiebe-Blöcke nur in Pfeilrichtung (`dir`) passieren.
- **Farb-Phasen-Felder (`phaseTiles`)**: holografische Laser-Gitterfelder (z. B. blau oder rot), über die **nur** der gleichfarbige Würfel fahren kann — alle anderen fallen sofort hindurch!
- **Teleporter (`teleporters`)**: farblich gepaarte Portal-Pads (`pairId`), flankengetriggert (`insideTeleporterId`) — sie teleportieren genau **einmal** beim Betreten und lösen erst wieder aus, nachdem man das Ziel-Pad vollständig verlassen hat (`> 0.5`).
- **Lifte & Hochdecks (`lifts`, `elevation: 1`)**: schwebende Plattformen (mit Boden-Glow-Markierung ohne Eckstangen), die einen Würfel auf `y = 0.85` hochheben, damit er obere Ebenen betreten kann.
- **Huckepack-Tragen (Piggyback)**: ein Würfel auf erhöhter Position kann auf dem Dach eines unteren Teamkollegen mitfahren und sich von diesem sicher über Gefahren oder zu einer oberen Kante tragen lassen!

### Spielerzahl-spezifische Kammer-Varianten (`resolveLevelForPlayerCount`)
- Kammern können ab **v2.1** eigene Zusätze für **2, 3 und 4 Spieler** ausliefern, damit 2P-Durchgänge straff ohne überflüssige Elemente bleiben, während 3P/4P zusätzliche Brücken, Schalter, Phasen-Spuren, Zonen-Stacheln oder Deckungswände erhalten (u. a. Kammern 9, 10, 12, 13, 16).

---

## 2. Ideen-Backlog für zukünftige Kammern (Level-Bau)

Alle oben genannten Mechaniken aus dem bisherigen Backlog sind seit **v2.2** vollständig in Engine, Physik, Renderer, Audio und Tests eingebaut. Für die nächste Level-Welle (z. B. Kammern 17–24) bieten sich u. a. folgende Kombinationen an:

| Kammer-Idee | Kombinierte Mechaniken |
| --- | --- |
| **Brücken-Maurer** | `pushBlocks` (`bridgeOnFall`) + `iceTiles` + `conveyors` |
| **Spiegelkabinett** | `mirrors` (schieb- & drehbar) + `laserSensors` + `oneWayGates` |
| **Spiegelbild** | `syncBlocks` (`axis: "xy"`, `scaleX: -1, scaleZ: -1`) als `platform` & `shield` |
| **Kettenreaktion 2** | `mines` (Kettenzündung) + `crumbleTiles` + `mirrorZones` |
| **Schwergewicht** | `buttons` (`requiredWeight: 2/3`) + `pushBlocks` + patrouillierende Laser |
