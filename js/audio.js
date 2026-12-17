// Web Audio API Synthesizer with Custom File Hooks in assets/audio/
window.NM_AUDIO = {
  ctx: null,
  enabled: true,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
  },
  playTone(freq, dur, type = "square", vol = 0.08) {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = vol;
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    osc.stop(this.ctx.currentTime + dur);
  },
  hit() { this.playTone(140, 0.12, "sawtooth", 0.1); },
  shoot() { this.playTone(280, 0.08, "square", 0.12); this.playTone(90, 0.16, "sawtooth", 0.1); },
  loot() { this.playTone(520, 0.1, "triangle", 0.08); setTimeout(() => this.playTone(760, 0.15, "triangle", 0.08), 80); },
  alert() { this.playTone(200, 0.25, "sawtooth", 0.09); }
};