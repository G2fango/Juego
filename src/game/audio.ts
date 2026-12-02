type OscType = OscillatorType;

interface ThemeTrack {
  stepMs: number;
  leadType: OscType;
  bassType: OscType;
  // MIDI-like semitone offsets relative to root; null = rest
  lead: Array<number | null>;
  bass: Array<number | null>;
  arp: Array<number | null>;
  rootHz: number;
}

// Original heroic fantasy adventure themes inspired by classic 16-bit Zelda (Overworld, Woods/Temple, Fire Dungeon, Gerudo Storm, Dark Organ Boss)
const ZELDA_STYLE_THEMES: ThemeTrack[] = [
  // Nivel 1: Heroic Overworld March (bright, adventurous brass & harp)
  {
    rootHz: 220, // A3
    stepMs: 145,
    leadType: 'sawtooth',
    bassType: 'triangle',
    lead: [
      0, null, 7, 7, 9, 11, 12, null,
      12, null, 14, 12, 11, 9, 7, null,
      5, null, 7, 9, 11, 9, 7, 5,
      7, null, 4, 7, 12, 11, 9, null,
    ],
    bass: [
      -12, -12, -5, -12, -12, -5, -12, -5,
      -8, -8, -1, -8, -10, -10, -3, -10,
      -7, -7, 0, -7, -5, -5, 2, -5,
      -12, -12, -5, -12, -5, -12, -5, null,
    ],
    arp: [
      0, 4, 7, 12, 7, 4, 0, 4,
      4, 7, 12, 16, 12, 7, 4, 7,
      5, 9, 12, 17, 12, 9, 5, 9,
      7, 11, 14, 19, 14, 11, 7, 11,
    ],
  },
  // Nivel 2: Mystical Temple & Fairy Lute Waltz (mysterious Dorian flute + harp)
  {
    rootHz: 246.94, // B3
    stepMs: 155,
    leadType: 'triangle',
    bassType: 'triangle',
    lead: [
      0, 3, 7, null, 10, 9, 7, null,
      5, 7, 9, null, 7, 5, 3, null,
      2, 3, 7, 10, 12, null, 10, 7,
      9, null, 7, 5, 3, 2, 0, null,
    ],
    bass: [
      -12, null, -5, -12, null, -5, -12, null,
      -7, null, 0, -7, null, 0, -7, null,
      -10, null, -3, -10, null, -3, -10, null,
      -5, null, 2, -5, -7, null, -12, null,
    ],
    arp: [
      0, 7, 12, 15, 12, 7, 0, 7,
      5, 9, 12, 17, 12, 9, 5, 9,
      2, 7, 10, 14, 10, 7, 2, 7,
      -5, 2, 7, 11, 7, 2, -5, 2,
    ],
  },
  // Nivel 3: Fire Mountain Heroic Quest (intense harmonic minor & driving timpani)
  {
    rootHz: 196.0, // G3
    stepMs: 132,
    leadType: 'sawtooth',
    bassType: 'triangle',
    lead: [
      0, null, 3, 7, 6, 7, 11, null,
      12, null, 11, 7, 6, 3, 0, null,
      5, 7, 8, null, 11, 8, 7, 5,
      6, null, 7, 11, 12, null, 15, null,
    ],
    bass: [
      -12, -12, -12, -5, -12, -12, -5, -12,
      -8, -8, -8, -1, -12, -12, -5, -12,
      -7, -7, -7, 0, -7, -7, 0, -7,
      -6, -6, -5, -5, -12, -12, -5, -12,
    ],
    arp: [
      0, 3, 7, 12, 7, 3, 0, 3,
      0, 3, 7, 12, 11, 7, 3, 0,
      5, 8, 12, 17, 12, 8, 5, 8,
      2, 6, 11, 14, 11, 6, 2, 6,
    ],
  },
  // Nivel 4: Desert Storm Caravan (syncopated Phrygian-Spanish adventure theme)
  {
    rootHz: 185.0, // F#3
    stepMs: 138,
    leadType: 'square',
    bassType: 'triangle',
    lead: [
      0, 1, 4, 7, null, 5, 4, 1,
      0, null, 4, 7, 8, 7, 5, 4,
      5, 7, 8, 12, null, 10, 8, 7,
      5, 4, 1, null, 4, 1, 0, null,
    ],
    bass: [
      -12, null, -5, -12, -12, null, -5, -12,
      -11, null, -4, -11, -11, null, -4, -11,
      -7, null, 0, -7, -7, null, 0, -7,
      -8, null, -1, -8, -12, null, -5, -12,
    ],
    arp: [
      0, 4, 7, 12, 16, 12, 7, 4,
      1, 5, 8, 13, 17, 13, 8, 5,
      5, 8, 12, 17, 20, 17, 12, 8,
      1, 4, 7, 13, 16, 13, 7, 4,
    ],
  },
  // Nivel 5 / Tema Aurora: Crystal Ice Ballad (shimmering Lydian flute & bell harp)
  {
    rootHz: 261.63, // C4
    stepMs: 148,
    leadType: 'triangle',
    bassType: 'triangle',
    lead: [
      0, null, 4, 7, 11, null, 12, 11,
      9, null, 7, 6, 7, null, 4, null,
      2, 4, 6, 9, 12, null, 11, 9,
      7, null, 6, 4, 2, null, 0, null,
    ],
    bass: [
      -12, null, -5, -12, null, -5, -12, -5,
      -8, null, -1, -8, null, -1, -8, -1,
      -10, null, -3, -10, null, -3, -10, -3,
      -5, null, 2, -5, -7, null, -12, null,
    ],
    arp: [
      0, 4, 7, 11, 14, 11, 7, 4,
      2, 6, 9, 14, 18, 14, 9, 6,
      4, 7, 11, 16, 19, 16, 11, 7,
      0, 7, 11, 16, 12, 7, 4, 0,
    ],
  },
  // Nivel 6 / Tema Santuario: Clockwork & Golden Temple March
  {
    rootHz: 233.08, // Bb3
    stepMs: 136,
    leadType: 'sawtooth',
    bassType: 'triangle',
    lead: [
      0, 2, 3, 7, null, 10, 7, 5,
      3, null, 5, 7, 8, 7, 5, 3,
      7, null, 10, 12, 14, null, 12, 10,
      8, 7, 5, 3, 2, null, 0, null,
    ],
    bass: [
      -12, -12, -5, -12, -12, -5, -12, -5,
      -9, -9, -2, -9, -9, -2, -9, -2,
      -7, -7, 0, -7, -5, -5, 2, -5,
      -12, -12, -5, -12, -5, -12, -5, null,
    ],
    arp: [
      0, 3, 7, 12, 15, 12, 7, 3,
      3, 7, 10, 15, 19, 15, 10, 7,
      5, 8, 12, 17, 20, 17, 12, 8,
      2, 7, 10, 14, 10, 7, 2, 7,
    ],
  },
  // Jefe Final: Dark Titan Boss Organ & Heroic Counter-Melody
  {
    rootHz: 164.81, // E3
    stepMs: 135,
    leadType: 'sawtooth',
    bassType: 'sawtooth',
    lead: [
      0, null, 1, null, 4, 7, 8, null,
      7, 4, 1, 0, -1, null, 0, null,
      12, null, 11, 8, 7, null, 8, 11,
      12, 13, 16, 12, 11, 8, 7, null,
    ],
    bass: [
      -12, -12, -12, -12, -11, -11, -8, -8,
      -12, -12, -5, -12, -13, -13, -12, -12,
      -4, -4, -5, -5, -8, -8, -5, -5,
      -12, -12, -8, -8, -5, -5, -12, -12,
    ],
    arp: [
      0, 7, 12, 15, 12, 7, 0, 7,
      1, 8, 13, 16, 13, 8, 1, 8,
      4, 7, 11, 16, 11, 7, 4, 7,
      0, 7, 11, 15, 19, 15, 11, 7,
    ],
  },
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: BiquadFilterNode | null = null;
  private musicGain: GainNode | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private step = 0;
  private currentLevel = 0;
  private playingMusic = false;
  private voiceEnabled = true;
  private voiceCadenceTimers: number[] = [];

  private voiceWavCache = new Map<string, ArrayBuffer>();
  private voiceInFlight = new Map<
    string,
    Promise<{ buffer: ArrayBuffer | null; error: string | null }>
  >();
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeVoiceNodes: AudioNode[] = [];
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private voiceRequestToken = 0;
  private voiceLoading = false;
  private voiceError: string | null = null;
  private onVoiceStateChange:
    | ((state: { loading: boolean; error: string | null }) => void)
    | null = null;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public setOnVoiceStateChange(
    cb: ((state: { loading: boolean; error: string | null }) => void) | null
  ): void {
    this.onVoiceStateChange = cb;
  }

  public getVoiceLoading(): boolean {
    return this.voiceLoading;
  }

  public getVoiceError(): string | null {
    return this.voiceError;
  }

  private setVoiceState(loading: boolean, error: string | null): void {
    if (this.voiceLoading === loading && this.voiceError === error) return;
    this.voiceLoading = loading;
    this.voiceError = error;
    this.onVoiceStateChange?.({ loading, error });
  }

  private ensureBuses(): void {
    if (!this.ctx) return;
    if (!this.sfxBus) {
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 1;
      this.sfxBus.connect(this.ctx.destination);
    }
    if (!this.musicGain) {
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 1;
      this.musicGain.connect(this.ctx.destination);
    }
    if (!this.musicBus) {
      this.musicBus = this.ctx.createBiquadFilter();
      this.musicBus.type = 'lowpass';
      this.musicBus.frequency.value = 2200;
      this.musicBus.connect(this.musicGain);
    }
  }

  private setMusicDucking(ducked: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const target = ducked ? 0.22 : 1.0;
    try {
      this.musicGain.gain.setTargetAtTime(
        target,
        this.ctx.currentTime,
        ducked ? 0.06 : 0.2
      );
    } catch {
      this.musicGain.gain.value = target;
    }
  }

  public unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.ensureBuses();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopVoice();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopVoice();
    }
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public beep(
    freq: number,
    duration: number,
    type: OscType = 'square',
    volume = 0.06,
    endFreqMultiplier = 1,
    delay = 0
  ): void {
    if (this.muted || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.ensureBuses();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const start = this.ctx.currentTime + delay;

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    if (endFreqMultiplier !== 1) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freq * endFreqMultiplier),
        start + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0006, start + duration);

    osc.connect(gain);
    gain.connect(this.sfxBus ?? this.ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private playFilteredVoice(
    freq: number,
    duration: number,
    type: OscType,
    volume: number
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    this.ensureBuses();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const start = this.ctx.currentTime;

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0006, start + duration);

    osc.connect(gain);
    gain.connect(this.musicBus ?? this.ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.025);
  }

  public startMusic(levelIndex: number): void {
    const bossIndex = ZELDA_STYLE_THEMES.length - 1;
    this.currentLevel =
      levelIndex >= 14 ? bossIndex : Math.max(0, levelIndex) % bossIndex;
    this.step = 0;
    this.stopMusic();
    this.playingMusic = true;

    const theme = ZELDA_STYLE_THEMES[this.currentLevel];
    this.musicTimer = window.setInterval(() => {
      if (!this.playingMusic || this.muted || !this.ctx || this.ctx.state !== 'running') return;

      const idx = this.step % theme.lead.length;
      const leadNote = theme.lead[idx];
      const bassNote = theme.bass[idx];
      const arpNote = theme.arp[idx];

      // Heroic Brass / Flute Lead with warm filtered tone
      if (leadNote !== null) {
        const freq = theme.rootHz * 2 ** (leadNote / 12);
        this.playFilteredVoice(freq, (theme.stepMs / 1000) * 1.35, theme.leadType, 0.032);
        // Subtle octave shimmer
        this.playFilteredVoice(freq * 2, (theme.stepMs / 1000) * 0.9, 'triangle', 0.014);
      }

      // Driving Adventure Bass / Timpani
      if (bassNote !== null) {
        const bassFreq = theme.rootHz * 2 ** (bassNote / 12);
        this.playFilteredVoice(bassFreq, (theme.stepMs / 1000) * 1.15, theme.bassType, 0.055);
      }

      // Fairy Harp Arpeggio
      if (arpNote !== null) {
        const arpFreq = theme.rootHz * 2 ** (arpNote / 12);
        this.playFilteredVoice(arpFreq, 0.14, 'triangle', 0.016);
      }

      // Crisp marching snare/tick on beats 2 & 4
      if (this.step % 4 === 2) {
        this.beep(980, 0.028, 'square', 0.008, 0.55);
      }

      this.step++;
    }, theme.stepMs);
  }

  public stopMusic(): void {
    this.playingMusic = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playJump(): void {
    this.beep(380, 0.13, 'triangle', 0.06, 1.85);
  }

  public playDoubleJump(): void {
    this.beep(520, 0.11, 'triangle', 0.055, 1.9);
    this.beep(780, 0.12, 'sine', 0.04, 1.45, 0.03);
  }

  public playDash(): void {
    this.beep(520, 0.1, 'triangle', 0.05, 1.5);
    this.beep(780, 0.09, 'sine', 0.04, 1.2, 0.02);
  }

  public playSlash(comboStep = 0): void {
    const baseFreq = comboStep === 2 ? 480 : comboStep === 1 ? 410 : 350;
    this.beep(baseFreq, comboStep === 2 ? 0.11 : 0.08, 'sawtooth', 0.045, 1.85);
    if (comboStep === 2) {
      this.beep(880, 0.12, 'triangle', 0.035, 1.35, 0.025);
    }
  }

  public playBowShoot(): void {
    this.beep(260, 0.07, 'triangle', 0.06, 0.65);
    this.beep(1040, 0.12, 'sine', 0.045, 1.45, 0.02);
  }

  public playSwordBeam(): void {
    this.beep(880, 0.14, 'triangle', 0.055, 1.5);
    this.beep(1320, 0.12, 'sine', 0.035, 1.25, 0.03);
  }

  public playHitEnemy(): void {
    this.beep(520, 0.08, 'square', 0.06, 0.55);
  }

  public playBlocked(): void {
    this.beep(880, 0.07, 'triangle', 0.06, 0.65);
    this.beep(420, 0.08, 'square', 0.04, 0.5, 0.03);
  }

  public playDefeatEnemy(): void {
    this.beep(640, 0.13, 'triangle', 0.065, 1.75);
    this.beep(880, 0.15, 'triangle', 0.05, 1.4, 0.05);
  }

  public playBossHit(): void {
    this.beep(210, 0.11, 'square', 0.07, 0.6);
  }

  public playHurt(): void {
    this.beep(165, 0.28, 'sawtooth', 0.085, 0.35);
  }

  public playShieldReady(): void {
    this.beep(587.33, 0.11, 'triangle', 0.06, 1.2);
    this.beep(880, 0.18, 'triangle', 0.065, 1.35, 0.08);
  }

  public playShieldBreak(): void {
    this.beep(360, 0.2, 'sawtooth', 0.07, 0.4);
  }

  public playHumor(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      this.beep(freq, 0.1, 'triangle', 0.06, 1, idx * 0.065);
    });
  }

  public playAllyZap(): void {
    this.beep(1180, 0.11, 'triangle', 0.04, 0.48);
  }

  public playPickup(): void {
    // Classic Zelda-style sparkling discovery chime
    [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
      this.beep(f, 0.11, 'triangle', 0.055, 1.05, i * 0.055);
    });
  }

  public playCheckpoint(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.beep(f, 0.16, 'triangle', 0.06, 1.1, i * 0.075);
    });
  }

  public playCrumble(): void {
    this.beep(150, 0.14, 'sawtooth', 0.04, 0.5);
  }

  public playLightning(): void {
    this.beep(920, 0.12, 'sawtooth', 0.05, 0.22);
  }

  public playLevelClear(): void {
    // Triumphant heroic fanfare
    const notes = [440, 554.37, 659.25, 880, 783.99, 880];
    notes.forEach((f, i) => {
      this.beep(f, i === notes.length - 1 ? 0.38 : 0.13, 'triangle', 0.065, 1.02, i * 0.1);
    });
  }

  public playGameOver(): void {
    [240, 200, 160, 110].forEach((f, i) => {
      this.beep(f, 0.22, 'sawtooth', 0.075, 0.85, i * 0.14);
    });
  }

  public playVictory(): void {
    const notes = [440, 554.37, 659.25, 880, 830.61, 880, 1108.73, 1318.51];
    notes.forEach((f, i) => {
      this.beep(f, i === notes.length - 1 ? 0.52 : 0.14, 'triangle', 0.07, 1, i * 0.11);
    });
  }

  public playPurchase(): void {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((f, i) => {
      this.beep(f, i === notes.length - 1 ? 0.22 : 0.09, 'triangle', 0.06, 1.04, i * 0.055);
    });
  }

  public playSlam(): void {
    this.beep(220, 0.22, 'sawtooth', 0.08, 0.28);
    this.beep(440, 0.16, 'triangle', 0.06, 0.55, 0.03);
  }

  public playFairyHeal(): void {
    [659.25, 880, 1174.66].forEach((f, i) => {
      this.beep(f, 0.14, 'sine', 0.055, 1.15, i * 0.055);
    });
  }

  public playFairyNova(): void {
    this.beep(987.77, 0.18, 'triangle', 0.065, 1.45);
    this.beep(523.25, 0.16, 'sine', 0.055, 0.75, 0.02);
  }

  public playBossBeam(): void {
    this.beep(180, 0.28, 'sawtooth', 0.075, 0.42);
    this.beep(740, 0.2, 'square', 0.04, 0.5, 0.04);
  }

  public playBossPhaseShift(phase: number): void {
    const base = phase >= 4 ? 260 : phase === 3 ? 210 : 170;
    [base, base * 1.25, base * 1.5, base * 2].forEach((f, i) => {
      this.beep(f, 0.2, 'sawtooth', 0.065, 0.88, i * 0.08);
    });
  }

  public playHeroTransform(): void {
    const fanfare = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
    fanfare.forEach((f, i) => {
      this.beep(f, i === fanfare.length - 1 ? 0.36 : 0.14, 'triangle', 0.065, 1.06, i * 0.055);
    });
    this.beep(196, 0.34, 'sawtooth', 0.06, 1.5, 0.02);
  }

  public playPhase2Slash(): void {
    this.beep(660, 0.11, 'triangle', 0.055, 1.6);
    this.beep(1320, 0.12, 'sine', 0.04, 1.25, 0.02);
  }

  public playVoidNova(): void {
    this.beep(140, 0.28, 'sawtooth', 0.075, 0.45);
    this.beep(440, 0.18, 'square', 0.04, 0.52, 0.03);
  }

  public playHeroShatter(): void {
    this.beep(320, 0.18, 'sawtooth', 0.085, 0.35);
    this.beep(210, 0.26, 'square', 0.07, 0.28, 0.04);
    this.beep(680, 0.12, 'triangle', 0.05, 0.4, 0.07);
  }

  public playHeroRevive(): void {
    const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((f, i) => {
      this.beep(f, i === notes.length - 1 ? 0.36 : 0.12, 'triangle', 0.068, 1.08, i * 0.05);
    });
    this.beep(293.66, 0.4, 'sine', 0.055, 1.5, 0.02);
  }

  public playDialogBlip(speaker: string): void {
    if (speaker === 'El Vacío') {
      this.beep(145, 0.09, 'sawtooth', 0.038, 0.85);
    } else if (speaker === 'Ada') {
      this.beep(880, 0.07, 'sine', 0.035, 1.18);
    } else if (speaker === 'G2fango') {
      this.beep(460, 0.07, 'triangle', 0.038, 1.08);
    } else {
      this.beep(587.33, 0.065, 'triangle', 0.028, 1.0);
    }
  }

  public stopVoice(): void {
    this.voiceRequestToken++;
    this.setVoiceState(false, null);
    this.setMusicDucking(false);

    for (const t of this.voiceCadenceTimers) {
      window.clearTimeout(t);
    }
    this.voiceCadenceTimers = [];

    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.onended = null;
        this.activeVoiceSource.stop();
      } catch {
        // Ignore already-stopped source
      }
      this.activeVoiceSource = null;
    }

    for (const node of this.activeVoiceNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect cleanup
      }
    }
    this.activeVoiceNodes = [];

    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.activeHtmlAudio = null;
    }

    if (this.activeObjectUrl) {
      try {
        URL.revokeObjectURL(this.activeObjectUrl);
      } catch {
        // Ignore cleanup
      }
      this.activeObjectUrl = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech synthesis errors in restricted environments
      }
    }
  }

  private getVoiceCacheKey(speaker: string, text: string, mood: string): string {
    return `${speaker}|${mood}|${text.trim()}`;
  }

  private fetchRealisticTtsWav(
    speaker: string,
    text: string,
    mood = 'calm'
  ): Promise<{ buffer: ArrayBuffer | null; error: string | null }> {
    const cleanText = text.trim();
    if (!cleanText) {
      return Promise.resolve({ buffer: null, error: null });
    }
    const key = this.getVoiceCacheKey(speaker, cleanText, mood);
    const cached = this.voiceWavCache.get(key);
    if (cached) {
      return Promise.resolve({ buffer: cached, error: null });
    }

    const inFlight = this.voiceInFlight.get(key);
    if (inFlight) {
      return inFlight;
    }

    const request = (async () => {
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ speaker, text: cleanText, mood }),
        });

        const data = (await res.json()) as {
          audioBase64?: string;
          error?: string;
        };

        if (!res.ok || !data.audioBase64) {
          return {
            buffer: null,
            error: data.error ?? `Error de voz (${res.status})`,
          };
        }

        const binary = window.atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const wavBuffer = bytes.buffer;
        if (this.voiceWavCache.size >= 120) {
          const firstKey = this.voiceWavCache.keys().next().value;
          if (firstKey !== undefined) this.voiceWavCache.delete(firstKey);
        }
        this.voiceWavCache.set(key, wavBuffer);
        return { buffer: wavBuffer, error: null };
      } catch {
        return {
          buffer: null,
          error: 'No se pudo conectar con el servicio de voz.',
        };
      } finally {
        this.voiceInFlight.delete(key);
      }
    })();

    this.voiceInFlight.set(key, request);
    return request;
  }

  public preloadDialog(speaker: string, text: string, mood = 'calm'): void {
    if (!this.voiceEnabled || !text.trim()) return;
    void this.fetchRealisticTtsWav(speaker, text, mood);
  }

  private async playWavBuffer(
    wavBuffer: ArrayBuffer,
    speaker: string,
    token: number
  ): Promise<boolean> {
    this.unlock();

    if (this.ctx) {
      try {
        if (this.ctx.state === 'suspended') {
          await this.ctx.resume();
        }
        if (token !== this.voiceRequestToken || this.muted || !this.voiceEnabled) {
          return true;
        }
        const decoded = await this.ctx.decodeAudioData(wavBuffer.slice(0));
        if (token !== this.voiceRequestToken || this.muted || !this.voiceEnabled) {
          return true;
        }

        const source = this.ctx.createBufferSource();
        source.buffer = decoded;

        const masterGain = this.ctx.createGain();
        masterGain.gain.value = speaker === 'El Vacío' ? 1.12 : 1.04;

        // Clean studio high-pass (removes sub-82Hz mud) + warmth/presence compressor
        const cleanRumble = this.ctx.createBiquadFilter();
        cleanRumble.type = 'highpass';
        cleanRumble.frequency.value = speaker === 'El Vacío' ? 58 : 84;

        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -19;
        compressor.knee.value = 18;
        compressor.ratio.value = 3.0;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.16;

        source.connect(cleanRumble);
        cleanRumble.connect(masterGain);

        const nodesToTrack: AudioNode[] = [cleanRumble, masterGain, compressor];

        if (speaker === 'El Vacío') {
          // Resonant obsidian chest warmth + dual-tap dark chamber reflections
          const chestWarmth = this.ctx.createBiquadFilter();
          chestWarmth.type = 'lowshelf';
          chestWarmth.frequency.value = 155;
          chestWarmth.gain.value = 4.2;

          const presenceDip = this.ctx.createBiquadFilter();
          presenceDip.type = 'peaking';
          presenceDip.frequency.value = 2600;
          presenceDip.Q.value = 1.2;
          presenceDip.gain.value = 1.6;

          const echoDelayA = this.ctx.createDelay(0.5);
          echoDelayA.delayTime.value = 0.082;
          const echoDelayB = this.ctx.createDelay(0.5);
          echoDelayB.delayTime.value = 0.165;
          const echoTone = this.ctx.createBiquadFilter();
          echoTone.type = 'lowpass';
          echoTone.frequency.value = 880;
          const echoGainA = this.ctx.createGain();
          echoGainA.gain.value = 0.22;
          const echoGainB = this.ctx.createGain();
          echoGainB.gain.value = 0.11;

          masterGain.connect(chestWarmth);
          chestWarmth.connect(presenceDip);
          presenceDip.connect(compressor);

          masterGain.connect(echoDelayA);
          echoDelayA.connect(echoTone);
          echoTone.connect(echoGainA);
          echoGainA.connect(compressor);

          masterGain.connect(echoDelayB);
          echoDelayB.connect(echoTone);
          echoTone.connect(echoGainB);
          echoGainB.connect(compressor);

          nodesToTrack.push(
            chestWarmth,
            presenceDip,
            echoDelayA,
            echoDelayB,
            echoTone,
            echoGainA,
            echoGainB
          );
        } else if (speaker === 'Ada') {
          const airLift = this.ctx.createBiquadFilter();
          airLift.type = 'highshelf';
          airLift.frequency.value = 3400;
          airLift.gain.value = 2.4;

          const shimmerDelay = this.ctx.createDelay(0.2);
          shimmerDelay.delayTime.value = 0.036;
          const shimmerGain = this.ctx.createGain();
          shimmerGain.gain.value = 0.11;

          masterGain.connect(airLift);
          airLift.connect(compressor);

          airLift.connect(shimmerDelay);
          shimmerDelay.connect(shimmerGain);
          shimmerGain.connect(compressor);

          nodesToTrack.push(airLift, shimmerDelay, shimmerGain);
        } else if (speaker === 'G2fango') {
          const bodyWarmth = this.ctx.createBiquadFilter();
          bodyWarmth.type = 'peaking';
          bodyWarmth.frequency.value = 270;
          bodyWarmth.Q.value = 1.0;
          bodyWarmth.gain.value = 2.0;

          const vocalPresence = this.ctx.createBiquadFilter();
          vocalPresence.type = 'peaking';
          vocalPresence.frequency.value = 2850;
          vocalPresence.Q.value = 1.1;
          vocalPresence.gain.value = 2.2;

          masterGain.connect(bodyWarmth);
          bodyWarmth.connect(vocalPresence);
          vocalPresence.connect(compressor);
          nodesToTrack.push(bodyWarmth, vocalPresence);
        } else {
          const narratorChest = this.ctx.createBiquadFilter();
          narratorChest.type = 'peaking';
          narratorChest.frequency.value = 165;
          narratorChest.Q.value = 0.9;
          narratorChest.gain.value = 2.2;

          const narratorClarity = this.ctx.createBiquadFilter();
          narratorClarity.type = 'peaking';
          narratorClarity.frequency.value = 2400;
          narratorClarity.Q.value = 1.0;
          narratorClarity.gain.value = 1.8;

          masterGain.connect(narratorChest);
          narratorChest.connect(narratorClarity);
          narratorClarity.connect(compressor);
          nodesToTrack.push(narratorChest, narratorClarity);
        }

        compressor.connect(this.ctx.destination);

        this.activeVoiceSource = source;
        this.activeVoiceNodes = nodesToTrack;
        this.setMusicDucking(true);

        source.onended = () => {
          if (this.activeVoiceSource === source) {
            this.activeVoiceSource = null;
            this.setMusicDucking(false);
          }
          for (const n of nodesToTrack) {
            try {
              n.disconnect();
            } catch {
              // Ignore
            }
          }
        };

        source.start(0);
        return true;
      } catch {
        // Fall through to HTMLAudio playback
      }
    }

    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      try {
        const blob = new Blob([wavBuffer], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.volume = 0.95;
        this.activeHtmlAudio = audio;
        this.activeObjectUrl = url;
        this.setMusicDucking(true);
        audio.onended = () => {
          if (this.activeHtmlAudio === audio) {
            this.activeHtmlAudio = null;
            this.setMusicDucking(false);
          }
          if (this.activeObjectUrl === url) {
            URL.revokeObjectURL(url);
            this.activeObjectUrl = null;
          }
        };
        await audio.play();
        return true;
      } catch {
        return false;
      }
    }

    return false;
  }

  private playFallbackSpeechSynthesis(speaker: string, text: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      const voices = synth.getVoices();
      const spanishVoices = voices.filter((v) =>
        v.lang.toLowerCase().startsWith('es')
      );

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'es-MX';

      if (spanishVoices.length > 0) {
        if (speaker === 'Ada') {
          utter.voice =
            spanishVoices.find((v) =>
              /female|mujer|paulina|monica|helena|sabina|laura/i.test(v.name)
            ) ?? spanishVoices[0];
        } else if (speaker === 'El Vacío') {
          utter.voice =
            spanishVoices.find((v) =>
              /male|hombre|jorge|diego|carlos|juan|pablo/i.test(v.name)
            ) ?? spanishVoices[spanishVoices.length - 1];
        } else if (speaker === 'G2fango') {
          utter.voice = spanishVoices[Math.min(1, spanishVoices.length - 1)];
        } else {
          utter.voice = spanishVoices[0];
        }
      }

      if (speaker === 'El Vacío') {
        utter.pitch = 0.68;
        utter.rate = 0.9;
        utter.volume = 0.92;
      } else if (speaker === 'Ada') {
        utter.pitch = 1.25;
        utter.rate = 1.04;
        utter.volume = 0.88;
      } else if (speaker === 'G2fango') {
        utter.pitch = 1.0;
        utter.rate = 1.0;
        utter.volume = 0.9;
      } else {
        utter.pitch = 0.92;
        utter.rate = 0.96;
        utter.volume = 0.86;
      }

      synth.speak(utter);
    } catch {
      // Ignore speech synthesis errors in restricted environments
    }
  }

  public speakDialog(speaker: string, text: string, mood = 'calm'): void {
    this.stopVoice();
    if (this.muted || !this.voiceEnabled || !text.trim()) return;

    const token = this.voiceRequestToken;
    const key = this.getVoiceCacheKey(speaker, text, mood);
    const isCached = this.voiceWavCache.has(key);

    if (!isCached) {
      this.setVoiceState(true, null);
    }

    void this.fetchRealisticTtsWav(speaker, text, mood).then(async (result) => {
      if (token !== this.voiceRequestToken || this.muted || !this.voiceEnabled) {
        return;
      }

      if (result.buffer) {
        this.setVoiceState(false, null);
        const played = await this.playWavBuffer(result.buffer, speaker, token);
        if (!played && token === this.voiceRequestToken) {
          this.playFallbackSpeechSynthesis(speaker, text);
        }
      } else {
        this.setVoiceState(false, result.error ?? 'Voz realista no disponible');
        this.playFallbackSpeechSynthesis(speaker, text);
      }
    });
  }
}
