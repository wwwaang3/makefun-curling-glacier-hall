export class CurlingAudio {
  constructor() {
    this.ctx = null; this.muted = false; this.rumbleGain = null; this.sweepGain = null; this.initialized = false;
  }

  unlock() {
    if (this.initialized || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.initialized = true;
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 2, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      const rSrc = this.ctx.createBufferSource();
      rSrc.buffer = buf; rSrc.loop = true;
      const rF = this.ctx.createBiquadFilter();
      rF.type = 'lowpass'; rF.frequency.value = 185;
      this.rumbleGain = this.ctx.createGain(); this.rumbleGain.gain.value = 0;
      rSrc.connect(rF).connect(this.rumbleGain).connect(this.ctx.destination); rSrc.start();

      const sSrc = this.ctx.createBufferSource();
      sSrc.buffer = buf; sSrc.loop = true;
      const sF = this.ctx.createBiquadFilter();
      sF.type = 'bandpass'; sF.frequency.value = 1650; sF.Q.value = 1.6;
      this.sweepGain = this.ctx.createGain(); this.sweepGain.gain.value = 0;
      sSrc.connect(sF).connect(this.sweepGain).connect(this.ctx.destination); sSrc.start();
    } catch { this.initialized = false; }
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx) return;
    this.rumbleGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    this.sweepGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
  }

  updateSlide(speed, sweeping) {
    if (!this.ctx || !this.rumbleGain || !this.sweepGain) return;
    if (this.ctx.state === 'suspended' && !this.muted) this.ctx.resume().catch(() => {});
    const now = this.ctx.currentTime;
    if (this.muted || speed < 0.08) {
      this.rumbleGain.gain.setTargetAtTime(0, now, 0.08);
      this.sweepGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }
    this.rumbleGain.gain.setTargetAtTime(Math.min(0.11, speed * 0.015), now, 0.06);
    this.sweepGain.gain.setTargetAtTime(sweeping ? 0.095 : 0, now, 0.04);
  }

  playTone(freqStart, freqEnd, dur, vol, type = 'sine', delay = 0) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.07);
  }

  playGraniteClack(impact) {
    const vol = Math.min(0.45, Math.max(0.06, impact * 0.075));
    for (const f of [520, 1140, 1980]) this.playTone(f, f * 0.72, 0.09, vol * (f === 520 ? 0.8 : 0.4), 'triangle');
  }
  playRelease() { this.playTone(160, 95, 0.18, 0.08, 'sine'); }
  playFgzAlert() { this.playTone(392, 311, 0.16, 0.07, 'triangle', 0); this.playTone(311, 261, 0.22, 0.07, 'triangle', 0.11); }
  playEndChime() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.playTone(f, f, 0.65, 0.06, 'sine', i * 0.08)); }
}
