// Core Game Engine — No Mercy Amongst The Dead v2.6
window.NM_ENGINE = {
  state: null,

  init() {
    const scen = NM_SCENARIOS.gasTheTruck;
    const heroes = JSON.parse(JSON.stringify(NM_DATA.heroes));
    const zombies = scen.initialZombies.map((z, i) => ({
      id: "z_" + i,
      ...NM_DATA.enemyTemplates[z.type],
      x: z.x, y: z.y,
      state: z.state,
      alive: true
    }));

    this.state = {
      round: 1,
      phase: "Hero Phase",
      awareness: scen.initialAwareness,
      momentum: 0,
      truckFuel: 0,
      keyFound: false,
      keyPity: 0,
      fuelFoundCount: 0,
      activeHeroId: heroes[0].id,
      selectedAction: "move",
      grid: scen.buildGrid(),
      heroes,
      zombies,
      deck: this.shuffle([...NM_DATA.starterDeck]),
      discard: [],
      hand: [],
      zombieDeck: this.shuffle([...NM_DATA.zombieDeck, ...NM_DATA.zombieDeck]),
      log: [],
      gameOver: false,
      victory: false,
      extraDmgDice: 0,
      nextSearchBonus: 0,
      bonusMove: 0
    };

    this.drawToHand(4);
    this.logMsg("Scenario started: Gas the Truck (12×12). Find 8 Fuel Tokens & Truck Key!", "phase");
    NM_SPRITES.init();
  },

  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },

  logMsg(text, cls = "") {
    this.state.log.unshift({ text, cls });
    if (this.state.log.length > 60) this.state.log.pop();
  },

  getActiveHero() {
    return this.state.heroes.find(h => h.id === this.state.activeHeroId);
  },

  dist(x1, y1, x2, y2) {
    return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
  },

  coordLabel(x, y) {
    return String.fromCharCode(65 + x) + (y + 1);
  },

  drawToHand(target) {
    while (this.state.hand.length < target) {
      if (this.state.deck.length === 0) {
        if (this.state.discard.length === 0) break;
        this.state.deck = this.shuffle(this.state.discard.splice(0));
      }
      this.state.hand.push(this.state.deck.pop());
    }
  },

  getHeroUnitAt(x, y) {
    return this.state.heroes.find(h => h.x === x && h.y === y && h.wounds < 3);
  },

  getZombieAt(x, y) {
    return this.state.zombies.find(z => z.alive && z.x === x && z.y === y);
  },

  addAwareness(amt) {
    this.state.awareness = Math.min(10, this.state.awareness + amt);
  },

  performActionOnTile(x, y) {
    if (this.state.gameOver || this.state.phase !== "Hero Phase") return;
    const h = this.getActiveHero();
    if (!h || h.wounds >= 3) return;
    const tile = this.state.grid[y][x];
    const act = this.state.selectedAction;

    if (act === "move") {
      if (!tile.walkable || this.getZombieAt(x, y) || this.getHeroUnitAt(x, y)) {
        this.logMsg("Cannot move there — tile occupied or blocked.");
        return;
      }
      const d = this.dist(h.x, h.y, x, y);
      const maxM = h.move + this.state.bonusMove - (h.wounds >= 1 ? 1 : 0);
      if (d > maxM) { this.logMsg(`Out of move range (max ${maxM} tiles).`); return; }
      if (h.sta < 5) { this.logMsg(`${h.name} needs 5 STA to Move.`); return; }
      h.sta -= 5;
      h.x = x; h.y = y;
      h.movedThisTurn = true;
      this.state.bonusMove = 0;
      this.logMsg(`${h.name} moved to ${this.coordLabel(x, y)} (-5 STA).`);
    } else if (act === "attack") {
      const z = this.getZombieAt(x, y);
      if (!z) { this.logMsg("No zombie on that tile."); return; }
      const w = NM_DATA.weapons[h.weapon];
      const d = this.dist(h.x, h.y, x, y);
      if (d > w.range) { this.logMsg(`${w.name} out of range (${w.range}).`); return; }
      if (h.sta < 5) { this.logMsg(`${h.name} needs 5 STA to Attack.`); return; }
      h.sta -= 5;
      const pool = 2 + (h.aimBonus > 0 ? 1 : 0);
      const res = NM_RULES.rollTakeHighest(pool);
      const finalRoll = res.max + (h.wounds >= 2 ? -1 : 0) + (h.shaken ? -2 : 0) + (tile.light === "dark" && w.range > 1 ? -2 : 0);
      h.aimBonus = 0;
      if (res.aces > 0) this.state.momentum = Math.min(NM_RULES.maxMomentum, this.state.momentum + 1);
      if (w.noise > 0) this.addAwareness(Math.ceil(w.noise / 2));
      if (w.range > 1) NM_AUDIO.shoot(); else NM_AUDIO.hit();

      if (finalRoll >= 4) {
        const dmgRes = NM_RULES.rollSum(w.dice + this.state.extraDmgDice);
        this.state.extraDmgDice = 0;
        const crit = finalRoll >= 6;
        z.hp -= crit ? z.hp : Math.max(1, Math.floor((dmgRes.total + w.bonus) / 3));
        if (z.hp <= 0) {
          z.alive = false;
          this.logMsg(`${h.name} killed ${z.type} with ${w.name}! (Roll ${finalRoll}${crit ? " HEADSHOT!" : ""})`, "combat");
          if (crit) NM_UI.showCutIn(`${h.name.toUpperCase()} — HEADSHOT!`, `Dropped the ${z.type} cleanly with the ${w.name}.`);
        } else {
          this.logMsg(`${h.name} hit ${z.type} (Roll ${finalRoll}, HP left: ${z.hp}).`, "combat");
        }
      } else {
        this.state.extraDmgDice = 0;
        this.logMsg(`${h.name} missed ${z.type} (Roll ${finalRoll} vs TN 4+).`, "combat");
      }

      if (w.ammoOutOn) {
        const check = NM_RULES.rollD6();
        if (w.ammoOutOn.includes(check)) {
          if (h.belt.Ammo > 0) {
            h.belt.Ammo -= 1;
            this.logMsg(`Ammo Check (${check}): Magazine empty — reloaded from belt!`, "combat");
          } else {
            this.logMsg(`Ammo Check (${check}): OUT OF AMMO!`, "combat");
          }
        }
      }
    } else if (act === "search") {
      if (!tile.searchable || tile.searched) { this.logMsg("Not an unsearched loot node."); return; }
      if (this.dist(h.x, h.y, x, y) > 1) { this.logMsg("Move adjacent to search."); return; }
      if (h.sta < 5) { this.logMsg("Need 5 STA to Search."); return; }
      h.sta -= 5;
      tile.searched = true;
      NM_AUDIO.loot();

      // Cascading d100 with pity bonus
      const roll = Math.min(100, NM_RULES.rollD100() + Math.min(15, this.state.nextSearchBonus));
      this.state.nextSearchBonus = 0;
      const tier = NM_RULES.rarityTable.find(t => roll >= t.min && roll <= t.max) || NM_RULES.rarityTable[4];

      if (!this.state.keyFound && Math.random() < (0.2 + this.state.keyPity / 100)) {
        this.state.keyFound = true;
        h.hasKey = true;
        this.logMsg(`${h.name} FOUND TRUCK IGNITION KEY! (Key Item)`, "loot");
        NM_UI.showCutIn("KEY ITEM FOUND", `${h.name} found the Truck Ignition Key!`);
      } else if (this.state.fuelFoundCount < 2) {
        this.state.fuelFoundCount++;
        const add = Math.min(4, NM_RULES.maxBeltTokens - h.belt.Fuel);
        h.belt.Fuel += 4; // Allow carrying up to full 4-token pour
        this.state.keyPity += NM_RULES.keyItemPityStep;
        this.logMsg(`${h.name} scavenged a Can of Gasoline (+4 Fuel Tokens)!`, "loot");
      } else {
        const item = tier.items[Math.floor(Math.random() * tier.items.length)];
        this.state.keyPity += NM_RULES.keyItemPityStep;
        this.logMsg(`${h.name} searched (${roll}, ${tier.tier}) and found ${item}!`, "loot");
      }
    } else if (act === "interact") {
      if (this.dist(h.x, h.y, x, y) > 1) { this.logMsg("Must be adjacent to interact."); return; }
      if (tile.prop === "truck" || tile.prop === "truck_rear") {
        if (h.sta < 2) { this.logMsg("Need 2 STA to interact."); return; }
        h.sta -= 2;
        if (h.belt.Fuel > 0 && this.state.truckFuel < NM_RULES.truckFuelRequired) {
          const poured = Math.min(h.belt.Fuel, NM_RULES.truckFuelRequired - this.state.truckFuel);
          h.belt.Fuel -= poured;
          this.state.truckFuel += poured;
          this.logMsg(`${h.name} poured ${poured} Fuel into the Truck (${this.state.truckFuel}/8).`, "loot");
        } else if (this.state.truckFuel >= 8 && this.state.keyFound) {
          this.state.gameOver = true;
          this.state.victory = true;
          this.logMsg("TRUCK FUELED & STARTED — BOTH HEROES EXTRACT! VICTORY!", "phase");
          NM_UI.showCutIn("VICTORY — EXTRACTED!", "Both heroes escaped in the pickup truck!");
        } else {
          this.logMsg(`Truck needs ${8 - this.state.truckFuel} more Fuel${this.state.keyFound ? "" : " and the Ignition Key"}.`);
        }
      }
    }
  },

  playCard(cardId) {
    if (this.state.gameOver || this.state.phase !== "Hero Phase") return;
    const idx = this.state.hand.findIndex(c => c.id === cardId);
    if (idx === -1) return;
    const h = this.getActiveHero();
    const card = this.state.hand[idx];
    if (h.sta < card.cost) { this.logMsg(`Need ${card.cost} STA to play ${card.name}.`); return; }
    h.sta -= card.cost;
    this.state.hand.splice(idx, 1);
    this.state.discard.push(card);

    if (card.name === "Sprint") this.state.bonusMove += 2;
    if (card.name === "Take Aim") h.aimBonus = 1;
    if (card.name === "Brace") h.braceArmor += 2;
    if (card.name === "Scavenge") this.state.nextSearchBonus += 15;
    if (card.name === "First Aid") h.sta = Math.min(h.maxSta, h.sta + 5);
    if (card.name === "Distraction") this.state.awareness = Math.max(0, this.state.awareness - 1);
    if (card.name === "Defensive Stance") h.stance = "Crouch";
    if (card.name === "Heavy Swing") this.state.extraDmgDice += 1;
    if (card.name === "Keep Moving") h.shaken = false;
    if (card.name === "Watch Your Six") h.stress = Math.max(0, h.stress - 1);
    if (card.name === "Adrenaline Rush") { h.sta = Math.min(h.maxSta + 5, h.sta + 5); h.stress = Math.min(h.maxStress, h.stress + 1); }

    this.logMsg(`${h.name} played ${card.name}: ${card.desc}`, "phase");
  },

  setStance(stance) {
    const h = this.getActiveHero();
    if (!h) return;
    if (stance === "Crouch") {
      if (h.stance === "Prone") {
        if (h.sta < 3) return;
        h.sta -= 3;
      }
      h.stance = "Crouch";
    } else if (stance === "Prone") {
      h.stance = "Prone";
    } else if (stance === "Standing") {
      const cost = h.stance === "Prone" ? 5 : 2;
      if (h.sta < cost) return;
      h.sta -= cost;
      h.stance = "Standing";
    }
    this.logMsg(`${h.name} stance → ${h.stance}.`);
  },

  endHeroPhase() {
    if (this.state.gameOver) return;
    this.state.phase = "Zombie Card Phase";
    this.resolveZombieCard();
    this.state.phase = "Zombie Activation Phase";
    this.resolveZombies();
    this.state.phase = "End of Round";
    this.endRound();
  },

  resolveZombieCard() {
    if (this.state.zombieDeck.length === 0) {
      this.state.zombieDeck = this.shuffle([...NM_DATA.zombieDeck, ...NM_DATA.zombieDeck]);
    }
    const card = this.state.zombieDeck.pop();
    this.logMsg(`Zombie Card: ${card.name} — ${card.desc}`, "ai");
    if (card.effect === "awareness") this.addAwareness(card.amount);
    if (card.effect === "spawn") this.spawnZombies(card.count, "Shambler");
    if (card.effect === "spawn_lurker") this.spawnZombies(1, "Lurker");
    if (card.effect === "frenzy") {
      this.state.zombies.forEach(z => { if (z.alive && z.state === "Roaming") z.state = "Hunting"; });
    }
  },

  spawnZombies(count, type) {
    const aliveCount = this.state.zombies.filter(z => z.alive).length;
    const allowed = Math.min(count, NM_RULES.activeCap12x12 - aliveCount);
    const edges = [[11, 6], [11, 7], [6, 11], [5, 11], [0, 11]];
    for (let i = 0; i < allowed; i++) {
      const pos = edges[Math.floor(Math.random() * edges.length)];
      if (!this.getZombieAt(pos[0], pos[1])) {
        this.state.zombies.push({
          id: "z_" + Date.now() + "_" + i,
          ...NM_DATA.enemyTemplates[type],
          x: pos[0], y: pos[1],
          state: "Roaming",
          alive: true
        });
      }
    }
  },

  resolveZombies() {
    const order = { Engaged: 0, Hunting: 1, Roaming: 2, Idle: 3 };
    const alive = this.state.zombies.filter(z => z.alive).sort((a, b) => order[a.state] - order[b.state]);
    alive.forEach(z => {
      const heroes = this.state.heroes.filter(h => h.wounds < 3);
      if (heroes.length === 0) return;
      heroes.sort((a, b) => this.dist(z.x, z.y, a.x, a.y) - this.dist(z.x, z.y, b.x, b.y));
      const target = heroes[0];
      const d = this.dist(z.x, z.y, target.x, target.y);

      if (d <= 1) {
        z.state = "Engaged";
        const roll = NM_RULES.rollD6();
        if (roll >= z.atkTN) {
          const dmg = Math.max(0, NM_RULES.rollSum(z.dmgDice).total + z.dmgBonus - target.braceArmor);
          target.braceArmor = 0;
          if (target.sta >= dmg) {
            target.sta -= dmg;
            this.logMsg(`${z.type} attacks ${target.name} for ${dmg} STA damage.`, "ai");
          } else {
            const overflow = dmg - target.sta;
            target.sta = 0;
            if (overflow >= 5) {
              if (target.luck > 0) {
                target.luck -= 1;
                this.logMsg(`${target.name} spent 1 Luck to soften fatal overflow!`, "combat");
                NM_UI.showCutIn("LUCK SAVE!", `${target.name} narrowly deflected the bite! (-1 Luck)`);
              } else {
                target.wounds += 1;
                this.logMsg(`${z.type} WOUNDED ${target.name}! (${target.wounds}/3 Wounds)`, "combat");
              }
            } else {
              target.shaken = true;
              this.logMsg(`${target.name} is SHAKEN!`, "combat");
            }
          }
        }
      } else {
        if (this.state.awareness >= 4 || d <= 5) z.state = "Hunting";
        if (z.state === "Hunting" || z.state === "Roaming") {
          const dx = Math.sign(target.x - z.x);
          const dy = Math.sign(target.y - z.y);
          const nx = z.x + dx;
          const ny = z.y + dy;
          if (nx >= 0 && nx < 12 && ny >= 0 && ny < 12 && this.state.grid[ny][nx].walkable && !this.getZombieAt(nx, ny) && !this.getHeroUnitAt(nx, ny)) {
            z.x = nx; z.y = ny;
          }
        }
      }
    });
  },

  endRound() {
    this.state.momentum = Math.max(0, this.state.momentum - 1);
    const bracket = NM_RULES.awarenessBrackets.find(b => this.state.awareness >= b.min && this.state.awareness <= b.max);
    if (bracket) this.spawnZombies(bracket.spawnRate, "Shambler");

    this.state.heroes.forEach(h => {
      if (h.wounds < 3) {
        const engaged = this.state.zombies.some(z => z.alive && this.dist(z.x, z.y, h.x, h.y) <= 1);
        const rec = NM_RULES.calcStaminaRecharge(h.maxSta, !h.movedThisTurn && !engaged);
        h.sta = Math.min(h.maxSta, h.sta + rec);
        h.movedThisTurn = false;
      }
    });

    if (this.state.heroes.every(h => h.wounds >= 3)) {
      this.state.gameOver = true;
      this.logMsg("ALL HEROES DOWNED — MISSION FAILED.", "combat");
    } else {
      this.state.round += 1;
      this.state.phase = "Hero Phase";
      this.drawToHand(4);
      this.logMsg(`--- Round ${this.state.round} Begins (Stamina Recharged) ---`, "phase");
    }
  }
};