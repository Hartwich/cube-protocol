import type { SupportedLanguage } from "@open-party-lab/game-core";
import type { CubeColorId } from "../protocol.js";

export interface CubeProtocolCopy {
  colorNames: Record<CubeColorId, string>;
  levelNames: Record<string, string>;
  intro: string;
  campaignComplete: string;
  pingBtn: string;
  resetBtn: string;
  resetVotedBtn: string;
  chamberLabel: string;
  deathsLabel: string;
  goalLocked: string;
  moveHint: string;
  waitRespawn: string;
  nextChamber: string;
  teamGrade: string;
  timeLabel: string;
  chambersCleared: string;
  waitingReady: string;
  nextRound: string;
  readyProgress: (ready: number, total: number) => string;
  resetVoteStatus: (votes: number, needed: number) => string;
  controlsMirroredBanner: string;
  themeMarshmallow: string;
  aiStart: string[];
  aiDeathFall: string[];
  aiDeathLaser: string[];
  aiDeathSpike: string[];
  aiDeathMine: string[];
  aiClear: string[];
  aiReset: string;
  aiComplete: string;
  scoreReason: string;
}

export const cubeProtocolCopy: Record<SupportedLanguage, CubeProtocolCopy> = {
  de: {
    colorNames: { red: "Rot", blue: "Blau", yellow: "Gelb", green: "Grün" },
    levelNames: {
      "first-steps": "Erste Schritte",
      "trust-bridge": "Vertrauensbrücke",
      "laser-shield": "Laserschild",
      "spike-dance": "Stachel-Takt",
      "ferry-link": "Plattform-Fähre",
      "crossfire-vault": "Kreuzfeuer",
      "relay-circuit": "Kettenreaktion",
      "omega-protocol": "Omega-Protokoll",
      "phase-walk": "Farb-Gitter",
      "hidden-teeth": "Verborgene Klingen",
      "puppet-bridge": "Marionetten-Brücke",
      "portal-leap": "Portal-Sprung",
      "sentinel-eye": "Wächter-Auge",
      "clockwork-beam": "Uhrwerk-Strahl",
      "sky-lift": "Himmel-Lift",
      "singularity-core": "Singularitäts-Kern",
      "crumble-run": "Bröckel-Steg",
      "conveyor-shift": "Förder-Weiche",
      "frost-glide": "Eis-Gleiter",
      "crate-bridge": "Kisten-Brücke",
      "weight-lock": "Doppel-Gewicht",
      "shadow-block": "Spiegel-Block",
      "prism-beam": "Prismen-Strahl",
      "mirror-mind": "Spiegel-Kopf",
      "one-way-vault": "Einbahn-Schleuse",
      "patrol-corridor": "Patrouillen-Gang",
      "trap-relay": "Fallen-Staffel",
      "ice-foundry": "Eis-Schmiede",
      "prism-fortress": "Prismen-Festung",
      "chrono-gauntlet": "Chrono-Parcours",
      "quantum-nexus": "Quanten-Nexus",
      "phase-block-lab": "Phasen-Block",
      "spike-tightrope": "Stachel-Grat",
      "mirror-tower": "Spiegel-Turm",
      "phase-prism-citadel": "Prismen-Zitadelle",
      "grand-protocol": "Großes Protokoll",
      "clockwork-labyrinth": "Uhrwerk-Labyrinth",
      "prism-cathedral": "Prismen-Kathedrale",
      "quantum-foundry": "Quanten-Gießerei",
      "obsidian-spire": "Obsidian-Turm",
      "chrono-nexus": "Chrono-Nexus",
      "omega-singularity": "Omega-Singularität",
      "blind-switchboard": "Blindflug-Schaltpult",
      "the-decoy-crate": "Falsche Fährte",
      "trust-exercise": "Vertrauensübung",
      "mirror-paradox": "Spiegel-Paradoxon",
      "step-by-step": "Domino-Falle",
      "the-echo-room": "Echokammer",
      "blind-orbit": "Blinder Umlauf",
      "twin-puppets": "Doppel-Marionetten"
    },
    intro: "Synchronisiere deinen Würfel mit dem Team!",
    campaignComplete: "Alle Testkammern erfolgreich abgeschlossen!",
    pingBtn: "Ping",
    resetBtn: "Reset",
    resetVotedBtn: "Reset ✓",
    chamberLabel: "Kammer",
    deathsLabel: "Unfälle",
    goalLocked: "AUF ZIEL",
    moveHint: "Halte deinen Würfel im Gleichgewicht mit dem Team.",
    waitRespawn: "Wiederaufbau läuft …",
    nextChamber: "Kammer gelöst! Weiter geht's …",
    teamGrade: "Team-Wertung",
    timeLabel: "Zeit",
    chambersCleared: "Kammern",
    waitingReady: "Bereit für die nächste Runde",
    nextRound: "Nächste Runde",
    readyProgress: (r, t) => `${r}/${t} Spieler bereit`,
    resetVoteStatus: (v, n) => `Neustart-Stimme ${v}/${n}`,
    controlsMirroredBanner: "⇄ STEUERUNG GESPIEGELT — Links ↔ Rechts · Hoch ↔ Runter",
    themeMarshmallow: "Marshmallow",
    aiStart: [
      "Testbeginn. Bitte vermeiden Sie unnötigen Kontakt mit dem Nichts.",
      "Willkommen im Labor. Die Haftung für zerlegte Würfel liegt bei Ihnen.",
      "Alle Sensoren online. Reden Sie miteinander — Schweigen führt zu Explosionen.",
      "Denken Sie daran: Ein roter Laser tut nur blauen Würfeln weh. Wahrscheinlich."
    ],
    aiDeathFall: [
      "Die Schwerkraft hat Ihren Arbeitsvertrag soeben bestätigt.",
      "Wichtiger Hinweis: Der Abgrund ist kein Zielbereich.",
      "Beeindruckende Flugbahn. Leider gab es dafür keine Stilpunkte.",
      "Notiz an mich: Die Kanten sind offenbar noch immer sehr kantig."
    ],
    aiDeathLaser: [
      "Falscher Farbkanal! Ihr Würfel wurde professionell verdampft.",
      "Tipp: Der Partner in der passenden Farbe eignet sich hervorragend als Schild.",
      "Autsch. Dieser Strahl war nicht zur Beleuchtung gedacht.",
      "Kalibrierung erfolgreich: Der Laser funktioniert einwandfrei."
    ],
    aiDeathSpike: [
      "Spitze Gegenstände sollten mit Abstand genossen werden.",
      "Das Sicherheitskonzept sagt: erst schauen, dann fahren.",
      "Ein weiterer Würfel für die Statistik. Immerhin war es schnell vorbei."
    ],
    aiDeathMine: [
      "Klick … Bumm! Das Labor verzeichnet eine spontane Umstrukturierung.",
      "Diese Mine hatte eine äußerst überzeugende Reichweite.",
      "Hinweis: Wenn etwas rot blinkt und piept, ist das kein Einladungssignal."
    ],
    aiClear: [
      "Erstaunlich! Niemand musste diesmal aus dem Keller gekratzt werden.",
      "Protokoll erfüllt. Weiter zur nächsthöheren Gefahrenstufe.",
      "Ausgezeichnete Teamarbeit. Meine Wette auf euer Scheitern wackelt.",
      "Kammer verifiziert. Ihr werdet tatsächlich langsam kompetent."
    ],
    aiReset: "Kammer auf Werkseinstellungen zurückgesetzt.",
    aiComplete: "Omega-Protokoll abgeschlossen! Das Labor verneigt sich widerwillig.",
    scoreReason: "Cube Protocol Koop-Abschluss"
  },
  en: {
    colorNames: { red: "Red", blue: "Blue", yellow: "Yellow", green: "Green" },
    levelNames: {
      "first-steps": "First Steps",
      "trust-bridge": "Trust Bridge",
      "laser-shield": "Laser Shield",
      "spike-dance": "Spike Cadence",
      "ferry-link": "Platform Ferry",
      "crossfire-vault": "Crossfire Vault",
      "relay-circuit": "Relay Circuit",
      "omega-protocol": "Omega Protocol",
      "phase-walk": "Phase Grid",
      "hidden-teeth": "Hidden Teeth",
      "puppet-bridge": "Puppet Bridge",
      "portal-leap": "Portal Leap",
      "sentinel-eye": "Sentinel Eye",
      "clockwork-beam": "Clockwork Beam",
      "sky-lift": "Sky Lift",
      "singularity-core": "Singularity Core",
      "crumble-run": "Crumble Run",
      "conveyor-shift": "Conveyor Shift",
      "frost-glide": "Frost Glide",
      "crate-bridge": "Crate Bridge",
      "weight-lock": "Weight Lock",
      "shadow-block": "Shadow Block",
      "prism-beam": "Prism Beam",
      "mirror-mind": "Mirror Mind",
      "one-way-vault": "One-Way Vault",
      "patrol-corridor": "Patrol Corridor",
      "trap-relay": "Trap Relay",
      "ice-foundry": "Ice Foundry",
      "prism-fortress": "Prism Fortress",
      "chrono-gauntlet": "Chrono Gauntlet",
      "quantum-nexus": "Quantum Nexus",
      "phase-block-lab": "Phase Block Lab",
      "spike-tightrope": "Spike Tightrope",
      "mirror-tower": "Vertical Spire",
      "phase-prism-citadel": "Prism Citadel",
      "grand-protocol": "Grand Protocol",
      "clockwork-labyrinth": "Clockwork Labyrinth",
      "prism-cathedral": "Prism Cathedral",
      "quantum-foundry": "Quantum Foundry",
      "obsidian-spire": "Obsidian Spire",
      "chrono-nexus": "Chrono Nexus",
      "omega-singularity": "Omega Singularity",
      "blind-switchboard": "Blind Switchboard",
      "the-decoy-crate": "The Decoy Crate",
      "trust-exercise": "Trust Exercise",
      "mirror-paradox": "Mirror Paradox",
      "step-by-step": "Step by Step",
      "the-echo-room": "The Echo Room",
      "blind-orbit": "Blind Orbit",
      "twin-puppets": "Twin Puppets"
    },
    intro: "Sync your cube with the squad!",
    campaignComplete: "All test chambers completed!",
    pingBtn: "Ping",
    resetBtn: "Reset",
    resetVotedBtn: "Reset ✓",
    chamberLabel: "Chamber",
    deathsLabel: "Accidents",
    goalLocked: "LOCKED",
    moveHint: "Communicate before crossing hazards.",
    waitRespawn: "Reassembling cubes…",
    nextChamber: "Chamber cleared! Advancing…",
    teamGrade: "Team Grade",
    timeLabel: "Time",
    chambersCleared: "Chambers",
    waitingReady: "Ready for next run",
    nextRound: "Next Round",
    readyProgress: (r, t) => `${r}/${t} players ready`,
    resetVoteStatus: (v, n) => `Reset vote ${v}/${n}`,
    controlsMirroredBanner: "⇄ CONTROLS INVERTED — Left ↔ Right · Up ↔ Down",
    themeMarshmallow: "Marshmallow",
    aiStart: [
      "Test initiated. Please minimize contact with the endless void.",
      "Welcome to the lab. We accept zero liability for shattered cubes.",
      "Sensors online. Talk to each other — silence causes explosions.",
      "Reminder: matching-color lasers are great hugs. Opposite ones are not."
    ],
    aiDeathFall: [
      "Gravity just verified your contract.",
      "Friendly tip: the abyss is not a shortcut.",
      "Lovely trajectory. Zero style points awarded.",
      "Note to self: edges remain aggressively edged."
    ],
    aiDeathLaser: [
      "Wrong color channel! Cube vaporized as scheduled.",
      "Tip: ask your matching-color teammate to body-block the beam.",
      "Ouch. That beam is strictly not decorative.",
      "Calibration complete: lasers remain impressively lethal."
    ],
    aiDeathSpike: [
      "Sharp objects are best admired from neighboring tiles.",
      "Safety bulletin: look before you roll.",
      "Another cube for the spreadsheet. At least it was quick."
    ],
    aiDeathMine: [
      "Click… boom! Spontaneous cube redistribution complete.",
      "Reminder: blinking red hardware is not a collectible.",
      "That blast radius was tested thoroughly. Thank you for volunteering."
    ],
    aiClear: [
      "Remarkable! Everyone stayed mostly cubic.",
      "Protocol satisfied. Escalating hazard budget.",
      "Great teamwork. My bet against you is sweating.",
      "Chamber verified. You are getting suspiciously competent."
    ],
    aiReset: "Chamber restored to factory defaults.",
    aiComplete: "Omega Protocol complete! The lab reluctantly applauds.",
    scoreReason: "Cube Protocol co-op completion"
  },
  es: {
    colorNames: { red: "Rojo", blue: "Azul", yellow: "Amarillo", green: "Verde" },
    levelNames: {
      "first-steps": "Primeros pasos",
      "trust-bridge": "Puente de confianza",
      "laser-shield": "Escudo láser",
      "spike-dance": "Ritmo de pinchos",
      "ferry-link": "Transbordador",
      "crossfire-vault": "Fuego cruzado",
      "relay-circuit": "Circuito de relevos",
      "omega-protocol": "Protocolo Omega",
      "phase-walk": "Rejilla de color",
      "hidden-teeth": "Dientes ocultos",
      "puppet-bridge": "Puente marioneta",
      "portal-leap": "Salto de portal",
      "sentinel-eye": "Ojo centinela",
      "clockwork-beam": "Haz relojero",
      "sky-lift": "Ascensor celeste",
      "singularity-core": "Núcleo singular",
      "crumble-run": "Pasarela frágil",
      "conveyor-shift": "Cambio de cinta",
      "frost-glide": "Deslizamiento helado",
      "crate-bridge": "Puente de cajas",
      "weight-lock": "Doble peso",
      "shadow-block": "Bloque sombra",
      "prism-beam": "Haz prismático",
      "mirror-mind": "Mente espejo",
      "one-way-vault": "Esclusa única",
      "patrol-corridor": "Pasillo patrulla",
      "trap-relay": "Relevo de Trampas",
      "ice-foundry": "Fundición helada",
      "prism-fortress": "Fortaleza prisma",
      "chrono-gauntlet": "Crono-circuito",
      "quantum-nexus": "Nexo cuántico",
      "phase-block-lab": "Bloque de fase",
      "spike-tightrope": "Cuerda de pinchos",
      "mirror-tower": "Torre vertical",
      "phase-prism-citadel": "Ciudadela prisma",
      "grand-protocol": "Gran protocolo",
      "clockwork-labyrinth": "Laberinto relojero",
      "prism-cathedral": "Catedral prisma",
      "quantum-foundry": "Fundición cuántica",
      "obsidian-spire": "Torre obsidiana",
      "chrono-nexus": "Nexo crono",
      "omega-singularity": "Singularidad Omega",
      "blind-switchboard": "Tablero a ciegas",
      "the-decoy-crate": "Caja señuelo",
      "trust-exercise": "Prueba de confianza",
      "mirror-paradox": "Paradoja del espejo",
      "step-by-step": "Paso a paso",
      "the-echo-room": "Cámara de eco",
      "blind-orbit": "Órbita ciega",
      "twin-puppets": "Marionetas gemelas"
    },
    intro: "¡Sincroniza tu cubo con el equipo!",
    campaignComplete: "¡Todas las cámaras completadas!",
    pingBtn: "Ping",
    resetBtn: "Reiniciar",
    resetVotedBtn: "Reiniciar ✓",
    chamberLabel: "Cámara",
    deathsLabel: "Accidentes",
    goalLocked: "EN META",
    moveHint: "Coordina cada movimiento con tus compañeros.",
    waitRespawn: "Reconstruyendo cubos…",
    nextChamber: "¡Cámara superada! Avanzando…",
    teamGrade: "Nota del equipo",
    timeLabel: "Tiempo",
    chambersCleared: "Cámaras",
    waitingReady: "Listos para otra ronda",
    nextRound: "Siguiente ronda",
    readyProgress: (r, t) => `${r}/${t} jugadores listos`,
    resetVoteStatus: (v, n) => `Voto de reinicio ${v}/${n}`,
    controlsMirroredBanner: "⇄ CONTROLES INVERTIDOS — Izq ↔ Der · Arriba ↔ Abajo",
    themeMarshmallow: "Malvavisco",
    aiStart: [
      "Prueba iniciada. Eviten abrazar el vacío.",
      "Bienvenidos al laboratorio. No cubrimos cubos vaporizados.",
      "Sensores listos. Hablen entre ustedes o exploten con estilo."
    ],
    aiDeathFall: [
      "La gravedad sigue funcionando perfectamente.",
      "Nota: el abismo no cuenta como meta."
    ],
    aiDeathLaser: [
      "¡Color equivocado! Vaporización completada.",
      "Consejo: el cubo del mismo color puede bloquear el láser."
    ],
    aiDeathSpike: [
      "Los pinchos están más afilados de lo que parecen.",
      "Primero mirar, luego acelerar."
    ],
    aiDeathMine: [
      "¡Clic… bum! Redistribución cúbica completada.",
      "Nota: si parpadea en rojo, no es un premio."
    ],
    aiClear: [
      "¡Excelente! Nadie terminó hecho confeti esta vez.",
      "Cámara verificada. Pasando al siguiente peligro."
    ],
    aiReset: "Cámara restablecida.",
    aiComplete: "¡Protocolo Omega superado! Aplausos mecánicos.",
    scoreReason: "Cube Protocol cooperativo"
  },
  fr: {
    colorNames: { red: "Rouge", blue: "Bleu", yellow: "Jaune", green: "Vert" },
    levelNames: {
      "first-steps": "Premiers pas",
      "trust-bridge": "Pont de confiance",
      "laser-shield": "Bouclier laser",
      "spike-dance": "Cadence des pics",
      "ferry-link": "Navette plateforme",
      "crossfire-vault": "Tirs croisés",
      "relay-circuit": "Relais en chaîne",
      "omega-protocol": "Protocole Oméga",
      "phase-walk": "Grille chromatique",
      "hidden-teeth": "Lames cachées",
      "puppet-bridge": "Pont marionnette",
      "portal-leap": "Saut de portail",
      "sentinel-eye": "Œil sentinelle",
      "clockwork-beam": "Rayon d'horloge",
      "sky-lift": "Ascenseur céleste",
      "singularity-core": "Cœur singulier",
      "crumble-run": "Pont friable",
      "conveyor-shift": "Tapis inverseur",
      "frost-glide": "Glissade polaire",
      "crate-bridge": "Pont de caisses",
      "weight-lock": "Double poids",
      "shadow-block": "Bloc miroir",
      "prism-beam": "Rayon prisme",
      "mirror-mind": "Esprit inversé",
      "one-way-vault": "Sas à sens unique",
      "patrol-corridor": "Couloir patrouille",
      "trap-relay": "Relais de Pièges",
      "ice-foundry": "Fonderie glacée",
      "prism-fortress": "Forteresse prisme",
      "chrono-gauntlet": "Chrono-parcours",
      "quantum-nexus": "Nexus quantique",
      "phase-block-lab": "Bloc de phase",
      "spike-tightrope": "Fil de pics",
      "mirror-tower": "Tour verticale",
      "phase-prism-citadel": "Citadelle prisme",
      "grand-protocol": "Grand protocole",
      "clockwork-labyrinth": "Labyrinthe d'horloge",
      "prism-cathedral": "Cathédrale prisme",
      "quantum-foundry": "Fonderie quantique",
      "obsidian-spire": "Flèche d'obsidienne",
      "chrono-nexus": "Nexus chrono",
      "omega-singularity": "Singularité Oméga",
      "blind-switchboard": "Tableau à l'aveugle",
      "the-decoy-crate": "Caisse leurre",
      "trust-exercise": "Exercice de confiance",
      "mirror-paradox": "Paradoxe du miroir",
      "step-by-step": "Pas à pas",
      "the-echo-room": "Chambre d'écho",
      "blind-orbit": "Orbite aveugle",
      "twin-puppets": "Marionnettes jumelles"
    },
    intro: "Synchronisez votre cube avec l'équipe !",
    campaignComplete: "Toutes les salles sont terminées !",
    pingBtn: "Ping",
    resetBtn: "Reset",
    resetVotedBtn: "Reset ✓",
    chamberLabel: "Salle",
    deathsLabel: "Accidents",
    goalLocked: "SUR CIBLE",
    moveHint: "Communiquez avant de traverser les pièges.",
    waitRespawn: "Reconstruction des cubes…",
    nextChamber: "Salle validée ! Suite en cours…",
    teamGrade: "Note d'équipe",
    timeLabel: "Temps",
    chambersCleared: "Salles",
    waitingReady: "Prêt pour la manche suivante",
    nextRound: "Manche suivante",
    readyProgress: (r, t) => `${r}/${t} joueurs prêts`,
    resetVoteStatus: (v, n) => `Vote de reset ${v}/${n}`,
    controlsMirroredBanner: "⇄ COMMANDES INVERSÉES — Gauche ↔ Droite · Haut ↔ Bas",
    themeMarshmallow: "Guimauve",
    aiStart: [
      "Test lancé. Merci d'éviter le vide infini.",
      "Bienvenue au labo. Parlez-vous ou explosez ensemble."
    ],
    aiDeathFall: [
      "La gravité confirme son efficacité.",
      "Rappel : le gouffre n'est pas une dalle d'arrivée."
    ],
    aiDeathLaser: [
      "Mauvaise couleur ! Cube vaporisé.",
      "Astuce : un cube de même couleur bloque le laser."
    ],
    aiDeathSpike: [
      "Les pics méritent un certain respect.",
      "Vérifiez avant de rouler."
    ],
    aiDeathMine: [
      "Clic… boum ! Dispersion cubique réussie.",
      "Rappel : un bip rouge n'est jamais un bonus."
    ],
    aiClear: [
      "Remarquable ! Salle validée avec brio.",
      "Passons au niveau de danger supérieur."
    ],
    aiReset: "Salle réinitialisée.",
    aiComplete: "Protocole Oméga terminé ! Bravo l'équipe.",
    scoreReason: "Cube Protocol coopératif"
  },
  "pt-BR": {
    colorNames: { red: "Vermelho", blue: "Azul", yellow: "Amarelo", green: "Verde" },
    levelNames: {
      "first-steps": "Primeiros passos",
      "trust-bridge": "Ponte da confiança",
      "laser-shield": "Escudo laser",
      "spike-dance": "Ritmo de espinhos",
      "ferry-link": "Plataforma balsa",
      "crossfire-vault": "Fogo cruzado",
      "relay-circuit": "Circuito de revezamento",
      "omega-protocol": "Protocolo Ômega",
      "phase-walk": "Grade de cor",
      "hidden-teeth": "Lâminas ocultas",
      "puppet-bridge": "Ponte marionete",
      "portal-leap": "Salto de portal",
      "sentinel-eye": "Olho sentinela",
      "clockwork-beam": "Raio mecânico",
      "sky-lift": "Elevador celeste",
      "singularity-core": "Núcleo singular",
      "crumble-run": "Passarela frágil",
      "conveyor-shift": "Esteira reversa",
      "frost-glide": "Deslize gélido",
      "crate-bridge": "Ponte de caixas",
      "weight-lock": "Peso duplo",
      "shadow-block": "Bloco espelho",
      "prism-beam": "Feixe prisma",
      "mirror-mind": "Mente invertida",
      "one-way-vault": "Eclusa única",
      "patrol-corridor": "Corredor patrulha",
      "trap-relay": "Revezamento de Armadilhas",
      "ice-foundry": "Fundição gelada",
      "prism-fortress": "Fortaleza prisma",
      "chrono-gauntlet": "Crono-circuito",
      "quantum-nexus": "Nexo quântico",
      "phase-block-lab": "Bloco de fase",
      "spike-tightrope": "Trilha de espinhos",
      "mirror-tower": "Torre vertical",
      "phase-prism-citadel": "Cidadela prisma",
      "grand-protocol": "Grande protocolo",
      "clockwork-labyrinth": "Labirinto mecânico",
      "prism-cathedral": "Catedral prisma",
      "quantum-foundry": "Fundição quântica",
      "obsidian-spire": "Torre obsidiana",
      "chrono-nexus": "Nexo crono",
      "omega-singularity": "Singularidade Ômega",
      "blind-switchboard": "Painel às Cegas",
      "the-decoy-crate": "Caixa Isca",
      "trust-exercise": "Prova de Confiança",
      "mirror-paradox": "Paradoxo do Espelho",
      "step-by-step": "Passo a Passo",
      "the-echo-room": "Câmara de Eco",
      "blind-orbit": "Órbita Cega",
      "twin-puppets": "Marionetes Gêmeas"
    },
    intro: "Sincronize seu cubo com a equipe!",
    campaignComplete: "Todas as câmaras concluídas!",
    pingBtn: "Ping",
    resetBtn: "Reset",
    resetVotedBtn: "Reset ✓",
    chamberLabel: "Câmara",
    deathsLabel: "Acidentes",
    goalLocked: "NO ALVO",
    moveHint: "Converse antes de atravessar os perigos.",
    waitRespawn: "Remontando cubos…",
    nextChamber: "Câmara concluída! Avançando…",
    teamGrade: "Nota da equipe",
    timeLabel: "Tempo",
    chambersCleared: "Câmaras",
    waitingReady: "Prontos para próxima rodada",
    nextRound: "Próxima rodada",
    readyProgress: (r, t) => `${r}/${t} jogadores prontos`,
    resetVoteStatus: (v, n) => `Voto de reset ${v}/${n}`,
    controlsMirroredBanner: "⇄ CONTROLES INVERTIDOS — Esq ↔ Dir · Cima ↔ Baixo",
    themeMarshmallow: "Marshmallow",
    aiStart: [
      "Teste iniciado. Evitem cair no vazio.",
      "Bem-vindos ao laboratório. Conversem para não explodir."
    ],
    aiDeathFall: [
      "A gravidade segue invicta.",
      "O abismo não é um atalho para a chegada."
    ],
    aiDeathLaser: [
      "Cor errada! Cubo vaporizado.",
      "Dica: o cubo da mesma cor bloqueia o laser."
    ],
    aiDeathSpike: [
      "Espinhos pedem distância segura.",
      "Olhe antes de avançar."
    ],
    aiDeathMine: [
      "Clique… bum! Reorganização cúbica concluída.",
      "Dica: se piscar vermelho, mantenha distância."
    ],
    aiClear: [
      "Excelente! Câmara concluída em equipe.",
      "Próxima câmara carregada."
    ],
    aiReset: "Câmara reiniciada.",
    aiComplete: "Protocolo Ômega concluído! Parabéns à equipe.",
    scoreReason: "Cube Protocol cooperativo"
  }
};

export function pickQuip(list: string[], seed: number): string {
  if (!list.length) return "";
  return list[Math.abs(seed) % list.length];
}
