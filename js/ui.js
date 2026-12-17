// Canvas Renderer, Tile Inspector, HUD & Cut-In Controller
window.NM_UI = {
  tileSize: 48,
  canvas: null,
  ctx: null,
  hoverTile: null,

  init() {
    this.canvas = document.getElementById("gameCanvas");
    this.ctx = this.canvas.getContext("2d");
    this.canvas.width = 12 * this.tileSize;
    this.canvas.height = 12 * this.tileSize;

    this.canvas.addEventListener("mousemove", e => {
      const r = this.canvas.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) * (this.canvas.width / r.width)) / this.tileSize);
      const y = Math.floor(((e.clientY - r.top) * (this.canvas.height / r.height)) / this.tileSize);
      if (x >= 0 && x < 12 && y >= 0 && y < 12) {
        this.hoverTile = { x, y };
        this.renderInspector();
      }
    });

    this.canvas.addEventListener("click", e => {
      const r = this.canvas.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) * (this.canvas.width / r.width)) / this.tileSize);
      const y = Math.floor(((e.clientY - r.top) * (this.canvas.height / r.height)) / this.tileSize);
      if (x >= 0 && x < 12 && y >= 0 && y < 12) {
        NM_ENGINE.performActionOnTile(x, y);
        this.renderAll();
      }
    });

    document.getElementById("cutin-overlay").addEventListener("click", () => {
      document.getElementById("cutin-overlay").classList.remove("show");
    });

    this.renderAll();
  },

  showCutIn(title, desc) {
    document.getElementById("cutin-title").textContent = title;
    document.getElementById("cutin-desc").textContent = desc;
    document.getElementById("cutin-overlay").classList.add("show");
  },

  selectAction(act) {
    NM_ENGINE.state.selectedAction = act;
    this.renderAll();
  },

  selectHero(id) {
    NM_ENGINE.state.activeHeroId = id;
    this.renderAll();
  },

  endTurn() {
    NM_ENGINE.endHeroPhase();
    this.renderAll();
  },

  renderAll() {
    this.renderTopBar();
    this.renderHeroes();
    this.renderHand();
    this.renderActions();
    this.renderLog();
    this.renderMap();
    this.renderInspector();
  },

  renderTopBar() {
    const s = NM_ENGINE.state;
    document.getElementById("ui-round").textContent = s.round;
    document.getElementById("ui-awareness").textContent = `${s.awareness}/10`;
    document.getElementById("ui-momentum").textContent = `${s.momentum}/6`;
    document.getElementById("ui-fuel").textContent = `${s.truckFuel}/8`;
    document.getElementById("ui-key").textContent = s.keyFound ? "FOUND" : "MISSING";
    document.getElementById("ui-zcount").textContent = `${s.zombies.filter(z => z.alive).length}/8`;
  },

  renderHeroes() {
    const el = document.getElementById("hero-list");
    const s = NM_ENGINE.state;
    el.innerHTML = s.heroes.map(h => `
      <div class="hero-card ${h.id === s.activeHeroId ? "active" : ""} ${h.wounds >= 3 ? "downed" : ""}" onclick="NM_UI.selectHero('${h.id}')">
        <div class="hero-top">
          <span class="hero-name" style="color:${h.color}">${h.name}</span>
          <span class="hero-stance">${h.stance}${h.shaken ? " · SHAKEN" : ""}</span>
        </div>
        <div class="bar-row"><span>STA</span><span>${h.sta}/${h.maxSta}</span></div>
        <div class="bar-bg"><div class="bar-fill sta" style="width:${Math.min(100, (h.sta / h.maxSta) * 100)}%"></div></div>
        <div class="bar-row"><span>Wounds</span><span>${h.wounds}/${h.maxWounds}</span></div>
        <div class="bar-bg"><div class="bar-fill wnd" style="width:${(h.wounds / h.maxWounds) * 100}%"></div></div>
        <div class="bar-row"><span>Weapon</span><span>${h.weapon}</span></div>
        <div class="belt-row">
          <span class="token-chip">⛽ ${h.belt.Fuel}</span>
          <span class="token-chip">🔫 ${h.belt.Ammo}</span>
          <span class="token-chip">🩹 ${h.belt.FirstAid}</span>
          <span class="token-chip">🍀 ${h.luck}</span>
          ${h.hasKey ? '<span class="token-chip" style="border-color:#f59e0b;color:#f59e0b">🔑 KEY</span>' : ""}
        </div>
      </div>
    `).join("");
  },

  renderHand() {
    const el = document.getElementById("card-hand");
    el.innerHTML = NM_ENGINE.state.hand.map(c => `
      <div class="tactic-card" onclick="NM_ENGINE.playCard('${c.id}'); NM_UI.renderAll();">
        <div class="c-head"><span>${c.name}</span><span>${c.cost} STA</span></div>
        <div class="c-desc">${c.desc}</div>
      </div>
    `).join("");
  },

  renderActions() {
    const act = NM_ENGINE.state.selectedAction;
    ["move", "attack", "search", "interact"].forEach(a => {
      const btn = document.getElementById("btn-" + a);
      if (btn) btn.classList.toggle("selected", act === a);
    });
  },

  renderLog() {
    const el = document.getElementById("combat-log");
    el.innerHTML = NM_ENGINE.state.log.map(l => `<div class="log-entry ${l.cls}">${l.text}</div>`).join("");
  },

  renderInspector() {
    const el = document.getElementById("tile-inspector");
    if (!this.hoverTile) return;
    const { x, y } = this.hoverTile;
    const t = NM_ENGINE.state.grid[y][x];
    const z = NM_ENGINE.getZombieAt(x, y);
    const h = NM_ENGINE.getHeroUnitAt(x, y);
    el.innerHTML = `
      <div><span>Coord</span><strong>${NM_ENGINE.coordLabel(x, y)}</strong></div>
      <div><span>Terrain</span><strong>${t.terrain}</strong></div>
      <div><span>Lighting</span><strong>${t.light}</strong></div>
      <div><span>Cover</span><strong>${t.cover}</strong></div>
      <div><span>Tag</span><strong>${t.tag}</strong></div>
      ${t.searchable ? `<div><span>Loot Node</span><strong>${t.searched ? "Searched" : "READY"}</strong></div>` : ""}
      ${z ? `<div><span>Enemy</span><strong style="color:#f87171">${z.type} (${z.state}, HP ${z.hp})</strong></div>` : ""}
      ${h ? `<div><span>Hero</span><strong style="color:${h.color}">${h.name} (${h.sta} STA)</strong></div>` : ""}
    `;
  },

  renderMap() {
    const ctx = this.ctx;
    const s = NM_ENGINE.state;
    const sz = this.tileSize;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (let y = 0; y < 12; y++) {
      for (let x = 0; x < 12; x++) {
        const t = s.grid[y][x];
        const px = x * sz;
        const py = y * sz;
        if (t.terrain === "wall") ctx.fillStyle = "#334155";
        else if (t.terrain === "truck") ctx.fillStyle = "#b45309";
        else if (t.terrain === "pump") ctx.fillStyle = "#991b1b";
        else if (t.terrain === "floor") ctx.fillStyle = t.light === "dark" ? "#111827" : "#1f2937";
        else ctx.fillStyle = "#181d26";
        ctx.fillRect(px, py, sz, sz);
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.strokeRect(px, py, sz, sz);

        if (t.searchable && !t.searched) {
          ctx.fillStyle = "#f59e0b";
          ctx.font = "bold 18px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("★", px + sz / 2, py + sz / 2);
        }
        if (t.prop === "truck_rear") {
          ctx.fillStyle = "#fde68a";
          ctx.font = "bold 10px sans-serif";
          ctx.fillText("FUEL", px + sz / 2, py + sz / 2);
        }
      }
    }

    s.zombies.filter(z => z.alive).forEach(z => {
      NM_SPRITES.drawUnit(ctx, z, z.x * sz, z.y * sz, sz, false);
    });
    s.heroes.filter(h => h.wounds < 3).forEach(h => {
      NM_SPRITES.drawUnit(ctx, h, h.x * sz, h.y * sz, sz, true);
      if (h.id === s.activeHeroId) {
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;
        ctx.strokeRect(h.x * sz + 2, h.y * sz + 2, sz - 4, sz - 4);
      }
    });
  }
};