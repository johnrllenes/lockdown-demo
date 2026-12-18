class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.35;
  private lastScratchAt = 0;
  private lastBlipAt = 0;

  public configure(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainScale = 1,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    const peak = Math.max(0.001, this.volume * gainScale * 0.25);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private sweep(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainScale = 1,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    const peak = Math.max(0.001, this.volume * gainScale * 0.25);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    gainScale = 0.6,
    delay = 0,
    q = 1.8
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.pow(1 - i / sampleCount, 1.4);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    const gain = ctx.createGain();
    const peak = Math.max(0.001, this.volume * gainScale * 0.28);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public playTick() {
    this.tone(820, 0.028, 'triangle', 0.24);
  }

  // Crisp metallic chamber-click hover blip for Main Menu choices
  public playMenuHover() {
    this.tone(980, 0.032, 'triangle', 0.36, 0);
    this.tone(1480, 0.038, 'sine', 0.24, 0.012);
    this.noiseBurst(0.018, 'highpass', 3600, 6200, 0.18, 0, 1.8);
  }

  // Universal select SFX: crisp sword-unsheathing metallic sweep
  public playSelect() {
    this.playSwordUnsheathe();
  }

  // Distinct reverse-latch + descending chime whenever going back to a previous screen
  public playBack() {
    this.noiseBurst(0.11, 'bandpass', 2400, 680, 0.48, 0, 2.1);
    this.tone(740, 0.065, 'triangle', 0.44, 0);
    this.tone(415, 0.13, 'sine', 0.48, 0.045);
  }

  public playConfirm() {
    this.tone(620, 0.09, 'sine', 0.5);
    this.tone(930, 0.14, 'triangle', 0.55, 0.06);
  }

  // Bright, uplifting teen-anime synth chime for correct reasoning
  public playCorrect() {
    this.tone(587.33, 0.09, 'triangle', 0.68, 0);
    this.tone(739.99, 0.1, 'triangle', 0.7, 0.055);
    this.tone(880, 0.12, 'triangle', 0.72, 0.11);
    this.tone(1174.66, 0.22, 'sine', 0.8, 0.165);
  }

  // Sharp game-show/courtroom buzz + thud for wrong answers
  public playDamage() {
    this.sweep(230, 120, 0.16, 'sawtooth', 0.65, 0);
    this.sweep(155, 82, 0.24, 'square', 0.45, 0.07);
    this.noiseBurst(0.12, 'lowpass', 900, 220, 0.4, 0);
  }

  public playWrong() {
    this.playDamage();
  }

  public playTimerAlert() {
    this.tone(960, 0.055, 'square', 0.34);
    this.tone(720, 0.045, 'triangle', 0.22, 0.045);
  }

  // Metallic sword unsheathing sweep + sharp blade shimmer
  public playSwordUnsheathe() {
    this.noiseBurst(0.22, 'bandpass', 950, 6400, 0.78, 0, 3.2);
    this.sweep(1320, 2640, 0.17, 'triangle', 0.42, 0.015);
    this.tone(2960, 0.24, 'sine', 0.32, 0.05);
    this.tone(3950, 0.28, 'sine', 0.2, 0.08);
  }

  // Sparkling high-chime glitter explosion burst
  public playGlitterExplosion() {
    const notes = [1046.5, 1318.5, 1567.98, 1975.53, 2093.0, 2637.02, 3135.96];
    notes.forEach((freq, idx) => {
      this.tone(freq, 0.22, idx % 2 === 0 ? 'sine' : 'triangle', 0.42, idx * 0.035);
    });
    this.noiseBurst(0.28, 'highpass', 3600, 8500, 0.45, 0.02, 1.2);
  }

  // Realistic gunshot crack + brittle shattering glass pane & falling shard clinks
  public playGunshotShatter() {
    this.sweep(210, 34, 0.13, 'triangle', 1.1, 0);
    this.noiseBurst(0.085, 'bandpass', 2600, 520, 1.25, 0, 0.85);
    this.noiseBurst(0.14, 'highpass', 3800, 9200, 1.05, 0.035, 1.4);
    this.noiseBurst(0.22, 'bandpass', 6400, 2900, 0.85, 0.05, 2.6);

    const shards = [
      { delay: 0.06, dur: 0.024, f1: 7200, f2: 4100, ping: 4310, gain: 0.72 },
      { delay: 0.085, dur: 0.019, f1: 8800, f2: 5200, ping: 5790, gain: 0.65 },
      { delay: 0.115, dur: 0.028, f1: 5900, f2: 3300, ping: 3420, gain: 0.7 },
      { delay: 0.145, dur: 0.021, f1: 9400, f2: 4800, ping: 6480, gain: 0.58 },
      { delay: 0.18, dur: 0.03, f1: 6800, f2: 3800, ping: 4930, gain: 0.62 },
      { delay: 0.215, dur: 0.022, f1: 8200, f2: 4600, ping: 5510, gain: 0.5 },
      { delay: 0.255, dur: 0.026, f1: 7100, f2: 3600, ping: 4170, gain: 0.44 },
      { delay: 0.295, dur: 0.02, f1: 9100, f2: 5600, ping: 6890, gain: 0.38 },
      { delay: 0.34, dur: 0.025, f1: 6300, f2: 3400, ping: 4620, gain: 0.32 },
      { delay: 0.39, dur: 0.022, f1: 7900, f2: 4300, ping: 5840, gain: 0.24 },
      { delay: 0.445, dur: 0.02, f1: 8600, f2: 4900, ping: 6310, gain: 0.18 },
      { delay: 0.51, dur: 0.018, f1: 7400, f2: 4200, ping: 5120, gain: 0.12 },
    ];

    for (const s of shards) {
      this.noiseBurst(s.dur, 'bandpass', s.f1, s.f2, s.gain, s.delay, 5.5);
      this.tone(s.ping, 0.026, 'sine', s.gain * 0.28, s.delay);
    }
  }

  // Corkboard pushpin thud + brass tack snap (for pinning/dropping sticky notes)
  public playCorkPin() {
    this.sweep(195, 78, 0.065, 'triangle', 0.72, 0);
    this.noiseBurst(0.036, 'bandpass', 1800, 620, 0.56, 0, 2.0);
    this.tone(1680, 0.032, 'sine', 0.32, 0.012);
  }

  // Fibrous taut yarn string zip + light tension pluck (for wiring or bending strings)
  public playYarnStretch() {
    this.noiseBurst(0.085, 'bandpass', 1100, 3400, 0.44, 0, 3.6);
    this.sweep(340, 520, 0.08, 'triangle', 0.36, 0.01);
    this.tone(660, 0.055, 'sine', 0.24, 0.045);
  }

  // Multi-crinkle paper crumple (for deleting sticky notes or clearing corkboard)
  public playPaperCrumple() {
    this.noiseBurst(0.055, 'bandpass', 2800, 1400, 0.72, 0, 1.5);
    this.noiseBurst(0.065, 'bandpass', 3900, 1750, 0.68, 0.048, 1.9);
    this.noiseBurst(0.085, 'bandpass', 2400, 950, 0.58, 0.105, 1.4);
    this.noiseBurst(0.05, 'highpass', 4200, 2100, 0.42, 0.165, 2.2);
  }

  // Dry graphite pencil scratching stroke (throttled for live typing + modal edit)
  public playPencilScratch() {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastScratchAt < 48) return;
    this.lastScratchAt = nowMs;
    this.noiseBurst(0.036, 'bandpass', 3400, 5600, 0.4, 0, 3.8);
    this.noiseBurst(0.028, 'highpass', 4600, 6800, 0.26, 0.018, 2.5);
  }

  // Dramatic Trial Start cut-in brass slam & sword slash
  public playTrialStartImpact() {
    this.sweep(150, 48, 0.24, 'sawtooth', 0.8, 0);
    this.playSwordUnsheathe();
    this.tone(392, 0.18, 'triangle', 0.75, 0.05);
    this.tone(587.33, 0.26, 'triangle', 0.8, 0.12);
  }

  // Trial Ended! dramatic gavel + fanfare resolution
  public playTrialEndedFanfare() {
    this.sweep(165, 52, 0.18, 'triangle', 0.88, 0);
    this.noiseBurst(0.07, 'lowpass', 950, 260, 0.7, 0);
    this.tone(523.25, 0.14, 'triangle', 0.65, 0.08);
    this.tone(659.25, 0.14, 'triangle', 0.68, 0.17);
    this.tone(783.99, 0.16, 'triangle', 0.72, 0.26);
    this.tone(1046.5, 0.34, 'sine', 0.85, 0.36);
  }

  // Subtle snappy bullet-fire percussion when clicking anywhere with the custom bullet cursor
  public playBulletClick() {
    this.sweep(280, 75, 0.045, 'triangle', 0.28, 0);
    this.noiseBurst(0.032, 'bandpass', 3200, 1100, 0.22, 0, 1.6);
  }

  // Suspenseful teen courtroom sting
  public playSuspenseSting() {
    this.sweep(92, 65.41, 0.45, 'sawtooth', 0.42, 0);
    this.tone(130.81, 0.42, 'triangle', 0.48, 0.02);
    this.tone(196, 0.36, 'sine', 0.35, 0.04);
    this.noiseBurst(0.14, 'highpass', 3800, 6800, 0.25, 0.02, 2.5);
  }

  // Tactile notebook slide & paper page flip
  public playNotebookOpen() {
    this.noiseBurst(0.18, 'bandpass', 650, 2400, 0.55, 0, 1.6);
    this.tone(330, 0.09, 'triangle', 0.35, 0.06);
    this.tone(495, 0.12, 'sine', 0.3, 0.1);
  }

  public playPageFlip() {
    this.noiseBurst(0.09, 'bandpass', 1400, 3800, 0.42, 0, 1.8);
    this.tone(680, 0.03, 'triangle', 0.18, 0.02);
  }

  public playDontLoseHope() {
    this.playSuspenseSting();
    this.tone(392, 0.14, 'triangle', 0.65, 0.18);
    this.tone(493.88, 0.14, 'triangle', 0.65, 0.28);
    this.tone(587.33, 0.24, 'sine', 0.8, 0.38);
  }

  public playMuteMaskLock() {
    this.tone(240, 0.08, 'square', 0.6);
    this.tone(160, 0.14, 'sawtooth', 0.65, 0.07);
    this.tone(110, 0.24, 'triangle', 0.7, 0.15);
  }

  public playHeartFreeze() {
    this.sweep(125, 58, 0.28, 'sine', 0.85, 0);
    this.tone(110, 0.34, 'triangle', 0.45, 0.02);
  }

  public playHeartCrack() {
    this.sweep(480, 95, 0.16, 'sawtooth', 0.85, 0);
    this.noiseBurst(0.12, 'bandpass', 2400, 720, 0.9, 0.01, 2.2);
    this.tone(140, 0.26, 'square', 0.55, 0.05);
  }

  public playHeartRepair() {
    this.tone(440, 0.12, 'triangle', 0.6, 0);
    this.tone(554.37, 0.14, 'triangle', 0.65, 0.08);
    this.tone(659.25, 0.16, 'triangle', 0.7, 0.16);
    this.tone(880, 0.32, 'sine', 0.85, 0.24);
  }

  // Undertale-style retro dialogue text blip
  public playDialogueBlip(pitchHz = 360) {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastBlipAt < 38) return;
    this.lastBlipAt = nowMs;
    const jitter = (Math.random() - 0.5) * 28;
    this.tone(pitchHz + jitter, 0.028, 'square', 0.14, 0);
  }

  // CRT boot power-on hum + DOS BIOS POST beep
  public playCrtBoot() {
    this.sweep(55, 110, 0.45, 'sawtooth', 0.22, 0);
    this.noiseBurst(0.16, 'highpass', 3200, 7400, 0.28, 0.02, 1.5);
    this.tone(1046.5, 0.09, 'square', 0.32, 0.52);
  }

  public playCrtLineBeep(freqHz = 780) {
    this.tone(freqHz, 0.024, 'square', 0.12, 0);
  }

  // CRT monitor power-off collapse zap + phosphor discharge
  public playCrtOff() {
    this.sweep(3600, 95, 0.26, 'sine', 0.48, 0);
    this.noiseBurst(0.08, 'lowpass', 1100, 180, 0.42, 0.12, 1.4);
  }

  public playFootsteps() {
    this.noiseBurst(0.05, 'lowpass', 620, 200, 0.38, 0, 1.2);
    this.noiseBurst(0.05, 'lowpass', 580, 180, 0.36, 0.22, 1.2);
  }

  public playHeavyDoors() {
    this.sweep(120, 48, 0.32, 'triangle', 0.58, 0);
    this.noiseBurst(0.24, 'lowpass', 740, 160, 0.52, 0.05, 1.4);
  }

  public playIntercomClick() {
    this.tone(1420, 0.025, 'square', 0.36, 0);
    this.noiseBurst(0.08, 'bandpass', 1800, 3600, 0.32, 0.02, 2.8);
  }

  public playShutterSlam() {
    this.sweep(150, 32, 0.48, 'sawtooth', 0.9, 0);
    this.noiseBurst(0.26, 'lowpass', 1200, 140, 0.95, 0.06, 1.2);
    this.tone(92, 0.35, 'square', 0.72, 0.12);
    this.tone(1860, 0.06, 'square', 0.35, 0.34);
    this.tone(1860, 0.06, 'square', 0.35, 0.44);
  }

  public playBraceletSnap() {
    this.noiseBurst(0.04, 'highpass', 3600, 7800, 0.65, 0, 2.4);
    this.tone(1680, 0.04, 'square', 0.42, 0.02);
    this.tone(1980, 0.04, 'square', 0.38, 0.08);
    this.tone(2400, 0.12, 'sine', 0.34, 0.15);
  }

  public playEvilLaugh() {
    [520, 460, 400, 350, 300].forEach((freq, i) => {
      this.tone(freq, 0.09, 'sawtooth', 0.32, i * 0.11);
    });
  }

  public playPowerSurge() {
    this.noiseBurst(0.24, 'bandpass', 2200, 340, 0.78, 0, 2.2);
    this.sweep(180, 42, 0.32, 'sawtooth', 0.55, 0.05);
    this.tone(110, 0.28, 'square', 0.28, 0.08);
  }

  public playMagneticUnlock() {
    this.noiseBurst(0.05, 'highpass', 3200, 6200, 0.45, 0, 2.4);
    this.tone(540, 0.06, 'triangle', 0.45, 0.03);
    this.tone(860, 0.12, 'sine', 0.42, 0.09);
  }

  public playGavelChime() {
    this.sweep(140, 46, 0.22, 'triangle', 0.85, 0);
    this.tone(329.63, 0.45, 'sine', 0.65, 0.05);
    this.tone(493.88, 0.52, 'triangle', 0.48, 0.09);
  }

  public playBraceletChime() {
    this.tone(1280, 0.06, 'sine', 0.32, 0);
    this.tone(1640, 0.12, 'sine', 0.28, 0.07);
  }

  public playTitleFlash() {
    this.noiseBurst(0.18, 'highpass', 2600, 7200, 0.5, 0, 1.4);
    this.tone(587.33, 0.25, 'triangle', 0.55, 0);
    this.tone(880, 0.4, 'sine', 0.65, 0.06);
  }

  // Live Rhythm Proposition Shooter audio cues
  public playBeatTick(accent: boolean) {
    if (accent) {
      this.sweep(130, 48, 0.09, 'sine', 0.48, 0);
      this.noiseBurst(0.03, 'highpass', 4800, 9000, 0.18, 0, 2.5);
    } else {
      this.tone(92, 0.055, 'triangle', 0.26, 0);
      this.noiseBurst(0.02, 'highpass', 6200, 10000, 0.1, 0, 2.2);
    }
  }

  public playRhythmShootHit(onBeat: boolean) {
    this.noiseBurst(0.045, 'highpass', 2800, 6800, 0.55, 0, 1.8);
    this.sweep(980, 320, 0.12, 'sawtooth', 0.42, 0);
    this.tone(onBeat ? 1174.66 : 880, 0.11, 'triangle', 0.46, 0.02);
    if (onBeat) {
      this.tone(1567.98, 0.14, 'sine', 0.36, 0.06);
    }
  }

  public playRhythmRamp() {
    this.sweep(190, 940, 0.55, 'sawtooth', 0.42, 0);
    this.tone(587.33, 0.18, 'triangle', 0.34, 0.12);
    this.tone(880, 0.24, 'sine', 0.38, 0.28);
  }

  public playFinalTargetShatter() {
    this.noiseBurst(0.28, 'highpass', 2400, 8200, 0.85, 0, 1.4);
    this.tone(523.25, 0.25, 'triangle', 0.62, 0);
    this.tone(659.25, 0.3, 'triangle', 0.58, 0.06);
    this.tone(1046.5, 0.52, 'sine', 0.72, 0.12);
  }
}

export const soundEngine = new SoundEngine();
