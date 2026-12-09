// ============================================================================
// js/engine.js
// # NOTE: WHY THIS FILE EXISTS
// Connects TUNING, SPRITE_REGISTRY, SoundBank, and SCENARIOS into the live
// playable turn loop. Every major mechanic from your playtest notes is clearly
// labeled with # NOTE: headers so you can read and modify it easily.
// ============================================================================

const Game = {
  state: null,
  selectedHeroId: null,
  selectedTile: null,
  actionMode: "inspect", // 'inspect' | 'move' | 'dash' | 'attack'
  persistentUpgrades: {
    rhea:    { maxStamina: 18, spirit: 11, luck: 2, xp: 3 },
    seymour: { maxStamina: 15, spirit: 11, luck: 2, xp: 3 },
    wilfred: { maxStamina: 16, spirit: 10, luck: 3, xp: 3 }
  },

  // ==========================================================================
  // # NOTE: 1. INITIALIZE & LOAD SCENARIO
  // ==========================================================================
  init() {
    // Unlock mobile Safari audio on very first tap anywhere
    window.addEventListener("pointerdown", () => SoundBank.unlock(), { once: true });
    this.loadScenario("diner");
  },

  loadScenario(scenId) {
    const template = SCENARIOS[scenId] || SCENARIOS.diner;

    // Deep-copy scenario data so restarts are always clean
    const heroes = JSON.parse(JSON.stringify(template.heroes));
    const zombies = JSON.parse(JSON.stringify(template.zombies));
    const civilians = JSON.parse(JSON.stringify(template.civilians));
    const multiTileObjects = JSON.parse(JSON.stringify(template.multiTileObjects));
    const searchNodes = JSON.parse(JSON.stringify(template.searchNodes));
    const searchDeck = JSON.parse(JSON.stringify(template.searchDeck));
    const grid = template.buildTerrain(template.cols, template.rows);

    // # NOTE: SAFE ROOM STAT TRANSFER (Playtest note: Safe Room upgrades carry to next level!)
    heroes.forEach(h => {
      const saved = this.persistentUpgrades[h.id];
      if (saved) {
        h.maxStamina = saved.maxStamina;
        h.stamina = saved.maxStamina;
        h.spirit = saved.spirit;
        h.luck = saved.luck;
        h.xp = saved.xp;
      }
    });

    this.state = {
      scenarioId: template.id,
      scenarioName: template.name,
      subtitle: template.subtitle,
      cols: template.cols,
      rows: template.rows,
      grid,
      multiTileObjects,
      searchNodes,
      spawnPoints: template.spawnPoints,
      heroes,
      zombies,
      civilians,
      searchDeck,
      hand: JSON.parse(JSON.stringify(STARTER_HAND_CARDS)),
      zombieHand: [
        { name: "How Did They Get In Here?", desc: "Breaches a wall/window toward nearest hero." },
        { name: "Blood in the Air", desc: "+1 movement to Hunting zombies." },
        { name: "Dead Inside", desc: "Spawns a Shambler in an un-cleared building." }
      ],
      round: 1,
      awareness: template.startingAwareness,
      hordeTimer: null,
      momentum: 1,
      useQuadrantHeat: template.useQuadrantHeat,
      heat: { NW: 0, NE: 0, SW: 0, SE: 0 },
      spawnPoolReserve: template.spawnPoolReserve,
      activeZombieCap: template.activeZombieCap,
      activeBuffs: {}, // e.g., { rhea: { hitBonus: 1, defenseBonus: 1 } }
      carryingAirdropHeroId: null,
      airdropInCart: false
    };

    this.selectedHeroId = heroes[0].id;
    this.selectedTile = { x: heroes[0].x, y: heroes[0].y };
    this.actionMode = "inspect";

    // Update top buttons & start scenario-specific music
    document.getElementById("btn-scen-diner").classList.toggle("active", scenId === "diner");
    document.getElementById("btn-scen-warehouse").classList.toggle("active", scenId === "warehouse");
    document.getElementById("scenario-subtitle").textContent = `${template.name} — ${template.subtitle}`;
    document.getElementById("quadrant-heat-box").style.display = template.useQuadrantHeat ? "flex" : "none";

    SoundBank.startMusic(template.musicTrack);
    this.log(`Deployed to ${template.name}. Tap any tile to inspect it before acting!`, "good");
    this.render();
    this.inspectTile(heroes[0].x, heroes[0].y);
  },

  // ==========================================================================
  // # NOTE: 2. DICE HELPERS (Take-Highest d6 Engine)
  // ==========================================================================
  rollD6() {
    return Math.floor(Math.random() * 6) + 1;
  },

  rollPool(numDice) {
    const rolls = [];
    for (let i = 0; i < Math.max(1, numDice); i++) {
      rolls.push(this.rollD6());
    }
    const highest = Math.max(...rolls);
    const sixes = rolls.filter(r => r === 6).length;

    // # NOTE: SQUAD MOMENTUM GENERATION (§2.5: Natural 6s or double-6 Aces add +1 Momentum)
    if (sixes >= 1 && this.state.momentum < TUNING.maxMomentum) {
      this.state.momentum = Math.min(TUNING.maxMomentum, this.state.momentum + 1);
      SoundBank.play("momentum_gain");
      this.log(`⚡ Natural 6 rolled (${rolls.join(",")})! Squad Momentum +1 (${this.state.momentum}/${TUNING.maxMomentum}).`, "good");
    }
    return { rolls, highest, sixes };
  },

  getActiveHero() {
    return this.state.heroes.find(h => h.id === this.selectedHeroId && h.wounds < TUNING.maxWounds) || this.state.heroes[0];
  },

  dist(ax, ay, bx, by) {
    return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); // Chebyshev grid distance
  },

  // ==========================================================================
  // # NOTE: 3. TILE-FIRST INSPECTOR (Playtest note: First tap explains the tile!)
  // ==========================================================================
  onTileClick(x, y) {
    SoundBank.unlock();

    // If user explicitly armed 'move', 'dash', or 'attack' mode, execute if valid; otherwise inspect!
    if (this.actionMode === "move" || this.actionMode === "dash") {
      this.tryMoveHeroTo(x, y, this.actionMode === "dash");
      return;
    }
    if (this.actionMode === "attack") {
      this.tryAttackAt(x, y);
      return;
    }

    // Default behavior: Select & Inspect tile first so players never misclick!
    this.inspectTile(x, y);
  },

  inspectTile(x, y) {
    this.selectedTile = { x, y };
    const tile = this.state.grid[y][x];
    const heroHere = this.state.heroes.find(h => h.x === x && h.y === y && h.wounds < TUNING.maxWounds);
    const zombieHere = this.state.zombies.find(z => z.x === x && z.y === y);
    const civHere = this.state.civilians.find(c => c.x === x && c.y === y);
    const objHere = this.getMultiTileObjectAt(x, y);
    const searchNode = this.state.searchNodes.find(s => s.x === x && s.y === y);

    if (heroHere) {
      this.selectedHeroId = heroHere.id;
    }

    let html = `<strong>(${x}, ${y}) — ${objHere ? objHere.name : tile.label}</strong><br/>`;
    html += `<span class="muted">${objHere ? objHere.desc : tile.desc}</span><br/>`;
    if (tile.onFire) html += `<span class="tag grapple">🔥 TILE ON FIRE (1d6 dmg + halts movement)</span>`;
    if (tile.hasSmoke) html += `<span class="tag">💨 SMOKE CLOUD (-2 ranged visibility)</span>`;
    if (searchNode) html += `<span class="tag lock">📦 Searchable: ${searchNode.name}</span>`;

    if (heroHere) {
      html += `<div style="margin-top:4px;">🧑 <strong>${heroHere.name}</strong> — STA ${heroHere.stamina}/${heroHere.maxStamina}, Stance: ${heroHere.stance.toUpperCase()}${heroHere.hidden ? " (HIDDEN)" : ""}${heroHere.grappledBy ? " (GRAPPLED!)" : ""}</div>`;
    }
    if (zombieHere) {
      html += `<div style="margin-top:4px;">🧟 <strong>${zombieHere.name}</strong> — Head HP: ${zombieHere.hp} | Behavior: <strong>${zombieHere.behavior}${zombieHere.targetHeroId ? " → " + zombieHere.targetHeroId.toUpperCase() : ""}</strong></div>`;
    }
    if (civHere) {
      html += `<div style="margin-top:4px;">🗣️ <strong>${civHere.name}</strong> — Order: <strong>${civHere.order.toUpperCase()}</strong></div>`;
    }

    document.getElementById("inspector-body").innerHTML = html;

    // Context-sensitive action buttons right inside the Inspector!
    const actionsDiv = document.getElementById("inspector-actions");
    actionsDiv.innerHTML = "";
    const activeHero = this.getActiveHero();

    if (activeHero && !heroHere) {
      const d = this.dist(activeHero.x, activeHero.y, x, y);
      if (!this.isTileBlocked(x, y) && d <= activeHero.moveSpeed) {
        actionsDiv.innerHTML += `<button class="mini-btn" onclick="Game.tryMoveHeroTo(${x}, ${y}, false)">🥾 Move Here (5 STA)</button>`;
      }
      if (zombieHere) {
        actionsDiv.innerHTML += `<button class="mini-btn" onclick="Game.tryAttackAt(${x}, ${y})">🎯 Attack ${zombieHere.name} (5 STA)</button>`;
      }
      if (objHere && objHere.explosive) {
        actionsDiv.innerHTML += `<button class="mini-btn" onclick="Game.tryAttackAt(${x}, ${y})">💥 Shoot ${objHere.name} (5 STA)</button>`;
      }
      if (civHere && d <= 1) {
        actionsDiv.innerHTML += `<button class="mini-btn" onclick="Game.openCivilianDialogue('${civHere.id}')">🗣️ Talk / Give Order (0 STA)</button>`;
      }
      if (objHere && objHere.type === "truck" && d <= 1) {
        actionsDiv.innerHTML += `<button class="mini-btn" onclick="Game.tryExtract()">🚚 Fuel & Extract Squad!</button>`;
      }
    }

    this.render();
  },

  getMultiTileObjectAt(x, y) {
    return this.state.multiTileObjects.find(o => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h);
  },

  isTileBlocked(x, y) {
    if (x < 0 || y < 0 || x >= this.state.cols || y >= this.state.rows) return true;
    const t = this.state.grid[y][x];
    if (t.terrain === "wall" || t.terrain === "door-closed") return true;
    const obj = this.getMultiTileObjectAt(x, y);
    if (obj && obj.blocksMove) return true;
    if (this.state.heroes.some(h => h.x === x && h.y === y && h.wounds < TUNING.maxWounds)) return true;
    if (this.state.zombies.some(z => z.x === x && z.y === y)) return true;
    return false;
  },

  // ==========================================================================
  // # NOTE: 4. MOVEMENT, STANCES (CROUCH FREE / STAND COSTS STA), QUICK STEP & GRAPPLE
  // ==========================================================================
  setMode(mode) {
    this.actionMode = mode;
    this.log(`Mode switched to: ${mode.toUpperCase()}. Tap a target square.`);
    this.render();
  },

  toggleCrouch() {
    const hero = this.getActiveHero();
    if (!hero) return;

    if (hero.stance === "standing") {
      // # NOTE: Playtest note: Crouching is a FREE action (0 Stamina)!
      hero.stance = "crouched";
      this.log(`${hero.name} crouches behind cover (0 STA free action). Half Cover now counts as Full Cover!`, "good");
    } else if (hero.stance === "crouched") {
      // # NOTE: Playtest note: Standing back up costs 2 Stamina
      const cost = TUNING.stanceCosts.standFromCrouch;
      if (hero.stamina < cost) return this.log(`Not enough Stamina (${cost} STA needed to stand up).`, "warn");
      hero.stamina -= cost;
      hero.stance = "standing";
      this.log(`${hero.name} stands up from Crouch (-${cost} STA).`);
    } else if (hero.stance === "prone") {
      const cost = TUNING.stanceCosts.standFromProne;
      if (hero.stamina < cost) return this.log(`Not enough Stamina (${cost} STA needed to stand from Prone).`, "warn");
      hero.stamina -= cost;
      hero.stance = "standing";
      this.log(`${hero.name} gets up off the ground from Prone (-${cost} STA).`);
    }
    this.render();
  },

  stopDropRoll() {
    const hero = this.getActiveHero();
    if (!hero) return;
    const cost = TUNING.stanceCosts.stopDropAndRoll;
    if (hero.stamina < cost) return this.log(`Need ${cost} STA to Stop, Drop & Roll!`, "warn");
    hero.stamina -= cost;
    hero.onFire = false;
    hero.stance = "prone";
    this.log(`🔥 ${hero.name} drops to the ground and extinguishes the flames (-${cost} STA, now PRONE).`, "good");
    this.render();
  },

  quickStep() {
    const hero = this.getActiveHero();
    if (!hero) return;
    // # NOTE: Playtest note: Quick Step grants at least 2 free tiles without paying movement Stamina
    hero.freeStepTiles = (hero.freeStepTiles || 0) + TUNING.quickStepFreeTiles;
    this.actionMode = "move";
    this.log(`💨 ${hero.name} readies Quick Step (${hero.freeStepTiles} FREE movement tiles available, 0 STA)!`, "good");
    this.render();
  },

  tryMoveHeroTo(tx, ty, isDash) {
    const hero = this.getActiveHero();
    if (!hero) return;
    if (this.isTileBlocked(tx, ty)) {
      this.actionMode = "inspect";
      return this.inspectTile(tx, ty);
    }

    // # NOTE: GRAPPLE BREAK-FREE CHECK (Playtest note: Halved movement + contested roll!)
    if (hero.grappledBy) {
      const grappler = this.state.zombies.find(z => z.id === hero.grappledBy);
      if (grappler) {
        const hRoll = this.rollPool(hero.meleeDice).highest;
        const zRoll = this.rollD6();
        if (hRoll > zRoll) {
          hero.grappledBy = null;
          SoundBank.play("get_off_me");
          this.log(`💪 "GET OFF ME!" ${hero.name} (${hRoll}) breaks free from ${grappler.name} (${zRoll})! Movement halved this turn.`, "good");
        } else {
          // Lost contested roll: zombie moves WITH the hero and stays Engaged!
          SoundBank.play("get_off_me");
          this.log(`⚠️ ${hero.name} (${hRoll}) fails to shake ${grappler.name} (${zRoll})! The zombie drags along, staying Engaged!`, "danger");
          const oldX = hero.x, oldY = hero.y;
          hero.x = tx; hero.y = ty;
          grappler.x = oldX; grappler.y = oldY;
          this.actionMode = "inspect";
          this.render();
          return;
        }
      } else {
        hero.grappledBy = null;
      }
    }

    const dist = this.dist(hero.x, hero.y, tx, ty);
    const maxDist = isDash ? hero.moveSpeed * 2 : (hero.freeStepTiles > 0 ? hero.freeStepTiles : hero.moveSpeed);
    if (dist > maxDist) {
      return this.log(`Target (${tx},${ty}) is too far (distance ${dist}, max ${maxDist}).`, "warn");
    }

    // Check Attack of Opportunity when leaving an Engaged zombie's melee range
    const adjacentZombies = this.state.zombies.filter(z => this.dist(hero.x, hero.y, z.x, z.y) <= 1);
    if (adjacentZombies.length > 0 && !(hero.freeStepTiles > 0)) {
      adjacentZombies.forEach(z => {
        SoundBank.play("get_off_me");
        // # NOTE: Playtest note: Breaking engagement transitions zombie to Hunting - [HeroName]!
        z.behavior = "Hunting";
        z.targetHeroId = hero.id;
        const aoORoll = isDash ? Math.min(this.rollD6(), this.rollD6()) : this.rollD6();
        this.log(`⚡ "GET OFF ME!" ${z.name} swings as ${hero.name} breaks engagement (roll ${aoORoll}) and shifts to Hunting (${hero.name})!`, "warn");
        if (aoORoll >= 4) {
          this.applyDamageToHero(hero, 3, z);
        }
      });
    }

    // Pay Stamina (or consume Free Quick Step tiles)
    if (hero.freeStepTiles > 0 && dist <= hero.freeStepTiles && !isDash) {
      hero.freeStepTiles -= dist;
      this.log(`💨 ${hero.name} uses Quick Step to (${tx},${ty}) for 0 STA (${hero.freeStepTiles} free tiles left).`);
    } else {
      const cost = isDash ? TUNING.dashStaminaCost : TUNING.actionStaminaCost;
      if (hero.stamina < cost) return this.log(`Need ${cost} STA to move!`, "warn");
      hero.stamina -= cost;
      if (isDash) {
        this.addAwareness(2, tx, ty);
        this.log(`⚡ ${hero.name} Dashes to (${tx},${ty}) (-${cost} STA, +2 Awareness).`, "warn");
      } else {
        this.log(`🥾 ${hero.name} moves to (${tx},${ty}) (-${cost} STA).`);
      }
    }

    hero.x = tx;
    hero.y = ty;
    hero.hidden = false;

    // # NOTE: Shopping Cart noise check (Scenario 2)
    if (this.state.airdropInCart && this.state.useQuadrantHeat) {
      this.addAwareness(2, tx, ty);
      this.log(`🛒 Rattling shopping cart generates +2 Quadrant Heat!`, "warn");
    }

    // # NOTE: Stepping into Fire halts movement & deals 1d6 Fire damage!
    if (this.state.grid[ty][tx].onFire) {
      hero.onFire = true;
      const fireDmg = this.rollD6();
      this.log(`🔥 ${hero.name} stepped into FIRE! Movement halted and takes ${fireDmg} Fire damage!`, "danger");
      this.applyDamageToHero(hero, fireDmg, null);
    }

    // Move any Civilians set to "Follow"
    this.state.civilians.forEach(civ => {
      if (civ.order === "follow" && civ.followingHeroId === hero.id) {
        const stepX = Math.max(0, Math.min(this.state.cols - 1, tx - 1));
        if (!this.isTileBlocked(stepX, ty)) {
          civ.x = stepX;
          civ.y = ty;
        }
      }
    });

    this.actionMode = "inspect";
    this.render();
    this.inspectTile(tx, ty);
  },

  // ==========================================================================
  // # NOTE: 5. COMBAT, GANGING UP, AMMO CHECKS & BLOOD CALLER HOWL
  // ==========================================================================
  tryAttackAt(tx, ty) {
    const hero = this.getActiveHero();
    if (!hero) return;
    if (hero.stamina < TUNING.actionStaminaCost) {
      return this.log(`Need ${TUNING.actionStaminaCost} STA to attack!`, "warn");
    }

    const zombie = this.state.zombies.find(z => z.x === tx && z.y === ty);
    const obj = this.getMultiTileObjectAt(tx, ty);
    if (!zombie && !(obj && obj.explosive)) {
      return this.log(`No valid target at (${tx},${ty}).`, "warn");
    }

    const dist = this.dist(hero.x, hero.y, tx, ty);
    const wpn = hero.weapon;
    if (dist > wpn.range) {
      return this.log(`${wpn.name} range is ${wpn.range} (target is ${dist} tiles away).`, "warn");
    }
    if (wpn.type === "ranged" && wpn.jammed) {
      SoundBank.play("dry_fire");
      return this.log(`*CLICK!* ${hero.name}'s ${wpn.name} is empty/jammed! Use Reload (5 STA).`, "danger");
    }

    hero.stamina -= TUNING.actionStaminaCost;
    hero.hidden = false;

    // Play weapon SFX
    if (wpn.type === "ranged") {
      SoundBank.play("pistol");
      this.addAwareness(wpn.noise, tx, ty);
    } else {
      SoundBank.play(wpn.name.includes("Knife") || wpn.name.includes("Blade") ? "knife" : "punch");
    }

    // Symmetrical Ganging Up bonus (+1 per other adjacent ally, max +3)
    const gangBonus = zombie
      ? Math.min(TUNING.gangingUpMaxBonus, this.state.heroes.filter(h => h.id !== hero.id && h.wounds < 3 && this.dist(h.x, h.y, zombie.x, zombie.y) <= 1).length)
      : 0;

    const buff = (this.state.activeBuffs[hero.id] && this.state.activeBuffs[hero.id].hitBonus) || 0;
    const pool = this.rollPool(wpn.type === "ranged" ? hero.rangedDice : hero.meleeDice);
    const totalHit = pool.highest + gangBonus + buff - hero.wounds;

    if (this.state.activeBuffs[hero.id]) this.state.activeBuffs[hero.id].hitBonus = 0;

    // Explosive Gas Pump shot
    if (obj && obj.explosive) {
      if (totalHit >= 4) {
        const dmg = this.rollD6() + this.rollD6();
        obj.hp -= dmg;
        this.log(`💥 ${hero.name} shoots ${obj.name} for ${dmg} damage (${Math.max(0, obj.hp)} HP left)!`, "warn");
        if (obj.hp <= 0) this.detonateExplosion(tx, ty, 3, 2);
      } else {
        this.log(`${hero.name} misses the ${obj.name} (rolled ${totalHit}).`);
      }
      this.checkAmmoAfterShot(hero);
      this.actionMode = "inspect";
      this.render();
      return;
    }

    // Attack against Zombie
    if (totalHit >= TUNING.targetNumberHeadshot) {
      SoundBank.play("headshot");
      const dmg = this.rollD6() + this.rollD6() + (hero.bonusDamageDice ? this.rollD6() : 0);
      hero.bonusDamageDice = false;
      this.log(`🎯 HEADSHOT! ${hero.name} rolls ${totalHit} (pool ${pool.rolls.join(",")}) and deals ${dmg} damage to ${zombie.name}!`, "good");
      this.damageZombie(zombie, dmg, true);
    } else if (totalHit >= TUNING.targetNumberBody) {
      const dmg = this.rollD6() + (hero.bonusDamageDice ? this.rollD6() : 0);
      hero.bonusDamageDice = false;
      this.log(`⚔️ HIT! ${hero.name} rolls ${totalHit} and deals ${dmg} body damage to ${zombie.name}.`);
      this.damageZombie(zombie, dmg, false);
    } else {
      this.log(`❌ ${hero.name} misses ${zombie.name} (rolled ${totalHit}).`);
      // Zombie engages hero if in melee
      if (dist <= 1) {
        zombie.behavior = "Engaged";
        zombie.targetHeroId = hero.id;
      }
    }

    this.checkAmmoAfterShot(hero);
    this.actionMode = "inspect";
    this.render();
  },

  checkAmmoAfterShot(hero) {
    if (hero.weapon.type !== "ranged") return;
    const ammoRoll = this.rollD6();
    if (ammoRoll === 1) {
      hero.weapon.jammed = true;
      SoundBank.play("dry_fire");
      this.log(`⚠️ AMMO CHECK ROLLED 1! ${hero.name}'s ${hero.weapon.name} ran dry and needs a Reload (5 STA)!`, "danger");
    }
  },

  reloadWeapon() {
    const hero = this.getActiveHero();
    if (!hero || hero.weapon.type !== "ranged") return this.log("Active hero has no firearm equipped.", "warn");
    if (hero.stamina < TUNING.actionStaminaCost) return this.log("Need 5 STA to reload!", "warn");
    hero.stamina -= TUNING.actionStaminaCost;
    hero.weapon.jammed = false;
    SoundBank.play("clutter");
    this.log(`🔄 ${hero.name} reloads ${hero.weapon.name} (-5 STA).`, "good");
    this.render();
  },

  damageZombie(zombie, dmg, isHeadshot) {
    // # NOTE: BLOOD CALLER HOWL (Playtest note: When blood is spilled, Blood Caller howls!)
    this.triggerBloodCallerHowl();

    if (isHeadshot) {
      zombie.hp -= dmg;
    } else {
      zombie.bodyHp -= dmg;
    }

    if (zombie.hp <= 0 || zombie.bodyHp <= 0) {
      this.log(`💀 ${zombie.name} eliminated!`, "good");
      // Release grapple if this zombie was holding a hero
      this.state.heroes.forEach(h => {
        if (h.grappledBy === zombie.id) h.grappledBy = null;
      });
      this.state.zombies = this.state.zombies.filter(z => z.id !== zombie.id);

      // # NOTE: Playtest note: Killing all Engaged/Hunting zombies drops Awareness by -1!
      const activeHunters = this.state.zombies.filter(z => z.behavior === "Engaged" || z.behavior === "Hunting");
      if (activeHunters.length === 0 && this.state.awareness > 0) {
        this.state.awareness = Math.max(0, this.state.awareness - TUNING.killAllHuntersAwarenessDrop);
        this.log(`🤫 All Engaged/Hunting zombies eliminated! Sector Awareness drops by -1 to ${this.state.awareness}.`, "good");
      }
    } else {
      zombie.behavior = "Engaged";
      zombie.targetHeroId = this.getActiveHero().id;
    }
  },

  triggerBloodCallerHowl() {
    const caller = this.state.zombies.find(z => z.isBloodCaller);
    if (!caller) return;
    SoundBank.play("zombie_groan");
    this.addAwareness(1, caller.x, caller.y);
    this.state.zombies.forEach(z => {
      if (z.behavior === "Idle") z.behavior = "Roaming";
      else if (z.behavior === "Roaming") {
        z.behavior = "Hunting";
        z.targetHeroId = this.getActiveHero().id;
      }
    });
    this.log(`🩸 BLOOD CALLER HOWLS! Fresh blood raises Awareness +1 and escalates zombie alertness toward Hunting!`, "danger");
  },

  detonateExplosion(cx, cy, numDice, flatBonus) {
    SoundBank.play("explosion");
    this.addAwareness(3, cx, cy);
    this.log(`💥 MASSIVE EXPLOSION at (${cx},${cy})! 3×3 Fire blast ignites the area!`, "danger");
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const gx = cx + dx, gy = cy + dy;
        if (gx >= 0 && gy >= 0 && gx < this.state.cols && gy < this.state.rows) {
          this.state.grid[gy][gx].onFire = true;
          const z = this.state.zombies.find(z => z.x === gx && z.y === gy);
          if (z) this.damageZombie(z, 10, true);
        }
      }
    }
  },

  // ==========================================================================
  // # NOTE: 6. SEARCHING (WITH CLUTTER SFX & SUDDEN ZOMBIE POP-OUT AMBUSH)
  // ==========================================================================
  searchCurrentTile() {
    const hero = this.getActiveHero();
    if (!hero) return;
    if (hero.stamina < TUNING.actionStaminaCost) return this.log("Need 5 STA to Search!", "warn");

    const engaged = this.state.zombies.some(z => this.dist(hero.x, hero.y, z.x, z.y) <= 1);
    if (engaged) return this.log("Cannot Search while engaged in melee with a zombie!", "warn");

    const node = this.state.searchNodes.find(s => this.dist(hero.x, hero.y, s.x, s.y) <= 1);
    if (!node) return this.log("Move adjacent to a searchable container/room (📦) first.", "warn");

    hero.stamina -= TUNING.actionStaminaCost;
    SoundBank.play("clutter"); // # NOTE: Playtest note: Clutter sound effect on Search!

    // # NOTE: Playtest note: Pre-concealed zombie can suddenly pop out during Search!
    if (Math.random() < TUNING.searchAmbushChance) {
      const ambushTile = [
        { x: hero.x + 1, y: hero.y },
        { x: hero.x - 1, y: hero.y },
        { x: hero.x, y: hero.y + 1 }
      ].find(p => !this.isTileBlocked(p.x, p.y));

      if (ambushTile) {
        SoundBank.play("zombie_groan");
        this.state.zombies.push({
          id: "ambush_" + Date.now(),
          spriteKey: "shambler",
          name: "Lurker Shambler",
          x: ambushTile.x, y: ambushTile.y,
          hp: 3, bodyHp: 6, armor: 0,
          behavior: "Engaged", targetHeroId: hero.id,
          onFire: false, isBloodCaller: false
        });
        this.log(`😱 AMBUSH! While rummaging through clutter, a concealed Shambler lunges out at (${ambushTile.x},${ambushTile.y})!`, "danger");
        this.render();
        return;
      }
    }

    const roll = this.rollPool(hero.searchDice).highest;
    if (roll >= 3 && this.state.searchDeck.length > 0) {
      const item = this.state.searchDeck.shift();
      hero.inventory.push(item.name);
      this.log(`📦 ${hero.name} searches ${node.name} (rolled ${roll}) and finds: ${item.name}!`, "good");
    } else {
      this.log(`🔍 ${hero.name} rummages through ${node.name} (rolled ${roll}) — just empty clutter.`);
    }
    this.render();
  },

  // ==========================================================================
  // # NOTE: 7. CIVILIANS ("FOLLOW ME!", STAY, RUN FOR IT, SAVE YOURSELF)
  // ==========================================================================
  openCivilianDialogue(civId) {
    const civ = this.state.civilians.find(c => c.id === civId);
    const hero = this.getActiveHero();
    if (!civ || !hero) return;

    document.getElementById("civ-modal-title").textContent = `🗣️ ${civ.name} — Tactical Orders`;
    document.getElementById("civ-modal-desc").textContent = `"Thank god someone's alive! Tell me what to do—I'm right behind you!"`;

    const opts = document.getElementById("civ-modal-options");
    opts.innerHTML = `
      <button class="act-btn" onclick="Game.setCivilianOrder('${civ.id}', 'follow')">🤝 Follow Me! (Sticks with ${hero.name})</button>
      <button class="act-btn" onclick="Game.setCivilianOrder('${civ.id}', 'stay')">🛑 Stay & Hide (Holds cover unless hunted)</button>
      <button class="act-btn" onclick="Game.setCivilianOrder('${civ.id}', 'run')">🏃 Run for It! (Bolts for Extraction)</button>
      <button class="act-btn" onclick="Game.setCivilianOrder('${civ.id}', 'save_yourself')">⚡ Save Yourself (Acts independently)</button>
    `;
    document.getElementById("civilian-modal").style.display = "flex";
  },

  setCivilianOrder(civId, order) {
    const civ = this.state.civilians.find(c => c.id === civId);
    const hero = this.getActiveHero();
    if (!civ) return;
    civ.order = order;
    civ.followingHeroId = order === "follow" && hero ? hero.id : null;
    document.getElementById("civilian-modal").style.display = "none";
    this.log(`🗣️ ${hero.name} orders ${civ.name}: "${order.replace("_", " ").toUpperCase()}!"`, "good");
    this.render();
  },

  // ==========================================================================
  // # NOTE: 8. EXTRACTION (REQUIRES ALL SURVIVING HEROES OR DELIBERATE ABANDON)
  // ==========================================================================
  tryExtract() {
    const aliveHeroes = this.state.heroes.filter(h => h.wounds < TUNING.maxWounds);
    const truck = this.state.multiTileObjects.find(o => o.type === "truck");
    const atTruck = aliveHeroes.filter(h =>
      h.x >= truck.x - 1 && h.x <= truck.x + truck.w &&
      h.y >= truck.y - 1 && h.y <= truck.y + truck.h
    );

    if (atTruck.length < aliveHeroes.length) {
      const missing = aliveHeroes.filter(h => !atTruck.includes(h));
      const names = missing.map(m => m.name).join(", ");
      const abandon = confirm(`⚠️ ${names} has NOT reached the extraction vehicle!

Click OK to ABANDON ${names} (which KILLS them!) and escape now, or Cancel to wait for everyone.`);
      if (!abandon) return;
      missing.forEach(m => {
        m.wounds = TUNING.maxWounds;
        this.log(`💀 ${m.name} was left behind during extraction and killed by the horde!`, "danger");
      });
    }

    // Award Survivor XP & open Safe Room!
    aliveHeroes.filter(h => h.wounds < TUNING.maxWounds).forEach(h => {
      h.xp = (h.xp || 0) + 3;
      this.persistentUpgrades[h.id] = {
        maxStamina: h.maxStamina,
        spirit: h.spirit,
        luck: h.luck,
        xp: h.xp
      };
    });

    this.log(`🏆 EXTRACTION COMPLETE! Surviving heroes gain +3 XP and enter the Safe Room.`, "good");
    this.openSafeRoom();
  },

  // ==========================================================================
  // # NOTE: 9. ZOMBIE TURN, ENGAGED / HUNTING AI, GRAPPLE & END-OF-ROUND DECAY
  // ==========================================================================
  endHeroTurn() {
    this.log(`--- ZOMBIE PHASE (Round ${this.state.round}) ---`, "warn");

    // 1. Move & resolve each Zombie
    this.state.zombies.forEach(z => {
      SoundBank.play("zombie_shamble");

      // Fire tick on burning zombies
      if (z.onFire) {
        const burn = this.rollD6();
        z.bodyHp -= burn;
        if (z.bodyHp <= 0) {
          this.log(`🔥 ${z.name} burns to ash!`, "good");
          return;
        }
      }

      // Pick target hero (Engaged/Hunting lock takes priority!)
      let target = this.state.heroes.find(h => h.id === z.targetHeroId && h.wounds < 3 && !h.hidden);
      if (!target) {
        const visibleHeroes = this.state.heroes.filter(h => h.wounds < 3 && !h.hidden);
        target = visibleHeroes.sort((a, b) => this.dist(z.x, z.y, a.x, a.y) - this.dist(z.x, z.y, b.x, b.y))[0];
      }
      if (!target) return;

      // Roll ⌈1d6 / 2⌉ speed (1–3 tiles)
      const speed = Math.ceil(this.rollD6() / 2);
      for (let s = 0; s < speed; s++) {
        if (this.dist(z.x, z.y, target.x, target.y) <= 1) break;
        const dx = Math.sign(target.x - z.x);
        const dy = Math.sign(target.y - z.y);
        if (!this.isTileBlocked(z.x + dx, z.y + dy)) {
          z.x += dx; z.y += dy;
        } else if (!this.isTileBlocked(z.x + dx, z.y)) {
          z.x += dx;
        } else if (!this.isTileBlocked(z.x, z.y + dy)) {
          z.y += dy;
        }
      }

      // If adjacent, lock into Engaged behavior and either Grapple or Bite!
      if (this.dist(z.x, z.y, target.x, target.y) <= 1) {
        z.behavior = "Engaged";
        z.targetHeroId = target.id;

        if (!target.grappledBy && this.rollD6() >= 5) {
          target.grappledBy = z.id;
          SoundBank.play("get_off_me");
          this.log(`🤼 ${z.name} GRAPPLES ${target.name}! Contested roll required to move!`, "danger");
        } else {
          const atkRoll = this.rollD6();
          if (atkRoll >= 4) {
            SoundBank.play("zombie_bite");
            this.applyDamageToHero(target, 4, z);
          } else {
            this.log(`🧟 ${z.name} lunges at ${target.name} (rolled ${atkRoll}) and misses.`);
          }
        }
      }
    });

    // Clean up any zombies killed by fire
    this.state.zombies = this.state.zombies.filter(z => z.hp > 0 && z.bodyHp > 0);

    // 2. Dynamic Rubber-Banding Spawns: max(survivingHeroes, 2d6 - activeZombies)
    const aliveCount = this.state.heroes.filter(h => h.wounds < 3).length;
    const spawnRoll = this.rollD6() + this.rollD6();
    const toSpawn = Math.min(
      this.state.spawnPoolReserve,
      Math.max(aliveCount, spawnRoll - this.state.zombies.length)
    );

    for (let i = 0; i < toSpawn; i++) {
      if (this.state.zombies.length >= this.state.activeZombieCap) break;
      const sp = this.state.spawnPoints[i % this.state.spawnPoints.length];
      if (!this.isTileBlocked(sp.x, sp.y)) {
        this.state.spawnPoolReserve--;
        this.state.zombies.push({
          id: "spawn_" + this.state.round + "_" + i,
          spriteKey: "shambler",
          name: "Shambler",
          x: sp.x, y: sp.y,
          hp: 3, bodyHp: 6, armor: 0,
          behavior: this.state.awareness >= 6 ? "Hunting" : "Roaming",
          targetHeroId: null,
          onFire: false,
          isBloodCaller: false
        });
      }
    }
    if (toSpawn > 0) {
      this.log(`☣️ End-of-round spawn roll (${spawnRoll}): ${toSpawn} Shambler(s) enter the perimeter.`);
    }

    // 3. Start Next Hero Turn: Full Stamina Recharge, Momentum Decay (-1), Stress Lock-In check
    this.state.round++;
    this.state.momentum = Math.max(0, this.state.momentum - TUNING.momentumDecayPerRound);
    this.state.awareness = Math.max(0, this.state.awareness - TUNING.awarenessDecayPerRound);

    this.state.heroes.forEach(h => {
      if (h.wounds < TUNING.maxWounds) {
        h.stamina = h.maxStamina;
        h.freeStepTiles = 0;
        if (h.onFire) {
          const burn = this.rollD6();
          this.log(`🔥 ${h.name} is ON FIRE and takes ${burn} Fire damage at start of turn!`, "danger");
          this.applyDamageToHero(h, burn, null);
        }
      }
    });

    this.log(`=== HERO PHASE (Round ${this.state.round}) — Stamina recharged! ===`, "good");
    this.render();
  },

  applyDamageToHero(hero, rawDmg, attacker) {
    const net = Math.max(0, rawDmg - (hero.armor || 0));
    if (hero.stamina >= net) {
      hero.stamina -= net;
      // # NOTE: Playtest note: "Is that the best you can do?!" SFX when Stamina absorbs the hit!
      SoundBank.play("stamina_shrug");
      this.log(`🛡️ "Is that the best you can do?!" ${hero.name}'s Stamina absorbs ${net} impact (${hero.stamina}/${hero.maxStamina} STA left, 0 Wounds)!`, "good");
    } else {
      const overflow = net - hero.stamina;
      hero.stamina = 0;
      const woundsTaken = Math.max(1, Math.floor(overflow / TUNING.woundOverflowThreshold));
      hero.wounds = Math.min(TUNING.maxWounds, hero.wounds + woundsTaken);
      hero.stress = Math.min(hero.spirit, hero.stress + 2);
      SoundBank.play("scream");
      this.log(`🩸 ${hero.name} takes ${woundsTaken} WOUND(S) (${hero.wounds}/${TUNING.maxWounds}) and +2 Stress!`, "danger");
    }
  },

  addAwareness(amount, x, y) {
    this.state.awareness = Math.min(TUNING.maxAwareness, this.state.awareness + amount);
    if (this.state.useQuadrantHeat) {
      const qx = x < this.state.cols / 2 ? "W" : "E";
      const qy = y < this.state.rows / 2 ? "N" : "S";
      const quad = qy + qx;
      this.state.heat[quad] = Math.min(10, (this.state.heat[quad] || 0) + amount);
    }
  },

  // ==========================================================================
  // # NOTE: 10. SPEND MOMENTUM, PLAY HAND CARDS & SAFE ROOM UPGRADES
  // ==========================================================================
  spendMomentum(type) {
    const hero = this.getActiveHero();
    if (!hero) return;

    if (type === "step" && this.state.momentum >= 1) {
      this.state.momentum -= 1;
      hero.freeStepTiles = (hero.freeStepTiles || 0) + 1;
      this.actionMode = "move";
      this.log(`⚡ Spent 1 Momentum: ${hero.name} gains 1 free disengagement step!`, "good");
    } else if (type === "damage" && this.state.momentum >= 1) {
      this.state.momentum -= 1;
      hero.bonusDamageDice = true;
      this.log(`⚡ Spent 1 Momentum: ${hero.name}'s next hit deals +1d6 bonus damage!`, "good");
    } else if (type === "stamina" && this.state.momentum >= 2) {
      this.state.momentum -= 2;
      hero.stamina = Math.min(hero.maxStamina, hero.stamina + 2);
      this.log(`⚡ Spent 2 Momentum: ${hero.name} recovers +2 Stamina!`, "good");
    } else if (type === "bonusDie" && this.state.momentum >= 2) {
      this.state.momentum -= 2;
      this.state.activeBuffs[hero.id] = { hitBonus: 2 };
      this.log(`⚡ Spent 2 Momentum: ${hero.name} gains +2 on next roll!`, "good");
    } else {
      this.log("Not enough Squad Momentum!", "warn");
    }
    this.render();
  },

  playHandCard(index) {
    const card = this.state.hand[index];
    const hero = this.getActiveHero();
    if (!card || !hero) return;

    // # NOTE: Playtest note: Cards themselves cost 0 Stamina!
    SoundBank.play("card_play");
    if (card.id === "c_hide") {
      hero.hidden = true;
      this.log(`🥷 ${hero.name} plays "${card.name}" (0 STA) and slips into HIDDEN cover!`, "good");
    } else {
      this.state.activeBuffs[hero.id] = { hitBonus: 1 };
      this.log(`🃏 ${hero.name} plays "${card.name}" (0 STA): +1 tactical bonus active!`, "good");
    }
    this.state.hand.splice(index, 1);
    this.render();
  },

  openSafeRoom() {
    SoundBank.startMusic("saferoom"); // # NOTE: Playtest note: Safe Area has its own dedicated music!
    const container = document.getElementById("saferoom-heroes");
    container.innerHTML = "";

    this.state.heroes.forEach(h => {
      const saved = this.persistentUpgrades[h.id] || { maxStamina: h.maxStamina, spirit: h.spirit, luck: h.luck, xp: h.xp || 3 };
      this.persistentUpgrades[h.id] = saved;

      container.innerHTML += `
        <div class="hero-card">
          <img class="hero-portrait" src="${getSpriteUrl('heroes', h.spriteKey)}" alt="${h.name}" />
          <div class="hero-meta">
            <strong>${h.name}</strong> — Survivor XP: <span class="tag lock">${saved.xp} XP</span><br/>
            Max STA: <strong>${saved.maxStamina}</strong> | Spirit: <strong>${saved.spirit}</strong> | Luck: <strong>${saved.luck}</strong>
            <div class="chip-row">
              <button class="mini-btn" onclick="Game.upgradeHero('${h.id}', 'maxStamina')">+1 Max STA (3 XP)</button>
              <button class="mini-btn" onclick="Game.upgradeHero('${h.id}', 'spirit')">+1 Spirit (3 XP)</button>
              <button class="mini-btn" onclick="Game.upgradeHero('${h.id}', 'luck')">+1 Luck (4 XP)</button>
            </div>
          </div>
        </div>
      `;
    });

    document.getElementById("saferoom-modal").style.display = "flex";
  },

  upgradeHero(heroId, stat) {
    const saved = this.persistentUpgrades[heroId];
    const cost = TUNING.xpCosts[stat] || 3;
    if (!saved || saved.xp < cost) {
      alert(`Need ${cost} XP for that upgrade!`);
      return;
    }
    saved.xp -= cost;
    saved[stat] += 1;

    // Also sync live hero object immediately so stats transfer seamlessly
    const live = this.state.heroes.find(h => h.id === heroId);
    if (live) {
      live[stat] = saved[stat];
      live.xp = saved.xp;
    }
    SoundBank.play("momentum_gain");
    this.openSafeRoom();
    this.render();
  },

  closeSafeRoom() {
    document.getElementById("saferoom-modal").style.display = "none";
    const track = SCENARIOS[this.state.scenarioId]?.musicTrack || "diner";
    SoundBank.startMusic(track);
  },

  deployNextMission() {
    this.closeSafeRoom();
    const next = this.state.scenarioId === "diner" ? "warehouse" : "diner";
    this.loadScenario(next);
  },

  toggleMute() {
    const muted = SoundBank.toggleMute();
    document.getElementById("btn-mute").textContent = muted ? "🔇 Muted" : "🔊 SFX";
    if (!muted) {
      const track = SCENARIOS[this.state.scenarioId]?.musicTrack || "diner";
      SoundBank.startMusic(track);
    }
  },

  log(msg, level = "") {
    const logDiv = document.getElementById("combat-log");
    const entry = document.createElement("div");
    entry.className = `log-entry ${level}`;
    entry.textContent = msg;
    logDiv.prepend(entry);
  },

  // ==========================================================================
  // # NOTE: 11. RENDER GRID & HUD
  // ==========================================================================
  render() {
    const s = this.state;
    document.getElementById("hud-round").textContent = s.round;
    document.getElementById("hud-awareness").textContent = `${s.awareness} / ${TUNING.maxAwareness}`;
    document.getElementById("hud-horde").textContent = s.awareness >= 6 ? "ACTIVE!" : "IDLE";
    document.getElementById("hud-momentum").textContent = `${s.momentum} / ${TUNING.maxMomentum}`;
    document.getElementById("hud-heat").textContent = `NW:${s.heat.NW} NE:${s.heat.NE} SW:${s.heat.SW} SE:${s.heat.SE}`;

    // Render Grid
    const gridEl = document.getElementById("battle-grid");
    gridEl.style.gridTemplateColumns = `repeat(${s.cols}, var(--tile-size))`;
    gridEl.innerHTML = "";

    const activeHero = this.getActiveHero();

    for (let y = 0; y < s.rows; y++) {
      for (let x = 0; x < s.cols; x++) {
        const cellData = s.grid[y][x];
        const cell = document.createElement("div");
        cell.className = `tile ${cellData.terrain}`;
        if (cellData.onFire) cell.classList.add("on-fire");
        if (this.selectedTile && this.selectedTile.x === x && this.selectedTile.y === y) {
          cell.classList.add("selected-tile");
        }
        if (s.searchNodes.some(n => n.x === x && n.y === y)) {
          cell.classList.add("search-node");
        }

        const obj = this.getMultiTileObjectAt(x, y);
        if (obj) {
          cell.classList.add(obj.type === "truck" ? "truck-part" : "cruiser-part");
          if (x === obj.x && y === obj.y) {
            cell.innerHTML += `<span class="token-badge">${obj.type === "truck" ? "🚚" : obj.type === "cruiser" ? "🚓" : "⛽"}</span>`;
          }
        }

        // Highlight reachable/attackable tiles in active mode
        if (activeHero && (this.actionMode === "move" || this.actionMode === "dash")) {
          const maxD = this.actionMode === "dash" ? activeHero.moveSpeed * 2 : (activeHero.freeStepTiles || activeHero.moveSpeed);
          if (!this.isTileBlocked(x, y) && this.dist(activeHero.x, activeHero.y, x, y) <= maxD) {
            cell.classList.add("reachable");
          }
        }

        // Render Hero / Zombie / Civilian Tokens
        const hero = s.heroes.find(h => h.x === x && h.y === y && h.wounds < 3);
        const zombie = s.zombies.find(z => z.x === x && z.y === y);
        const civ = s.civilians.find(c => c.x === x && c.y === y);

        if (hero) {
          const url = getSpriteUrl("heroes", hero.spriteKey);
          cell.innerHTML += `<img class="token ${hero.id === this.selectedHeroId ? "active-hero" : ""}" src="${url}" alt="${hero.name}" />`;
        } else if (zombie) {
          const url = getSpriteUrl("enemies", zombie.spriteKey);
          cell.innerHTML += `<img class="token enemy" src="${url}" alt="${zombie.name}" /><span class="token-badge">${zombie.behavior[0]}</span>`;
        } else if (civ) {
          const url = getSpriteUrl("heroes", civ.spriteKey);
          cell.innerHTML += `<img class="token civilian" src="${url}" alt="${civ.name}" /><span class="token-badge">NPC</span>`;
        }

        cell.onclick = () => this.onTileClick(x, y);
        gridEl.appendChild(cell);
      }
    }

    // Render Squad List
    const squadDiv = document.getElementById("squad-list");
    squadDiv.innerHTML = "";
    s.heroes.forEach(h => {
      const lockThreshold = Math.floor(h.spirit / 2);
      const isLockedIn = h.stress >= lockThreshold;
      squadDiv.innerHTML += `
        <div class="hero-card ${h.id === this.selectedHeroId ? "selected" : ""} ${isLockedIn ? "locked-in" : ""}" onclick="Game.selectedHeroId='${h.id}'; Game.render();">
          <img class="hero-portrait" src="${getSpriteUrl('heroes', h.spriteKey)}" alt="${h.name}" />
          <div class="hero-meta">
            <div>
              <strong>${h.name}</strong> (${h.stance})
              ${isLockedIn ? '<span class="tag lock">LOCKED IN (+1)</span>' : ""}
              ${h.grappledBy ? '<span class="tag grapple">GRAPPLED</span>' : ""}
              ${h.hidden ? '<span class="tag hidden">HIDDEN</span>' : ""}
            </div>
            <div>STA: <strong>${h.stamina}/${h.maxStamina}</strong> | WND: <strong>${h.wounds}/3</strong> | STRS: <strong>${h.stress}/${h.spirit}</strong> | LUCK: <strong>${h.luck}</strong></div>
            <div class="muted">Wpn: ${h.weapon.name}${h.weapon.jammed ? " [EMPTY]" : ""} | Gear: ${h.inventory.join(", ") || "None"}</div>
          </div>
        </div>
      `;
    });

    // Render Shared Hand
    document.getElementById("hand-count").textContent = s.hand.length;
    const handDiv = document.getElementById("hand-list");
    handDiv.innerHTML = "";
    s.hand.forEach((c, idx) => {
      handDiv.innerHTML += `
        <div class="hand-card">
          <div><strong>${c.name}</strong> <span class="muted">— ${c.desc}</span></div>
          <button class="mini-btn" onclick="Game.playHandCard(${idx})">Play</button>
        </div>
      `;
    });

    // Render Zombie Director Hand
    const zHandDiv = document.getElementById("zombie-hand-list");
    zHandDiv.innerHTML = s.zombieHand.map(zc => `• <strong>${zc.name}</strong>: ${zc.desc}`).join("<br/>");
  }
};

window.addEventListener("DOMContentLoaded", () => Game.init());
