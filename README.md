# Cube Protocol

Cube Protocol ist ein serverautoritativ simuliertes 3D-Koop-Puzzle für 2–4 Spieler in Open Party Lab. Steuert knuffige Marshmallow-Würfel über schwebende Testkammern, blockt Laser für eure Teampartner, löst Schalter-, Fähren-, Spiegel- und Hebebühnen-Rätsel und erreicht gemeinsam eure Zielplatten.

## Spielumfang

- **2–4 Spieler** auf einem gemeinsamen Host-Screen (mit Handy-Controller)
- **50 handgebaute Testkammern** mit eigenen **2P-, 3P- und 4P-Varianten** (150 Varianten insgesamt)
- **Frei wählbare Startkammer** (fortlaufend bis Kammer 50) und optionales **Würfel-Schubsen**
- **Marshmallow-3D-Grafikset** aus Blender (GLB-Assets inkl. hoher Kontraste, schwebender Zielmarker und Performance-Modus-Unterstützung)
- **Vielfältige Koop-Mechaniken**: Farb-Laser & Barriere-Laser, Tracking- & Dreh-Laser, Spiegel & Sensoren, Halte-/Toggle-/AND-Schalter, einziehbare Brücken, versteckte Zonen- & Impuls-Stacheln, Bröckel-Kacheln, Förderbänder, Eis, Teleporter, Hebebühnen (4 Ebenen), Schiebe- & Phasen-Blöcke, Synchron-Blöcke, Einbahn-Tore und gespiegelte Steuerungszonen
- **5 Sprachen** (`de`, `en`, `es`, `fr`, `pt-BR`) in Katalog, Setup, Host-UI und KI-Kommentaren
- **Responsive Joystick-Steuerung** mit Ping- und Reset-Abstimmung sowie prozeduraler Web-Audio-Soundkulisse

## Architektur

Alle Spiellogik, Kollisionsprüfungen, Laser-Strahlverfolgung, Schalterkanäle und Kammerwechsel laufen autoritativ im Serverpaket. Der Host rendert die 3D-Szene über Three.js (`GLTFLoader` + Performance-Modus); die Controller senden ausschließlich Bewegungs-, Ping- und Reset-Eingaben.

Öffentliche Entry-Points:

```text
@open-party-lab/game-cube-protocol/manifest
@open-party-lab/game-cube-protocol/protocol
@open-party-lab/game-cube-protocol/server
@open-party-lab/game-cube-protocol/host
@open-party-lab/game-cube-protocol/controller
```

## Entwicklung & Tests

```bash
npm run typecheck
npm run build
npm test
```

Danach aus dem Plattform-Repository:

```bash
npm run games:sync-local
npm run typecheck
npm run build
```

## Art & Lizenz

Alle 3D-Modelle unter `public/host/cube-protocol/models/marshmallow/` wurden eigenständig in Blender für dieses Projekt erstellt. Es werden keine externen Marken, Logos oder Drittanbieter-Assets verwendet.

Lizenz: Apache-2.0
