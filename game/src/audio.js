export class CurlingAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rumbleGain = null;
    this.sweepGain = null;
    this.initialized = false;
  }

  unlock() {
    if (this.initialized || this.muted) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.initialized = true;

      // Short procedural noise buffer shared by pebbled ice rumble and broom scrub.
      const sampleRate = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, sampleRate * 2, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Low rumble loop simulating granite sliding across pebbled ice.
      const rumbleSrc = this.ctx.createBufferSource();
      rumbleSrc.buffer = buffer;
      rumbleSrc.loop = true;
      const rumbleFilter = this.ctx.createBiquadFilter();
      rumbleFilter.type = 'lowpass';
      rumbleFilter.frequency.value = 185;
      this.rumbleGain = this.ctx.createGain();
      this.rumbleGain.gain.value = 0;
      rumbleSrc.connect(rumbleFilter).connect(this.rumbleGain).connect(this.ctx.destination);
      rumbleSrc.start();

      // Bandpass hiss loop for active curling broom sweeping.
      const sweepSrc = this.ctx.createBufferSource();
      sweepSrc.buffer = buffer;
      sweepSrc.loop = true;
      const sweepFilter = this.ctx.createBiquadFilter();
      sweepFilter.type = 'bandpass';
      sweepFilter.frequency.value = 1650;
      sweepFilter.Q.value = 1.6;
      this.sweepGain = this.ctx.createGain();
      this.sweepGain.gain.value = 0;
      sweepSrc.connect(sweepFilter).connect(this.sweepGain).connect(this.ctx.destination);
      sweepSrc.start();
    } catch {
      this.initialized = false;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.rumbleGain && this.ctx) {
      this.rumbleGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
    if (this.sweepGain && this.ctx) {
      this.sweepGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  }

  updateSlide(speed, sweeping) {
    if (!this.ctx || !this.rumbleGain || !this.sweepGain) return;
    if (this.ctx.state === 'suspended' && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    if (this.muted || speed < 0.08) {
      this.rumbleGain.gain.setTargetAtTime(0, now, 0.08);
      this.sweepGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }
    const rumbleLevel = Math.min(0.11, speed * 0.015);
    this.rumbleGain.gain.setTargetAtTime(rumbleLevel, now, 0.06);
    this.sweepGain.gain.setTargetAtTime(sweeping ? 0.095 : 0, now, 0.04);
  }

  playGraniteClack(impactSpeed) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.45, Math.max(0.06, impactSpeed * 0.075));

    // Twin inharmonic stone resonances reproduce authentic hollow granite clack.
    for (const freq of [520, 1140, 1980]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.09);
      gain.gain.setValueAtTime(vol * (freq === 520 ? 0.8 : 0.4), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  }

  playRelease() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playEndChime() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.65);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.7);
    });
  }
}
