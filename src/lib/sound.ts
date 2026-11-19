/**
 * Procedural & Howler-backed Sound Engine for Olympia 3D
 * Generates gameshow sound effects with Web Audio API synthesis (zero network latency, no 404 errors)
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private isPaused: boolean = false;
  private volume: number = 0.7;
  private bgmOscillators: OscillatorNode[] = [];
  private bgmGain: GainNode | null = null;
  private isBgmPlaying: boolean = false;

  private initCtx() {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended" && !this.isPaused) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public pauseAll() {
    this.isPaused = true;
    if (this.ctx && this.ctx.state === "running") {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resumeAll() {
    this.isPaused = false;
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  public getIsPaused() {
    return this.isPaused;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.bgmGain) {
      this.bgmGain.gain.value = muted ? 0 : this.volume * 0.15;
    }
  }

  public getMuted() {
    return this.isMuted;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.bgmGain && !this.isMuted) {
      this.bgmGain.gain.value = this.volume * 0.15;
    }
  }

  public getVolume() {
    return this.volume;
  }

  /**
   * Play button click / UI interaction
   */
  public playClick() {
    if (this.isMuted || this.isPaused) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(this.volume * 0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      // ignore
    }
  }

  /**
   * Countdown tick
   */
  public playTick(isUrgent = false) {
    if (this.isMuted || this.isPaused) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = isUrgent ? "sawtooth" : "sine";
      osc.frequency.setValueAtTime(isUrgent ? 880 : 440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(isUrgent ? 1100 : 350, ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(this.volume * (isUrgent ? 0.25 : 0.15), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {
      // ignore
    }
  }

  /**
   * Correct Answer Chime
   */
  public playCorrect() {
    if (this.isMuted || this.isPaused) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    try {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 arpeggio
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);

        const startTime = ctx.currentTime + idx * 0.08;
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(this.volume * 0.3, startTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.4);
      });
    } catch {
      // ignore
    }
  }

  /**
   * Wrong Answer Buzzer
   */
  public playWrong() {
    if (this.isMuted || this.isPaused) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    try {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = "sawtooth";
      osc2.type = "square";

      osc1.frequency.setValueAtTime(130, ctx.currentTime);
      osc2.frequency.setValueAtTime(138.59, ctx.currentTime); // Dissonant minor second

      gain.gain.setValueAtTime(this.volume * 0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 0.4);
      osc2.stop(ctx.currentTime + 0.4);
    } catch {
      // ignore
    }
  }

  /**
   * Contestant Buzzer Press (Chuông Giành Quyền Trả Lời)
   */
  public playBuzzer() {
    if (this.isMuted || this.isPaused) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(1600, ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(this.volume * 0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // ignore
    }
  }

  /**
   * Stage Transition Whoosh / Swish
   */
  public playTransition() {
    if (this.isMuted || this.isPaused) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(180, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(720, ctx.currentTime + 0.25);
      osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.5);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(this.volume * 0.3, ctx.currentTime + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {
      // ignore
    }
  }

  /**
   * Victory Fanfare (Vinh quang đỉnh Olympia)
   */
  public playVictory() {
    if (this.isMuted || this.isPaused) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    try {
      // Majestic trumpet fanfare chords: C - E - G - C - G - C
      const chords = [
        { f: 523.25, time: 0.0, dur: 0.2 },
        { f: 659.25, time: 0.2, dur: 0.2 },
        { f: 783.99, time: 0.4, dur: 0.25 },
        { f: 1046.5, time: 0.7, dur: 0.8 },
      ];

      chords.forEach((note) => {
        const osc = ctx.createOscillator();
        const oscHarmonic = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sawtooth";
        oscHarmonic.type = "triangle";

        const startTime = ctx.currentTime + note.time;
        osc.frequency.setValueAtTime(note.f, startTime);
        oscHarmonic.frequency.setValueAtTime(note.f * 2, startTime);

        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(this.volume * 0.25, startTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + note.dur);

        osc.connect(gain);
        oscHarmonic.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        oscHarmonic.start(startTime);
        osc.stop(startTime + note.dur);
        oscHarmonic.stop(startTime + note.dur);
      });
    } catch {
      // ignore
    }
  }

  /**
   * Ambient Olympia BGM synth beat
   */
  public toggleBGM() {
    if (this.isBgmPlaying) {
      this.stopBGM();
    } else {
      this.startBGM();
    }
  }

  public startBGM() {
    if (this.isBgmPlaying || this.isPaused) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    try {
      this.bgmGain = ctx.createGain();
      this.bgmGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume * 0.08, ctx.currentTime);
      this.bgmGain.connect(ctx.destination);

      // Low hypnotic ambient drone chord (F# & C#)
      const f1 = ctx.createOscillator();
      const f2 = ctx.createOscillator();
      f1.type = "sine";
      f2.type = "sine";
      f1.frequency.setValueAtTime(146.83, ctx.currentTime); // D3
      f2.frequency.setValueAtTime(220.0, ctx.currentTime); // A3

      f1.connect(this.bgmGain);
      f2.connect(this.bgmGain);
      f1.start();
      f2.start();

      this.bgmOscillators = [f1, f2];
      this.isBgmPlaying = true;
    } catch {
      // ignore
    }
  }

  public stopBGM() {
    try {
      this.bgmOscillators.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {}
      });
      this.bgmOscillators = [];
      this.isBgmPlaying = false;
    } catch {
      // ignore
    }
  }

  public getBgmPlaying() {
    return this.isBgmPlaying;
  }
}

export const sound = new SoundEngine();

