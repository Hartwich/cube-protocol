import type { LocalizedGameTextMap } from "@open-party-lab/game-core";

export const cubeProtocolText = {
  de: {
    displayName: "Cube Protocol",
    description: "3D-Koop-Puzzle für 2–4 Spieler: Steuert Würfel-Roboter über schwebende Testkammern, blockt Laser für eure Partner und erreicht gemeinsam die Zielplatten.",
    lobbySetup: {
      title: "Kammer-Protokoll",
      description: "Wählt die Startkammer (läuft fortlaufend weiter) und Würfel-Schubsen.",
      fields: {
        startLevel: {
          label: "Startkammer",
          description: "Bei welcher Kammer gestartet wird (danach geht es fortlaufend bis Kammer 50)."
        },
        friendlyPush: {
          label: "Würfel-Schubsen",
          description: "Ob ihr eure Teamkollegen mit dem eigenen Würfel wegschieben könnt."
        }
      }
    },
    visual: {
      eyebrow: "Koop-Puzzle"
    }
  },
  en: {
    displayName: "Cube Protocol",
    description: "3D co-op puzzle for 2–4 players: guide cube bots across floating test chambers, shield teammates from lasers, and lock onto your goal pads together.",
    lobbySetup: {
      title: "Chamber Protocol",
      description: "Choose your starting chamber (continues sequentially) and friendly pushing.",
      fields: {
        startLevel: {
          label: "Starting Chamber",
          description: "Which chamber to begin at (plays continuously through Chamber 50)."
        },
        friendlyPush: {
          label: "Cube Pushing",
          description: "Whether moving cubes can nudge teammates across the floor."
        }
      }
    },
    visual: {
      eyebrow: "Co-Op Puzzle"
    }
  },
  es: {
    displayName: "Cube Protocol",
    description: "Puzle cooperativo 3D para 2–4 jugadores: guía robots cubo por cámaras flotantes, bloquea láseres para tus compañeros y llegad juntos a la meta.",
    lobbySetup: {
      title: "Protocolo de cámaras",
      description: "Elige la cámara inicial (continúa en secuencia) y el empuje entre cubos.",
      fields: {
        startLevel: {
          label: "Cámara inicial",
          description: "Desde qué cámara empezar (sigue de forma continua hasta la cámara 50)."
        },
        friendlyPush: {
          label: "Empuje entre cubos",
          description: "Permite empujar a los compañeros con tu propio cubo."
        }
      }
    },
    visual: {
      eyebrow: "Puzle Coop"
    }
  },
  fr: {
    displayName: "Cube Protocol",
    description: "Puzzle coopératif 3D pour 2–4 joueurs : guidez des robots-cubes dans des salles suspendues, bloquez les lasers pour vos alliés et atteignez vos dalles ensemble.",
    lobbySetup: {
      title: "Protocole de salle",
      description: "Choisissez la salle de départ (suite continue) et la poussée entre cubes.",
      fields: {
        startLevel: {
          label: "Salle de départ",
          description: "Salle par laquelle commencer (enchaîne jusqu'à la salle 50)."
        },
        friendlyPush: {
          label: "Poussée entre cubes",
          description: "Autorise les cubes en mouvement à pousser leurs coéquipiers."
        }
      }
    },
    visual: {
      eyebrow: "Puzzle Coop"
    }
  },
  "pt-BR": {
    displayName: "Cube Protocol",
    description: "Quebra-cabeça cooperativo 3D para 2–4 jogadores: guie robôs-cubo por câmaras flutuantes, bloqueie lasers para os aliados e ocupem os objetivos juntos.",
    lobbySetup: {
      title: "Protocolo das Câmaras",
      description: "Escolha a câmara inicial (segue continuamente) e o empurrão entre cubos.",
      fields: {
        startLevel: {
          label: "Câmara inicial",
          description: "Em qual câmara começar (continua em sequência até a câmara 50)."
        },
        friendlyPush: {
          label: "Empurrar cubos",
          description: "Permite empurrar os colegas com o próprio cubo."
        }
      }
    },
    visual: {
      eyebrow: "Puzzle Coop"
    }
  }
} satisfies LocalizedGameTextMap;
