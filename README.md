# No Mercy Amongst The Dead — Core Rules v2.6

Browser-ready tactical zombie survival skirmish game built in HTML/CSS/JS for **GitHub Pages**.

## Canonical Rules Baseline
All core mechanics, stats, decks, and scenario layouts in this repository align with **No Mercy Amongst the Dead - Core Rules v.2.6**:
- **Core Dice Engine:** Pure d6 Take-Highest pools (TN 4+ standard, TN 5+ Leg Shot, TN 6+ Headshot/Critical).
- **Stamina Economy:** 1 AP ≈ 5 STA. Recharge = `floor(Max STA / 3) + 5` (if stationary and unengaged).
- **4-State Zombie AI:** Strict activation order `Engaged → Hunting → Roaming → Idle`.
- **Sector Awareness (0–10):** Drives spawn pressure (0–3: 1/turn, 4–6: 2/turn, 7–9: 3/turn, 10: 4+ Special).
- **Scavenging:** d100 cascading rarity table (+15 cap) with +10% cumulative Key Item pity bonus.
- **4-Token Belt:** Track Fuel, Ammo, First Aid, and Scrap tokens separately from your 4-card hand.
- **Squad Momentum:** Generated on natural 6s ("Aces"), max 6, decays by 1 at End of Round.

## Repository Layout
```
├── index.html          # Main entry point for GitHub Pages
├── manifest.json       # Web app manifest
├── css/
│   └── game.css        # Tactical UI, Fire Emblem-inspired dark theme & cut-in vignettes
├── js/
│   ├── rules-config.js       # Canonical v2.6 constants, TNs, rarity cutoffs & awareness table
│   ├── cards-and-enemies.js  # Hero rosters, Phase 1 15-card deck, 18-card Zombie deck, enemies
│   ├── scenarios.js          # Gas the Truck (12×12) map grid, props, cover, loot nodes
│   ├── sprites.js            # Asset loader (auto-falls back to crisp procedural pixel sprites)
│   ├── audio.js              # Web Audio SFX synthesizer with custom asset hooks
│   ├── engine.js             # Turn state machine, combat, grapple, AI, search, win/loss
│   └── ui.js                 # Canvas renderer, Tile Inspector, HUD, card tray, cut-in overlays
└── assets/
    ├── sprites/        # Drop custom PNG hero/zombie sprites here (e.g. rhea.png, shambler.png)
    ├── tiles/          # Drop custom tile textures here
    ├── cards/          # Drop card art here
    └── audio/          # Drop custom SFX/music here
```

## Deploying to GitHub Pages
1. Upload the contents of this repository to your GitHub repo.
2. Go to **Settings → Pages → Build and deployment**.
3. Set Source to **Deploy from a branch** (`main`, `/ (root)`).
4. Open the generated GitHub Pages URL to play immediately!
