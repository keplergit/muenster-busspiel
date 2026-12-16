class BusAudio {
  constructor() {
    this.ctx = null;
    this.engineStarted = false;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.rollGain = null;
    this.lastSpeechAt = 0;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _ensureEngineNodes() {
    if (this.engineStarted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    try {
      // Main drive oscillators (E-Bus inverter whine OR warm diesel bus hum)
      this.engineOsc1 = ctx.createOscillator();
      this.engineOsc2 = ctx.createOscillator();
      this.engineFilter = ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 320;

      this.engineGain = ctx.createGain();
      this.engineGain.gain.value = 0.0001;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(ctx.destination);

      this.engineOsc1.start();
      this.engineOsc2.start();

      // Tire / road rolling noise
      const bufLen = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const rollFilter = ctx.createBiquadFilter();
      rollFilter.type = 'bandpass';
      rollFilter.frequency.value = 220;
      rollFilter.Q.value = 0.8;

      this.rollGain = ctx.createGain();
      this.rollGain.gain.value = 0.0001;

      noise.connect(rollFilter);
      rollFilter.connect(this.rollGain);
      this.rollGain.connect(ctx.destination);
      noise.start();

      this.engineStarted = true;
    } catch {
      // Ignore if audio locked
    }
  }

  /**
   * Continuously updates realistic driving audio (E-Bus whine vs. Diesel hum + road roll)
   */
  updateEngine(speedMs, isElectric, active) {
    if (!active) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
        this.rollGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      return;
    }

    if (speedMs > 0.15) this._ensureEngineNodes();
    if (!this.engineStarted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const norm = Math.min(1, speedMs / 14);

    if (isElectric) {
      // Authentic eCitaro electric inverter hum + soft harmonic
      this.engineOsc1.type = 'sine';
      this.engineOsc2.type = 'triangle';
      const baseFreq = 115 + norm * 310;
      this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(420 + norm * 900, now, 0.08);
      const vol = speedMs > 0.1 ? 0.018 + norm * 0.032 : 0.0001;
      this.engineGain.gain.setTargetAtTime(vol, now, 0.08);
    } else {
      // Warm diesel / hybrid city bus engine with gentle gear-shift feel
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc2.type = 'triangle';
      const gearMod = norm > 0.55 ? (norm - 0.55) * 1.45 + 0.35 : norm * 1.3;
      const baseFreq = 46 + gearMod * 58;
      this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.07);
      this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.07);
      this.engineFilter.frequency.setTargetAtTime(175 + norm * 240, now, 0.08);
      const vol = speedMs > 0.05 ? 0.032 + norm * 0.038 : 0.012; // Gentle idle rumble!
      this.engineGain.gain.setTargetAtTime(vol, now, 0.1);
    }

    // Road rolling noise proportional to speed
    const rollVol = speedMs > 0.3 ? norm * 0.025 : 0.0001;
    this.rollGain.gain.setTargetAtTime(rollVol, now, 0.1);
  }

  tone(freq, dur, type = 'sine', vol = 0.11, delay = 0) {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {
      // Ignore
    }
  }

  /**
   * Realistic warm dual-tone city bus horn (low-pass filtered brassy air-horn chord)
   */
  honk() {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dur = 0.48;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1150, now);
      filter.Q.value = 1.6;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, now);
      master.gain.linearRampToValueAtTime(0.16, now + 0.035);
      master.gain.setValueAtTime(0.15, now + dur - 0.1);
      master.gain.exponentialRampToValueAtTime(0.001, now + dur);

      filter.connect(master);
      master.connect(ctx.destination);

      // Authentic European bus dual-horn interval (~D#4 & F#4 / minor third + sub)
      const freqs = [311.1, 392.0, 155.5];
      const types = ['sawtooth', 'sawtooth', 'triangle'];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = types[idx];
        osc.frequency.setValueAtTime(f * 0.985, now);
        osc.frequency.linearRampToValueAtTime(f, now + 0.04);
        const g = ctx.createGain();
        g.gain.value = idx === 2 ? 0.35 : 0.55;
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      });
    } catch {
      // Ignore
    }
  }

  doorHiss() {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const dur = 0.45;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.3);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2100, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(950, ctx.currentTime + dur);
      const gain = ctx.createGain();
      gain.gain.value = 0.1;
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch {
      // Ignore
    }
  }

  brakeAirRelease() {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const dur = 0.22;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 2600;
      const g = ctx.createGain();
      g.gain.value = 0.045;
      src.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      src.start();
    } catch {
      // Ignore
    }
  }

  stopDing() {
    this.tone(880, 0.3, 'sine', 0.12, 0);
  }

  blinkerClick() {
    this.tone(780, 0.028, 'triangle', 0.045, 0);
  }

  switchClick() {
    this.tone(540, 0.055, 'sine', 0.055, 0);
  }

  errorBeep() {
    this.tone(220, 0.16, 'triangle', 0.08, 0);
  }

  /**
   * Cute kid-friendly flush sound for the driver's little toilet break
   */
  toiletFlush() {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const dur = 0.7;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const env = Math.sin((i / data.length) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1400, ctx.currentTime);
      f.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + dur);
      const g = ctx.createGain();
      g.gain.value = 0.09;
      src.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      src.start();
    } catch {
      // Ignore
    }
  }

  /**
   * Cute slurp/sip sound for the driver's cocoa/coffee break
   */
  drinkSip() {
    this.tone(420, 0.12, 'sine', 0.07, 0);
    this.tone(620, 0.14, 'sine', 0.07, 0.1);
    this.tone(520, 0.16, 'sine', 0.06, 0.25);
  }

  /**
   * Authentic German two-tone Martinshorn ("Ta-tü-ta-ta!") for Fire / Ambulance / Police
   */
  playSiren(kind = 'fire') {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const fLow = kind === 'police' ? 466.16 : 440.0; // Bb4 / A4
      const fHigh = kind === 'police' ? 622.25 : 587.33; // Eb5 / D5

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1450;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.08);
      gain.gain.setValueAtTime(0.085, now + 1.55);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      // 4-step Ta-tü-ta-ta cadence
      osc.frequency.setValueAtTime(fLow, now);
      osc.frequency.setValueAtTime(fHigh, now + 0.42);
      osc.frequency.setValueAtTime(fLow, now + 0.86);
      osc.frequency.setValueAtTime(fHigh, now + 1.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.9);
    } catch {
      // Ignore
    }
  }

  /**
   * Speaks any German game message aloud (kid-friendly, no reading required!)
   */
  speak(text, withChime = false) {
    if (!text) return;
    if (withChime) {
      this.tone(523.25, 0.15, 'sine', 0.11, 0);
      this.tone(659.25, 0.24, 'sine', 0.11, 0.14);
    }

    // Clean emojis so TTS reads smoothly
    const clean = String(text)
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return;

    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = 'de-DE';
        utter.rate = 0.94;
        utter.pitch = 1.03;
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // Ignore TTS errors
    }
  }

  announceStop(stopName, lineNum) {
    this.speak(`Linie ${lineNum}. Nächster Halt: ${stopName}.`, true);
  }
}

export const audio = new BusAudio();
