// ============================================================================
// js/audio.js
// # NOTE: WHY WE USE WEB AUDIO API SYNTHESIS HERE
// 1. Zero external MP3/OGG files required = nothing fails to load on GitHub Pages.
// 2. Works reliably on iPhone Safari once unlocked by the player's first tap.
// 3. You can tweak pitch (Hz), duration (seconds), and volume right in this file!
// ============================================================================

const SoundBank = {
  ctx: null,          // # NOTE: The browser's built-in audio engine (created on first tap)
  isMuted: false,     // # NOTE: Master mute toggle for your HUD button
  masterVolume: 0.45, // # NOTE: Global volume (0.0 = silent, 1.0 = max)
  musicTimer: null,   // # NOTE: Holds the active background music loop interval
  currentTrack: null, // # NOTE: Tracks which music loop is playing ('diner', 'warehouse', 'saferoom')

  // ==========================================================================
  // # NOTE: 1. MOBILE SAFARI AUDIO UNLOCK
  // iOS Safari mutes all web audio until a real user touch/click happens.
  // Call SoundBank.unlock() on the first pointerdown/click event in engine.js.
  // ==========================================================================
  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) this.stopMusic();
    return this.isMuted;
  },

  // ==========================================================================
  // # NOTE: 2. CORE TONE & NOISE BUILDING BLOCKS
  // Every sound effect below is built from two simple building blocks:
  // - playTone(): plays a musical note or pitch slide (good for UI, chimes, groans)
  // - playNoise(): plays filtered static/hiss (good for gunshots, clutter, fire, footsteps)
  // ==========================================================================
  playTone({ freq = 440, endFreq = null, type = "sine", duration = 0.2, gain = 0.4, delay = 0 }) {
    if (this.isMuted) return;
    this.unlock();

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const vol = this.ctx.createGain();

    osc.type = type; // # NOTE: 'sine' (smooth), 'triangle' (warm), 'sawtooth' (gritty), 'square' (16-bit)
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      // # NOTE: Sliding frequency creates punch impacts, groans, and retro stingers
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(gain * this.masterVolume, now);
    vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(vol);
    vol.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  },

  playNoise({ duration = 0.2, filterType = "bandpass", filterFreq = 1000, gain = 0.4, delay = 0 }) {
    if (this.isMuted) return;
    this.unlock();

    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // # NOTE: Fill buffer with white noise (-1 to +1 random values)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    // # NOTE: Filter shapes the static into a deep boom (lowpass) or crisp hiss (highpass)
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const vol = this.ctx.createGain();
    vol.gain.setValueAtTime(gain * this.masterVolume, now);
    vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(vol);
    vol.connect(this.ctx.destination);

    noise.start(now);
  },

  // ==========================================================================
  // # NOTE: 3. GAMEPLAY SOUND EFFECTS (Tweak pitches/durations here!)
  // ==========================================================================
  play(sfxName) {
    if (this.isMuted) return;

    switch (sfxName) {
      // --- FIREARMS & ORDNANCE ---
      case "pistol":
        this.playNoise({ duration: 0.18, filterType: "bandpass", filterFreq: 1400, gain: 0.7 });
        this.playTone({ freq: 220, endFreq: 55, type: "sawtooth", duration: 0.14, gain: 0.5 });
        break;

      case "shotgun":
        this.playNoise({ duration: 0.35, filterType: "lowpass", filterFreq: 900, gain: 0.9 });
        this.playTone({ freq: 140, endFreq: 35, type: "square", duration: 0.28, gain: 0.6 });
        break;

      case "dry_fire":
        // # NOTE: Metallic empty-chamber click when an Ammo Check rolls a 1
        this.playTone({ freq: 1800, endFreq: 900, type: "square", duration: 0.04, gain: 0.45 });
        break;

      case "explosion":
        // # NOTE: Gas Pump or Pipe Bomb blast
        this.playNoise({ duration: 0.65, filterType: "lowpass", filterFreq: 420, gain: 1.0 });
        this.playTone({ freq: 95, endFreq: 24, type: "sawtooth", duration: 0.55, gain: 0.7 });
        break;

      // --- MELEE & UNARMED ATTACKS (From Playtest Notes) ---
      case "punch":
        this.playTone({ freq: 160, endFreq: 50, type: "triangle", duration: 0.12, gain: 0.65 });
        this.playNoise({ duration: 0.08, filterType: "lowpass", filterFreq: 600, gain: 0.4 });
        break;

      case "kick":
        this.playTone({ freq: 120, endFreq: 38, type: "sine", duration: 0.18, gain: 0.75 });
        this.playNoise({ duration: 0.12, filterType: "lowpass", filterFreq: 500, gain: 0.5 });
        break;

      case "knife":
        this.playNoise({ duration: 0.1, filterType: "highpass", filterFreq: 3200, gain: 0.5 });
        break;

      case "headshot":
        // # NOTE: Crisp double-chime on TN 6+ critical headshot
        this.playTone({ freq: 660, type: "triangle", duration: 0.12, gain: 0.45 });
        this.playTone({ freq: 990, type: "triangle", duration: 0.22, gain: 0.5, delay: 0.08 });
        break;

      // --- ZOMBIE & HORROR CUES (From Playtest Notes) ---
      case "zombie_shamble":
        // # NOTE: Two soft dragging footstep scrapes
        this.playNoise({ duration: 0.12, filterType: "bandpass", filterFreq: 500, gain: 0.25 });
        this.playNoise({ duration: 0.16, filterType: "bandpass", filterFreq: 420, gain: 0.28, delay: 0.18 });
        break;

      case "zombie_groan":
        this.playTone({ freq: 115, endFreq: 72, type: "sawtooth", duration: 0.45, gain: 0.35 });
        break;

      case "zombie_bite":
        this.playNoise({ duration: 0.14, filterType: "bandpass", filterFreq: 1100, gain: 0.65 });
        this.playTone({ freq: 190, endFreq: 65, type: "sawtooth", duration: 0.16, gain: 0.55 });
        break;

      case "scream":
        // # NOTE: High-tension panic / wound cry
        this.playTone({ freq: 620, endFreq: 340, type: "sawtooth", duration: 0.32, gain: 0.45 });
        break;

      // --- ENVIRONMENT & TACTICAL CALLOUT STINGERS (From Playtest Notes) ---
      case "clutter":
        // # NOTE: Rattling cans/boxes when searching or knocking into clutter
        this.playNoise({ duration: 0.07, filterType: "highpass", filterFreq: 2200, gain: 0.35 });
        this.playTone({ freq: 520, endFreq: 310, type: "square", duration: 0.08, gain: 0.25, delay: 0.05 });
        break;

      case "get_off_me":
        // # NOTE: Urgent two-hit shove stinger for Attack of Opportunity / breaking grapple
        this.playTone({ freq: 330, endFreq: 490, type: "sawtooth", duration: 0.12, gain: 0.55 });
        this.playTone({ freq: 490, endFreq: 220, type: "square", duration: 0.18, gain: 0.55, delay: 0.11 });
        break;

      case "stamina_shrug":
        // # NOTE: "Is that the best you can do?!" confident brass/synth shrug when Stamina absorbs a hit with 0 Wounds
        this.playTone({ freq: 392, type: "triangle", duration: 0.1, gain: 0.4 });
        this.playTone({ freq: 523, type: "triangle", duration: 0.18, gain: 0.45, delay: 0.1 });
        break;

      // --- UI & PROGRESSION ---
      case "momentum_gain":
        this.playTone({ freq: 523, type: "sine", duration: 0.12, gain: 0.4 });
        this.playTone({ freq: 784, type: "sine", duration: 0.2, gain: 0.45, delay: 0.09 });
        break;

      case "card_play":
        this.playNoise({ duration: 0.06, filterType: "bandpass", filterFreq: 2500, gain: 0.3 });
        break;

      default:
        console.warn("Unknown SFX:", sfxName);
    }
  },

  // ==========================================================================
  // # NOTE: 4. PER-LEVEL & SAFE ROOM BACKGROUND MUSIC LOOP
  // Call SoundBank.startMusic('diner'), SoundBank.startMusic('warehouse'), or
  // SoundBank.startMusic('saferoom') when switching scenes!
  // ==========================================================================
  startMusic(trackName) {
    if (this.currentTrack === trackName && this.musicTimer) return;
    this.stopMusic();
    this.currentTrack = trackName;
    if (this.isMuted) return;

    // # NOTE: Each track is a simple 8-note bassline pattern (frequencies in Hz) + tempo (ms)
    const tracks = {
      diner: {
        tempoMs: 420,
        wave: "triangle",
        notes: [110, 110, 130.8, 110, 146.8, 130.8, 98, 110] // Tense mid-tempo pulse
      },
      warehouse: {
        tempoMs: 340,
        wave: "sawtooth",
        notes: [82.4, 82.4, 98, 87.3, 82.4, 110, 98, 73.4] // Darker, faster industrial dread
      },
      saferoom: {
        tempoMs: 650,
        wave: "sine",
        notes: [196, 246.9, 293.7, 246.9, 174.6, 220, 261.6, 220] // Calm, reflective Safe Room breather
      }
    };

    const chosen = tracks[trackName] || tracks.diner;
    let step = 0;

    this.musicTimer = setInterval(() => {
      if (this.isMuted) return;
      const noteFreq = chosen.notes[step % chosen.notes.length];
      this.playTone({
        freq: noteFreq,
        type: chosen.wave,
        duration: (chosen.tempoMs / 1000) * 0.85,
        gain: 0.14 // # NOTE: Kept low so SFX always stand out clearly over the music
      });
      step++;
    }, chosen.tempoMs);
  },

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.currentTrack = null;
  }
};
