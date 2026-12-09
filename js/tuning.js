// ============================================================================
// js/tuning.js
// # NOTE: WHY THIS FILE EXISTS
// Every game balance number lives right here in ONE object (TUNING).
// Want to test 3 free Quick Step tiles instead of 2? Change quickStepFreeTiles!
// Want standing up from Crouch to cost 3 Stamina instead of 2? Edit stanceCosts!
// You never have to dig through engine.js just to tweak numbers.
// ============================================================================

const TUNING = {
  // --- STAMINA & ACTION COSTS (Playtest Notes: 0, 2, 3, 5, 10 STA tiers) ---
  actionStaminaCost: 5,        // # NOTE: Standard Move, Attack, Search, Reload
  dashStaminaCost: 10,         // # NOTE: 2x Move speed, bursts doors, +2 Awareness, AoO at Disadvantage
  quickStepFreeTiles: 2,       // # NOTE: Playtest note: Quick Step gives at least 2 free tiles (0 STA)

  stanceCosts: {
    crouch: 0,                 // # NOTE: Playtest note: Crouching is a FREE action (0 STA)
    standFromCrouch: 2,        // # NOTE: Playtest note: Standing back up from Crouch costs 2 STA
    prone: 0,                  // # NOTE: Dropping prone is free
    standFromProne: 3,         // # NOTE: Playtest note: Standing up from Prone costs 3 STA
    stopDropAndRoll: 5         // # NOTE: Extinguishes ON FIRE! and leaves hero Prone
  },

  // --- COMBAT, DICE & OVERFLOW WOUNDS ---
  targetNumberBody: 4,         // # NOTE: 4+ on highest d6 hits body (Zombies win ties)
  targetNumberHeadshot: 6,     // # NOTE: 6+ on highest d6 is a critical Headshot (+1d6 damage)
  woundOverflowThreshold: 5,   // # NOTE: Every 5 points of unabsorbed damage = 1 Wound
  maxWounds: 3,                // # NOTE: 3 Wounds = Collapse / Downed
  gangingUpMaxBonus: 3,        // # NOTE: +1 to hit per adjacent ally on same target, capped at +3
  fireBurnDamageDice: 1,       // # NOTE: 1d6 Fire damage per turn while ON FIRE!
  burningZombieIgniteRoll: 6,  // # NOTE: 1-in-6 (roll of 6) chance to catch fire in melee vs Burning Shambler

  // --- SQUAD MOMENTUM POOL (§2.5 Core Rules v2.2) ---
  maxMomentum: 6,
  momentumDecayPerRound: 1,
  momentumCosts: {
    freeStep: 1,               // # NOTE: 1 Momentum = 1 free step without provoking AoO
    bonusDamage: 1,            // # NOTE: 1 Momentum = +1d6 bonus damage on next attack
    extraSearchCard: 1,        // # NOTE: 1 Momentum = draw 1 extra card when searching
    recoverStamina: 2,         // # NOTE: 2 Momentum = restore +2 Stamina immediately
    bonusDie: 2                // # NOTE: 2 Momentum = +1d6 on next skill/combat roll
  },

  // --- AWARENESS, HEAT & DYNAMIC SPAWNS ---
  maxAwareness: 10,
  awarenessHighAlertThreshold: 6,
  awarenessDecayPerRound: 1,
  killAllHuntersAwarenessDrop: 1, // # NOTE: Playtest note: Killing all Engaged/Hunting zombies drops Awareness -1
  searchAmbushChance: 0.25,       // # NOTE: 25% chance a pre-concealed zombie pops out during Search

  // --- DECK & XP ---
  heroHandLimit: 4,
  zombieHandSize: 3,
  runDeckCap: 15,
  xpCosts: {
    maxStamina: 3,
    spirit: 3,
    luck: 4,
    healTrauma: 2
  }
};
