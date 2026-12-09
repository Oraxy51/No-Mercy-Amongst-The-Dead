# No Mercy Amongst The Dead (v2.2+ Mobile & Web Prototype)

A turn-based tactical zombie survival & deck-building game built with vanilla HTML, CSS, and JavaScript so you can edit sprites, tweak numbers, customize Web Audio SFX/music, and play full-screen on iPhone via GitHub Pages.

## Repository Structure
- `index.html` — Main mobile-ready game shell & HUD
- `manifest.json` — Allows Safari on iPhone (`Share -> Add to Home Screen`) to launch full-screen
- `css/game.css` — Responsive grid, token medallions, and thumb-friendly mobile controls
- `js/tuning.js` — **All tweakable game balance numbers** (Stamina costs, crouch/stand-up costs, 2d6 spawn formula, Momentum, Stress)
- `js/sprites.js` — **Token & map image paths** (already uploaded by you)
- `js/audio.js` — **Web Audio API SFX bank & per-level/Safe Room music** (already uploaded by you)
- `js/scenarios.js` — Scenario maps (*Gas the Truck* 12×12 & *Recover the Airdrop* 18×18), multi-tile vehicles, loot tables, and starter decks
- `js/engine.js` — Core turn state machine, tile-first inspection, Take-Highest d6 combat, Grapple, Blood Caller AI, Civilian orders, Hiding, and Safe Room XP progression
- `assets/tokens/` — Your circular medallion character & enemy portraits

## Quick Balance Tweaking Guide
Open `js/tuning.js` on GitHub (click the pencil icon ✏️) to adjust:
- `actionStaminaCost` (default `5`)
- `quickStepFreeTiles` (default `2`)
- `stanceCosts.crouch` (`0` free action) vs `stanceCosts.standFromCrouch` (`2` Stamina)
- `woundOverflowThreshold` (`5` overflow damage = 1 Wound)
- `maxMomentum` (`6`) and `momentumDecayPerRound` (`1`)
