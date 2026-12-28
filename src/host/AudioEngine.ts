import type { CubeGraphicsTheme } from "../protocol.js";

export class CubeAudioEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  playButton(): void {
    this.playTone(460, 620, 0.09, "triangle", 0.09);
  }

  playGoalLock(): void {
    this.playTone(523.25, 523.25, 0.14, "sine", 0.1);
    this.playTone(659.25, 659.25, 0.18, "sine", 0.08, 0.06);
  }

  playPing(): void {
    this.playTone(880, 1320, 0.16, "sine", 0.09);
  }

  playDeath(theme: CubeGraphicsTheme = "marshmallow"): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const pitchJitter = 0.9 + Math.random() * 0.22;
    const isMallow = theme === "marshmallow";

    // Vocal formant scream ("Wiii-AAAH!")
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const voiceMix = ctx.createGain();

    if (isMallow) {
      oscA.type = "sawtooth";
      oscB.type = "triangle";
      oscA.frequency.setValueAtTime(540 * pitchJitter, t0);
      oscA.frequency.exponentialRampToValueAtTime(820 * pitchJitter, t0 + 0.055);
      oscA.frequency.exponentialRampToValueAtTime(760 * pitchJitter, t0 + 0.13);
      oscA.frequency.exponentialRampToValueAtTime(220 * pitchJitter, t0 + 0.42);
      oscB.frequency.setValueAtTime(1080 * pitchJitter, t0);
      oscB.frequency.exponentialRampToValueAtTime(1640 * pitchJitter, t0 + 0.055);
      oscB.frequency.exponentialRampToValueAtTime(440 * pitchJitter, t0 + 0.42);
      lfo.frequency.setValueAtTime(19, t0);
      lfoGain.gain.setValueAtTime(22, t0);
    } else {
      oscA.type = "sawtooth";
      oscB.type = "square";
      oscA.frequency.setValueAtTime(340 * pitchJitter, t0);
      oscA.frequency.exponentialRampToValueAtTime(520 * pitchJitter, t0 + 0.05);
      oscA.frequency.exponentialRampToValueAtTime(480 * pitchJitter, t0 + 0.12);
      oscA.frequency.exponentialRampToValueAtTime(105 * pitchJitter, t0 + 0.46);
      oscB.frequency.setValueAtTime(170 * pitchJitter, t0);
      oscB.frequency.exponentialRampToValueAtTime(260 * pitchJitter, t0 + 0.05);
      oscB.frequency.exponentialRampToValueAtTime(54 * pitchJitter, t0 + 0.46);
      lfo.frequency.setValueAtTime(24, t0);
      lfoGain.gain.setValueAtTime(26, t0);
    }

    lfo.connect(lfoGain);
    lfoGain.connect(oscA.frequency);
    lfoGain.connect(oscB.frequency);

    const f1 = ctx.createBiquadFilter();
    f1.type = "bandpass";
    f1.Q.setValueAtTime(isMallow ? 4.2 : 4.0, t0);
    f1.frequency.setValueAtTime(isMallow ? 860 : 720, t0);
    f1.frequency.exponentialRampToValueAtTime(isMallow ? 520 : 360, t0 + 0.4);

    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass";
    f2.Q.setValueAtTime(isMallow ? 5.8 : 5.5, t0);
    f2.frequency.setValueAtTime(isMallow ? 2200 : 1700, t0);
    f2.frequency.exponentialRampToValueAtTime(isMallow ? 1350 : 920, t0 + 0.4);

    voiceMix.gain.setValueAtTime(0.0001, t0);
    voiceMix.gain.linearRampToValueAtTime(isMallow ? 0.22 : 0.2, t0 + 0.03);
    voiceMix.gain.setValueAtTime(isMallow ? 0.19 : 0.17, t0 + 0.16);
    voiceMix.gain.exponentialRampToValueAtTime(0.0001, t0 + (isMallow ? 0.44 : 0.48));

    oscA.connect(f1);
    oscA.connect(f2);
    oscB.connect(f1);
    f1.connect(voiceMix);
    f2.connect(voiceMix);
    voiceMix.connect(ctx.destination);

    oscA.start(t0);
    oscB.start(t0);
    lfo.start(t0);
    const stopAt = t0 + 0.5;
    oscA.stop(stopAt);
    oscB.stop(stopAt);
    lfo.stop(stopAt);

    // Crisp shatter / marshmallow poof noise burst
    const bufLen = Math.floor(ctx.sampleRate * 0.24);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = isMallow ? "bandpass" : "highpass";
    nFilter.frequency.setValueAtTime(isMallow ? 920 : 1500, t0);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(isMallow ? 0.11 : 0.13, t0);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(t0);
    noise.stop(t0 + 0.25);
  }

  playReset(): void {
    this.playTone(390, 260, 0.14, "triangle", 0.07);
    this.playTone(520, 390, 0.14, "triangle", 0.06, 0.08);
  }

  playTeleport(): void {
    this.playTone(420, 1280, 0.18, "sine", 0.1);
    this.playTone(840, 620, 0.16, "triangle", 0.07, 0.06);
  }

  playLevelClear(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.28, "triangle", 0.11, i * 0.085);
    });
  }

  playCrumble(): void {
    this.playTone(190, 68, 0.22, "sawtooth", 0.09);
    this.playTone(120, 48, 0.26, "triangle", 0.07, 0.04);
  }

  playBridgeLock(): void {
    this.playTone(280, 420, 0.12, "triangle", 0.1);
    this.playTone(560, 560, 0.16, "sine", 0.08, 0.07);
  }

  playMineArm(): void {
    this.playTone(980, 1220, 0.09, "square", 0.055);
    this.playTone(1220, 980, 0.09, "square", 0.045, 0.1);
  }

  playExplosion(): void {
    this.playTone(150, 34, 0.48, "sawtooth", 0.16);
    this.playTone(96, 28, 0.56, "square", 0.11, 0.02);
    this.playTone(420, 75, 0.24, "triangle", 0.08, 0.01);
  }

  dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}
