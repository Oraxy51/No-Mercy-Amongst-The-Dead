// Canonical Cards, Weapons, Heroes & Enemies — v2.6
window.NM_DATA = {
  weapons: {
    "Fire Axe": { name: "Fire Axe", type: "2H Mel", dice: 2, bonus: 0, range: 1, noise: 2, pbr: false },
    "Combat Knife": { name: "Combat Knife", type: "1H Mel", dice: 1, bonus: 0, range: 1, noise: 0, pbr: false },
    "Crowbar": { name: "Crowbar", type: "1H Mel", dice: 1, bonus: 1, range: 1, noise: 1, pbr: false },
    "Baseball Bat": { name: "Baseball Bat", type: "2H Mel", dice: 1, bonus: 2, range: 1, noise: 1, pbr: false },
    "9mm Pistol": { name: "9mm Pistol", type: "1H Rng", dice: 1, bonus: 0, range: 6, noise: 2, pbr: true, ammoOutOn: [1, 2] },
    "Glock 19 Pistol": { name: "Glock 19 Pistol", type: "1H Rng", dice: 1, bonus: 0, range: 6, noise: 2, pbr: true, ammoOutOn: [1] },
    "Remington 870 Shotgun": { name: "Remington 870 Shotgun", type: "2H Rng", dice: 2, bonus: 1, range: 4, noise: 5, pbr: false }
  },

  heroes: [
    {
      id: "rhea",
      name: "Rhea",
      role: "Frontline Breaker",
      color: "#3b82f6",
      x: 0, y: 0, // A1
      str: 3, agi: 2, wit: 2, spi: 2,
      maxSta: 18, sta: 18,
      maxWounds: 3, wounds: 0,
      stress: 0, maxStress: 6,
      luck: 2, maxLuck: 2,
      rank: 1,
      move: 6,
      stance: "Standing",
      shaken: false,
      grappledBy: null,
      weapon: "Fire Axe",
      sidearm: "Combat Knife",
      belt: { Fuel: 0, Ammo: 1, FirstAid: 1, Scrap: 0 },
      hasKey: false,
      aimBonus: 0,
      braceArmor: 0,
      movedThisTurn: false
    },
    {
      id: "seymour",
      name: "Seymour",
      role: "Precision Ranged",
      color: "#10b981",
      x: 0, y: 1, // A2
      str: 2, agi: 2, wit: 3, spi: 2,
      maxSta: 15, sta: 15,
      maxWounds: 3, wounds: 0,
      stress: 0, maxStress: 6,
      luck: 4, maxLuck: 4,
      rank: 1,
      move: 6,
      stance: "Standing",
      shaken: false,
      grappledBy: null,
      weapon: "9mm Pistol",
      sidearm: "Combat Knife",
      belt: { Fuel: 0, Ammo: 2, FirstAid: 0, Scrap: 0 },
      hasKey: false,
      aimBonus: 0,
      braceArmor: 0,
      movedThisTurn: false
    }
  ],

  starterDeck: [
    { id: "c1", name: "Quick Strike", cost: 0, desc: "Deal 1d6 melee dmg to adjacent enemy." },
    { id: "c2", name: "Brace", cost: 0, desc: "+2 defensive armor vs next attack." },
    { id: "c3", name: "Sprint", cost: 0, desc: "Move +2 tiles this turn (free)." },
    { id: "c4", name: "Sidestep", cost: 0, desc: "Reaction: Evade incoming attack on 4+." },
    { id: "c5", name: "Take Aim", cost: 0, desc: "+1 to next ranged attack roll." },
    { id: "c6", name: "Shove", cost: 0, desc: "Push adjacent target 1 tile away." },
    { id: "c7", name: "Scavenge", cost: 0, desc: "Gain +15% on next Search roll." },
    { id: "c8", name: "First Aid", cost: 0, desc: "Restore 5 STA to active hero." },
    { id: "c9", name: "Distraction", cost: 0, desc: "Lower Sector Awareness by 1." },
    { id: "c10", name: "Defensive Stance", cost: 0, desc: "Crouch for 0 STA this turn." },
    { id: "c11", name: "Heavy Swing", cost: 2, desc: "Next melee attack deals +1d6 dmg." },
    { id: "c12", name: "Double Tap", cost: 0, desc: "Fire extra shot with equipped gun." },
    { id: "c13", name: "Keep Moving", cost: 0, desc: "Remove Shaken status from self." },
    { id: "c14", name: "Watch Your Six", cost: 0, desc: "Reduce Stress by 1." },
    { id: "c15", name: "Adrenaline Rush", cost: 0, desc: "+5 temp STA; +1 Stress." }
  ],

  zombieDeck: [
    { name: "The Swarm Crawls", effect: "spawn", count: 2, desc: "Spawn 2 Shamblers at map edge." },
    { name: "Floorboard Creak", effect: "awareness", amount: 1, desc: "Global Sector Awareness +1." },
    { name: "Sudden Lunge", effect: "lunge", desc: "All Engaged zombies attack immediately." },
    { name: "Relentless Pursuit", effect: "pursuit", bonus: 2, desc: "All Hunting zombies move +2 tiles." },
    { name: "Shadow Stalker", effect: "spawn_lurker", desc: "Spawn 1 Lurker near the store." },
    { name: "Bio-Scent Spike", effect: "awareness", amount: 1, desc: "Bloodlust heightens (+1 Awareness)." },
    { name: "Horrific Screech", effect: "screech", desc: "Heroes make TN 4+ Spirit check or +1 Stress." },
    { name: "Grasping Claws", effect: "grapple_boost", desc: "Zombie attacks grapple easily this round." },
    { name: "Frenzy", effect: "frenzy", desc: "All Roaming zombies switch to Hunting." }
  ],

  enemyTemplates: {
    Shambler: { type: "Shambler", hp: 1, move: 4, str: 2, atkTN: 4, dmgDice: 1, dmgBonus: 0, color: "#65a30d" },
    Lurker: { type: "Lurker", hp: 2, move: 4, str: 3, atkTN: 5, dmgDice: 2, dmgBonus: 0, color: "#9333ea" }
  }
};