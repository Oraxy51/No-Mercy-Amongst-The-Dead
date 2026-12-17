// Canonical Rules Config — No Mercy Amongst The Dead v2.6
window.NM_RULES = {
  version: "v2.6",
  apToSta: 5,
  tnStandard: 4,
  tnLegShot: 5,
  tnHeadshot: 6,
  maxMomentum: 6,
  maxBeltTokens: 4,
  maxHandSize: 4,
  runDeckCap: 15,
  activeCap12x12: 8,
  activeCap18x18: 16,
  keyItemPityStep: 10, // +10% per failed search
  maxLootModCap: 15,
  truckFuelRequired: 8,

  rarityTable: [
    { tier: "Legendary", min: 98, max: 100, items: ["Rocket Launcher", "Flamethrower", "Chainsaw", "Night Vision Goggles"] },
    { tier: "Epic / Military", min: 94, max: 97, items: ["Winchester Model 70", "AR-15 Tactical Carbine", "Frag Grenade", "Suppressor (Universal)"] },
    { tier: "Rare", min: 81, max: 93, items: ["Glock 19 Pistol", "Remington 870 Shotgun", "Kevlar Vest", "Teddy Bear (Rare Collectible)"] },
    { tier: "Uncommon", min: 51, max: 80, items: ["Crowbar", "Baseball Bat", "Can of Gasoline", "Field Medkit", "Truck Ignition Key", "Heavy Duty Flashlight", "Steel Bear Trap"] },
    { tier: "Common", min: 1, max: 50, items: ["Combat Knife", "Sterile Bandage", "9mm Ammo Box", "Shotgun Shell Caddy", "Energy Drink", "Protein Shake"] }
  ],

  awarenessBrackets: [
    { min: 0, max: 3, label: "Quiet", spawnRate: 1 },
    { min: 4, max: 6, label: "Elevated", spawnRate: 2 },
    { min: 7, max: 9, label: "High Alert", spawnRate: 3 },
    { min: 10, max: 10, label: "Overrun", spawnRate: 4 }
  ],

  rollD6() { return Math.floor(Math.random() * 6) + 1; },
  rollD100() { return Math.floor(Math.random() * 100) + 1; },

  rollTakeHighest(diceCount) {
    const rolls = [];
    for (let i = 0; i < diceCount; i++) rolls.push(this.rollD6());
    const max = Math.max(...rolls);
    const aces = rolls.filter(r => r === 6).length;
    return { rolls, max, aces };
  },

  rollSum(diceCount) {
    const rolls = [];
    let total = 0;
    for (let i = 0; i < diceCount; i++) {
      const r = this.rollD6();
      rolls.push(r);
      total += r;
    }
    return { rolls, total };
  },

  calcStaminaRecharge(maxSta, isStationaryAndUnengaged) {
    return Math.floor(maxSta / 3) + (isStationaryAndUnengaged ? 5 : 0);
  }
};