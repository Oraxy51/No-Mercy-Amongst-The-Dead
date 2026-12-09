// ============================================================================
// js/sprites.js
// # NOTE: WHY THIS FILE EXISTS
// Instead of scattering image file paths all over the game engine, we keep a
// single "dictionary" (SPRITE_REGISTRY) here. If you rename a PNG/JPG in your
// assets/ folder or add a new hero/zombie token, you only update this file!
// ============================================================================

const SPRITE_REGISTRY = {
  // # NOTE: SURVIVOR HEROES (Warm gold/brass circular medallions)
  // Make sure the filenames match what you uploaded into your GitHub "assets/tokens/" folder.
  heroes: {
    rhea: {
      name: "Rhea",
      role: "Frontline Brawler",
      src: "assets/tokens/rhea.jpg",
      fallbackColor: "#eab308" // # NOTE: Used if the image fails to load so the game never crashes
    },
    seymour: {
      name: "Seymour",
      role: "Marksman / Veteran",
      src: "assets/tokens/seymour.jpg",
      fallbackColor: "#38bdf8"
    },
    wilfred: {
      name: "Wilfred",
      role: "Scavenger / Thief",
      src: "assets/tokens/wilfred.jpg",
      fallbackColor: "#a855f7"
    },
    john_doe: {
      name: "John Doe",
      role: "Baseline Template",
      src: "assets/tokens/john-doe.jpg",
      fallbackColor: "#94a3b8"
    }
  },

  // # NOTE: ENEMIES & INFECTED (Copper-bronze rim with red inner glow medallions)
  enemies: {
    shambler: {
      name: "Shambler",
      src: "assets/tokens/shambler.jpg",
      fallbackColor: "#ef4444"
    },
    burning_shambler: {
      name: "Burning Shambler",
      src: "assets/tokens/burning-shambler.jpg",
      fallbackColor: "#f97316"
    },
    riot_cop_shambler: {
      name: "Riot Cop Shambler",
      src: "assets/tokens/riot-cop-shambler.jpg",
      fallbackColor: "#dc2626"
    },
    bandit_raider: {
      name: "Bandit Raider",
      src: "assets/tokens/bandit-raider.jpg",
      fallbackColor: "#b91c1c"
    }
    // # NOTE: HOW TO ADD A NEW ENEMY SPRITE:
    // 1. Upload your new circular token image to assets/tokens/ (e.g., blood-caller.jpg)
    // 2. Copy one of the blocks above, paste it here, and update the name and src path.
  },

  // # NOTE: TOP-DOWN BATTLEMAPS
  // Store background map images in "assets/maps/".
  maps: {
    diner_parking_lot: {
      name: "Gas the Truck - Diner & Parking Lot",
      src: "assets/maps/diner-parking-lot.jpg",
      gridCols: 12,
      gridRows: 12
    }
  }
};

// ============================================================================
// # NOTE: HELPER FUNCTION TO FETCH ANY SPRITE SAFELY
// The game engine calls getSpriteUrl('heroes', 'rhea') to grab the right path.
// ============================================================================
function getSpriteUrl(category, id) {
  const group = SPRITE_REGISTRY[category];
  if (!group || !group[id]) {
    console.warn(`Sprite not found: ${category}.${id}`);
    return "";
  }
  return group[id].src;
}
