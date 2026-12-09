// ============================================================================
// js/scenarios.js
// # NOTE: WHY THIS FILE EXISTS
// Holds all map layouts, multi-tile objects (like 2x2 Trucks and 2x1 Police
// Cruisers), searchable rooms, starting heroes, zombies, civilians, and cards.
// Adding a brand-new mission later is as simple as adding a new scenario block!
// ============================================================================

const SCENARIOS = {
  // ==========================================================================
  // SCENARIO 1: GAS THE TRUCK (12x12 Diner & Parking Lot)
  // ==========================================================================
  diner: {
    id: "diner",
    name: "Scenario 1: Gas the Truck",
    subtitle: "Find Gasoline & The Keys, fuel the Pickup Truck, and extract all surviving heroes.",
    musicTrack: "diner", // # NOTE: Matches track name in js/audio.js
    cols: 12,
    rows: 12,
    useQuadrantHeat: false,
    startingAwareness: 2,
    spawnPoolReserve: 14,
    activeZombieCap: 9,

    // # NOTE: MULTI-TILE OBJECTS (Playtest note: cars & trucks occupy more than 1x1 space!)
    // Each object lists its footprint {x, y, w, h}, cover value, HP, and description for Tile Inspector.
    multiTileObjects: [
      {
        id: "pickup_truck",
        name: "2×2 Extraction Pickup Truck",
        type: "truck",
        x: 1, y: 9, w: 2, h: 2,
        blocksMove: true,
        cover: 2,
        hp: 99,
        desc: "Your getaway vehicle. Needs Gasoline + The Keys. All surviving heroes must reach adjacent tiles to extract (or choose to abandon a straggler)."
      },
      {
        id: "police_cruiser",
        name: "2×1 Abandoned Police Cruiser",
        type: "cruiser",
        x: 5, y: 5, w: 2, h: 1,
        blocksMove: true,
        cover: 1, // # NOTE: Half Cover (-1 ranged hit; Full Cover if Crouched!)
        hp: 12,
        searchable: true,
        roomName: "Police Cruiser Trunk",
        desc: "2×1 Patrol Car providing Half Cover (Full Cover while Crouched). Adjacent heroes can Search the trunk for ammo or tactical gear."
      },
      {
        id: "gas_pump",
        name: "1×1 Forecourt Gas Pump",
        type: "hazard",
        x: 3, y: 6, w: 1, h: 1,
        blocksMove: true,
        cover: 1,
        hp: 5,
        explosive: true,
        desc: "Volatile 5-HP fuel pump! If destroyed by gunfire or fire, explodes in a 3×3 radius for 3d6+2 damage and ignites Fire Tokens."
      }
    ],

    // # NOTE: SEARCHABLE ROOMS & NODES (Repeatable search unless Engaged in melee)
    searchNodes: [
      { x: 2, y: 2, roomId: "garage", name: "Corner Garage Workbench", bias: "fuel", cleared: false },
      { x: 9, y: 2, roomId: "diner",  name: "Roadside Diner Counter",  bias: "keys", cleared: false }
    ],

    // # NOTE: ZOMBIE EDGE SPAWN POINTS
    spawnPoints: [
      { x: 11, y: 4 },
      { x: 11, y: 9 }
    ],

    // # NOTE: STARTING HEROES (Seymour & Rhea)
    heroes: [
      {
        id: "rhea",
        spriteKey: "rhea",
        name: "Rhea",
        role: "Frontline Brawler",
        x: 3, y: 8,
        maxStamina: 18, stamina: 18,
        wounds: 0,
        spirit: 11, stress: 2, permStress: 0,
        luck: 2,
        moveSpeed: 6,
        meleeDice: 3, rangedDice: 2, searchDice: 2,
        stance: "standing", // 'standing' | 'crouched' | 'prone'
        onFire: false,
        hidden: false,
        grappledBy: null,
        weapon: { name: "Combat Knife", type: "melee", dice: 1, range: 1, noise: 0, oneHanded: true, ammo: null },
        armor: 1, // Leather Jacket
        inventory: [],
        xp: 0
      },
      {
        id: "seymour",
        spriteKey: "seymour",
        name: "Seymour",
        role: "Veteran Marksman",
        x: 4, y: 9,
        maxStamina: 15, stamina: 15,
        wounds: 0,
        spirit: 11, stress: 1, permStress: 0,
        luck: 2,
        moveSpeed: 6,
        meleeDice: 2, rangedDice: 3, searchDice: 2,
        stance: "standing",
        onFire: false,
        hidden: false,
        grappledBy: null,
        weapon: { name: "9mm Pistol", type: "ranged", dice: 2, range: 5, noise: 1, oneHanded: true, ammo: 1, jammed: false },
        armor: 0,
        inventory: [],
        xp: 0
      }
    ],

    // # NOTE: STARTING ZOMBIES (Includes Idle, Hunting, Riot Cop, Burning, and Blood Caller!)
    zombies: [
      {
        id: "z1", spriteKey: "shambler", name: "Shambler",
        x: 4, y: 6, hp: 3, bodyHp: 6, armor: 0,
        behavior: "Hunting", targetHeroId: "rhea", // # NOTE: Specific target tracking!
        onFire: false, isBloodCaller: false
      },
      {
        id: "z2", spriteKey: "riot_cop_shambler", name: "Riot Cop Shambler",
        x: 8, y: 3, hp: 4, bodyHp: 7, armor: 1,
        behavior: "Idle", targetHeroId: null,
        onFire: false, isBloodCaller: false
      },
      {
        id: "z3", spriteKey: "burning_shambler", name: "Blood Caller (Charred)",
        x: 10, y: 7, hp: 3, bodyHp: 6, armor: 0,
        behavior: "Idle", targetHeroId: null,
        onFire: true, isBloodCaller: true // # NOTE: Howls when blood is spilled, raising Awareness & escalating AI!
      }
    ],

    // # NOTE: EXTRA NPCS / CIVILIANS (Playtest note: Follow Me!, Stay, Run for It, Save Yourself)
    civilians: [
      {
        id: "civ_waitress",
        spriteKey: "john_doe",
        name: "Diner Cook (Extra)",
        x: 10, y: 1,
        wounds: 0,
        order: "stay", // 'stay' | 'follow' | 'run' | 'save_yourself'
        followingHeroId: null
      }
    ],

    // # NOTE: SCENARIO SEARCH DECK
    searchDeck: [
      { id: "gas_1", name: "Gasoline Can", type: "objective", desc: "Required to fuel the Pickup Truck." },
      { id: "keys_1", name: "The Keys", type: "objective", desc: "Required to start the Pickup Truck." },
      { id: "molotov_1", name: "Molotov Cocktail", type: "ordnance", desc: "Throw 1-6 tiles: 3×3 Fire burst + ON FIRE!" },
      { id: "smoke_1", name: "Smoke Grenade", type: "ordnance", desc: "Creates concealment cloud (+2 Awareness)." },
      { id: "medkit_1", name: "First Aid Kit", type: "supply", desc: "Heals 1 Wound and relieves 2 Stress." },
      { id: "ammo_1", name: "9mm Ammo Box", type: "supply", desc: "Reloads firearm and adds +1 reserve clip." }
    ],

    // # NOTE: CUSTOM MAP BUILDER FUNCTION FOR 12x12 DINER & PARKING LOT
    buildTerrain(cols, rows) {
      const grid = [];
      for (let y = 0; y < rows; y++) {
        const row = [];
        for (let x = 0; x < cols; x++) {
          let terrain = "street";
          let label = "Asphalt Parking Lot";
          let desc = "Open street/parking lot. No cover. Fast movement.";

          // Corner Garage (Top-Left: x 0..4, y 0..4)
          if (x <= 4 && y <= 4) {
            if (x === 0 || y === 0 || x === 4 || y === 4) {
              terrain = "wall";
              label = "Garage Wall";
              desc = "Solid cinderblock wall. Blocks movement and Line of Sight.";
            } else {
              terrain = "floor-garage";
              label = "Corner Garage Floor";
              desc = "Interior garage bay. Good spot to hide behind toolboxes or search for fuel.";
            }
          }

          // Roadside Diner (Top-Right: x 7..11, y 0..4)
          if (x >= 7 && y <= 4) {
            if (x === 7 || x === 11 || y === 0 || y === 4) {
              terrain = "wall";
              label = "Diner Wall";
              desc = "Brick diner wall. Blocks movement and Line of Sight.";
            } else {
              terrain = "floor-diner";
              label = "Roadside Diner Floor";
              desc = "Checkered diner interior. Search behind the counter for keys or supplies.";
            }
          }

          // Doors & Breakable Windows
          if ((x === 3 && y === 4) || (x === 8 && y === 4)) {
            terrain = "door-closed";
            label = "Closed Door";
            desc = "Can be opened quietly (0 STA) or kicked open during a Dash (+1 Awareness).";
          }
          if ((x === 4 && y === 2) || (x === 7 && y === 2)) {
            terrain = "window";
            label = "Glass Window";
            desc = "Allows Line of Sight. Heroes can vault through; zombies can smash through.";
          }

          // Concrete Barriers (Half Cover)
          if ((x === 2 && y === 7) || (x === 8 && y === 7)) {
            terrain = "cover";
            label = "Concrete Jersey Barrier";
            desc = "Half Cover (-1 incoming ranged attacks). Grants Full Cover if Crouched!";
          }

          // Oil Spill Hazard
          if (x === 5 && y === 7) {
            terrain = "oil";
            label = "Spilled Motor Oil";
            desc = "Difficult Terrain (costs 2 movement). Ignites into spreading Fire if shot!";
          }

          row.push({ x, y, terrain, label, desc, onFire: false, hasSmoke: false });
        }
      }
      return grid;
    }
  },

  // ==========================================================================
  // SCENARIO 2: RECOVER THE AIRDROP (18x18 Big-Box Warehouse)
  // ==========================================================================
  warehouse: {
    id: "warehouse",
    name: "Scenario 2: Recover the Airdrop",
    subtitle: "Extract the center Airdrop Crate (1-Handed stealth carry OR noisy Shopping Cart) with all heroes!",
    musicTrack: "warehouse",
    cols: 18,
    rows: 18,
    useQuadrantHeat: true,
    startingAwareness: 3,
    spawnPoolReserve: 20,
    activeZombieCap: 12,

    multiTileObjects: [
      {
        id: "airdrop_crate",
        name: "Military Supply Airdrop",
        type: "objective",
        x: 8, y: 8, w: 1, h: 1,
        blocksMove: false,
        cover: 1,
        hp: 20,
        desc: "Crashed through the skylight! Carry it (restricts hero to 1-Handed weapons) OR load into the Shopping Cart (full speed, +2 Quadrant Heat per move)."
      },
      {
        id: "shopping_cart",
        name: "Heavy Wire Shopping Cart",
        type: "cart",
        x: 7, y: 9, w: 1, h: 1,
        blocksMove: false,
        cover: 0,
        hp: 10,
        desc: "Lets a hero push the Airdrop at full movement speed with both hands free, but generates +2 Quadrant Heat every move!"
      },
      {
        id: "loading_van",
        name: "2×2 Extraction Box Truck",
        type: "truck",
        x: 15, y: 15, w: 2, h: 2,
        blocksMove: true,
        cover: 2,
        hp: 99,
        desc: "SE Loading Dock Extraction Zone. All surviving heroes must reach adjacent tiles with the Airdrop (or choose to abandon someone)."
      }
    ],

    searchNodes: [
      { x: 3, y: 3,   roomId: "nw_bulk", name: "NW Bulk Food Pallet", bias: "supply", cleared: false },
      { x: 14, y: 3,  roomId: "ne_elec", name: "NE Electronics Cage", bias: "ordnance", cleared: false },
      { x: 3, y: 14,  roomId: "sw_gard", name: "SW Garden & Hardware", bias: "weapon", cleared: false }
    ],

    spawnPoints: [
      { x: 0, y: 8 },
      { x: 17, y: 8 },
      { x: 8, y: 0 }
    ],

    heroes: [
      {
        id: "rhea", spriteKey: "rhea", name: "Rhea", role: "Frontline Brawler",
        x: 2, y: 15, maxStamina: 18, stamina: 18, wounds: 0, spirit: 11, stress: 2, permStress: 0, luck: 2,
        moveSpeed: 6, meleeDice: 3, rangedDice: 2, searchDice: 2, stance: "standing", onFire: false, hidden: false, grappledBy: null,
        weapon: { name: "Fire Axe", type: "melee", dice: 2, range: 1, noise: 0, oneHanded: false, ammo: null },
        armor: 1, inventory: [], xp: 0
      },
      {
        id: "seymour", spriteKey: "seymour", name: "Seymour", role: "Veteran Marksman",
        x: 3, y: 15, maxStamina: 15, stamina: 15, wounds: 0, spirit: 11, stress: 1, permStress: 0, luck: 2,
        moveSpeed: 6, meleeDice: 2, rangedDice: 3, searchDice: 2, stance: "standing", onFire: false, hidden: false, grappledBy: null,
        weapon: { name: "9mm Pistol", type: "ranged", dice: 2, range: 5, noise: 1, oneHanded: true, ammo: 1, jammed: false },
        armor: 0, inventory: [], xp: 0
      },
      {
        id: "wilfred", spriteKey: "wilfred", name: "Wilfred", role: "Nimble Scavenger",
        x: 2, y: 16, maxStamina: 16, stamina: 16, wounds: 0, spirit: 10, stress: 1, permStress: 0, luck: 3,
        moveSpeed: 7, meleeDice: 2, rangedDice: 2, searchDice: 3, stance: "standing", onFire: false, hidden: false, grappledBy: null,
        weapon: { name: "Switchblade", type: "melee", dice: 1, range: 1, noise: 0, oneHanded: true, ammo: null },
        armor: 0, inventory: [], xp: 0
      }
    ],

    zombies: [
      { id: "wz1", spriteKey: "shambler", name: "Warehouse Shambler", x: 9, y: 7, hp: 3, bodyHp: 6, armor: 0, behavior: "Hunting", targetHeroId: "wilfred", onFire: false, isBloodCaller: false },
      { id: "wz2", spriteKey: "riot_cop_shambler", name: "Riot Cop Shambler", x: 10, y: 10, hp: 4, bodyHp: 7, armor: 1, behavior: "Idle", targetHeroId: null, onFire: false, isBloodCaller: false },
      { id: "wz3", spriteKey: "bandit_raider", name: "Bandit Scavenger", x: 14, y: 12, hp: 4, bodyHp: 6, armor: 1, behavior: "Roaming", targetHeroId: null, onFire: false, isBloodCaller: false }
    ],

    civilians: [
      { id: "civ_clerk", spriteKey: "john_doe", name: "Trapped Stock Clerk", x: 4, y: 4, wounds: 0, order: "stay", followingHeroId: null }
    ],

    searchDeck: [
      { id: "airdrop_secured", name: "Airdrop Crate (Secured)", type: "objective", desc: "Extract at SE Loading Dock!" },
      { id: "molotov_2", name: "Molotov Cocktail", type: "ordnance", desc: "Throw 1-6 tiles: 3×3 Fire burst." },
      { id: "medkit_2", name: "Trauma Kit", type: "supply", desc: "Heals 1 Wound & 2 Stress." }
    ],

    buildTerrain(cols, rows) {
      const grid = [];
      for (let y = 0; y < rows; y++) {
        const row = [];
        for (let x = 0; x < cols; x++) {
          let terrain = "floor-store";
          let label = "Warehouse Concrete Aisle";
          let desc = "Wide big-box store aisle.";

          // Warehouse shelving blocks creating aisles & hiding spots
          if ((x === 5 || x === 12) && ((y >= 2 && y <= 6) || (y >= 11 && y <= 15))) {
            terrain = "cover";
            label = "Heavy Steel Pallet Rack";
            desc = "Provides Half Cover (Full Cover if Crouched) and allows Hiding out of enemy Line of Sight.";
          }

          if (x === 6 && y === 8) {
            terrain = "oil";
            label = "Leaking Hydraulic Fluid";
            desc = "Difficult Terrain (2× move cost). Ignites into Fire if shot!";
          }

          if (x >= 14 && y >= 14) {
            terrain = "extract";
            label = "SE Loading Dock Extraction Zone";
            desc = "Bring the Airdrop and all surviving heroes here to extract!";
          }

          row.push({ x, y, terrain, label, desc, onFire: false, hasSmoke: false });
        }
      }
      return grid;
    }
  }
};

// ============================================================================
// # NOTE: STARTER COMMANDER HAND CARDS (Playtest note: Cards themselves cost 0 STA!)
// ============================================================================
const STARTER_HAND_CARDS = [
  { id: "c_ready_aim", name: "Ready, Aim, Fire", costSta: 0, desc: "+1 to your next ranged attack roll (0 STA)." },
  { id: "c_square_up", name: "Square Up", costSta: 0, desc: "+1 to your next melee attack roll (0 STA)." },
  { id: "c_dodge", name: "Dodge", costSta: 0, desc: "-1 to the next attack targeting the active hero (0 STA)." },
  { id: "c_hide", name: "Keep Your Head Down", costSta: 0, desc: "Enter Hidden state behind cover/out of LoS (0 STA)." }
];
