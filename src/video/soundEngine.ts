import { CLIPS } from './storyboard';
import { LofiTrackId, SfxId } from './types';

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function parsePcmWav(ctx: AudioContext, ab: ArrayBuffer): AudioBuffer | null {
  try {
    const view = new DataView(ab);
    if (view.byteLength < 44) return null;
    const tag = (off: number) =>
      String.fromCharCode(view.getUint8(off), view.getUint8(off + 1), view.getUint8(off + 2), view.getUint8(off + 3));
    if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return null;

    let offset = 12;
    let channels = 1;
    let sampleRate = 24000;
    let bitsPerSample = 16;
    let dataOffset = -1;
    let dataSize = 0;

    while (offset + 8 <= view.byteLength) {
      const id = tag(offset);
      const size = view.getUint32(offset + 4, true);
      if (id === 'fmt ' && size >= 16) {
        if (view.getUint16(offset + 8, true) !== 1) return null;
        channels = view.getUint16(offset + 10, true);
        sampleRate = view.getUint32(offset + 12, true);
        bitsPerSample = view.getUint16(offset + 22, true);
      } else if (id === 'data') {
        dataOffset = offset + 8;
        dataSize = Math.min(size, view.byteLength - dataOffset);
        break;
      }
      offset += 8 + size + (size % 2);
    }

    if (dataOffset < 0 || bitsPerSample !== 16 || channels < 1) return null;
    const frameCount = Math.floor(dataSize / (2 * channels));
    if (frameCount <= 0) return null;

    const buffer = ctx.createBuffer(channels, frameCount, sampleRate);
    for (let ch = 0; ch < channels; ch++) {
      const out = buffer.getChannelData(ch);
      for (let i = 0; i < frameCount; i++) {
        out[i] = view.getInt16(dataOffset + (i * channels + ch) * 2, true) / 32768;
      }
    }
    return buffer;
  } catch {
    return null;
  }
}

function makeWarmSaturationCurve(amount = 0.28): Float32Array<ArrayBuffer> {
  const n = 512;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * (1 + amount * 2.2)) / Math.tanh(1 + amount * 2.2);
  }
  return curve;
}

function makeSoftReverbIR(ctx: BaseAudioContext, dur = 1.15, decay = 3.2): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * dur);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const p = i / len;
      const env = p < 0.008 ? p / 0.008 : Math.pow(1 - p, decay);
      lp = lp * 0.72 + (Math.random() * 2 - 1) * 0.28;
      d[i] = lp * env * 0.42;
    }
  }
  return ir;
}

type LofiVariant = 'hook' | 'soft' | 'groove';

/**
 * Offline pre-baked studio-quality stereo LO-FI HIP-HOP loops!
 * Because each loop is rendered ONCE into an AudioBuffer and played via a single native
 * looping AudioBufferSourceNode, it is IMPOSSIBLE for WebGL lag on Android phones to ever
 * skip, crackle, stutter, or drop a beat.
 *
 * Progression (bright, sunny, feel-good viral YouTube storytime chill-pop @ 104 BPM!):
 *   Fmaj9 -> G6/9 -> Em9 -> Am9 (4 bars @ 104 BPM = 9.23s seamless loop)
 */
const LOFI_BPM = 104;
const BEAT_SEC = 60 / LOFI_BPM;
const BAR_SEC = BEAT_SEC * 4;
const LOOP_BARS = 4;
const LOOP_DUR = BAR_SEC * LOOP_BARS;

const NEO_SOUL_CHORDS: number[][] = [
  [53, 57, 60, 64, 67], // Fmaj9 (F3 A3 C4 E4 G4)
  [55, 59, 62, 64, 69], // G6/9  (G3 B3 D4 E4 A4)
  [52, 55, 59, 62, 66], // Em9   (E3 G3 B3 D4 F#4)
  [57, 60, 64, 67, 71], // Am9   (A3 C4 E4 G4 B4)
];
const NEO_SOUL_BASS = [41, 43, 40, 33]; // F2 -> G2 -> E2 -> A1

function trackToVariant(trackId: LofiTrackId, sparse: boolean): LofiVariant {
  if (sparse || trackId === 'morning-haze' || trackId === 'kitchen-chill') return 'soft';
  if (trackId === 'bet-bounce' || trackId === 'chaos-comedy') return 'hook';
  return 'groove';
}

async function bakeLofiLoop(variant: LofiVariant): Promise<AudioBuffer> {
  const sr = 32000; // Warm analog roll-off naturally fits lo-fi & cuts memory/CPU in half!
  const frames = Math.ceil(sr * LOOP_DUR);
  const offline = new OfflineAudioContext(2, frames, sr);

  // Master warm tape bus: soft saturation -> silky lo-fi lowpass -> gentle glue compressor
  const masterBus = offline.createGain();
  masterBus.gain.value = 0.88;

  const sat = offline.createWaveShaper();
  sat.curve = makeWarmSaturationCurve(0.32);

  const lpf = offline.createBiquadFilter();
  lpf.type = 'lowpass';
  // Open, bright, airy mix on upbeat hooks — warm & silky, NEVER dull or underwater!
  lpf.frequency.value = variant === 'soft' ? 1850 : variant === 'hook' ? 7600 : 6600;
  lpf.Q.value = 0.45;

  const comp = offline.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 18;
  comp.ratio.value = 2.8;
  comp.attack.value = 0.012;
  comp.release.value = 0.18;

  const rev = offline.createConvolver();
  rev.buffer = makeSoftReverbIR(offline, 1.15, 3.0);
  const revGain = offline.createGain();
  revGain.gain.value = variant === 'soft' ? 0.42 : 0.28;

  masterBus.connect(sat);
  sat.connect(lpf);
  lpf.connect(comp);
  sat.connect(rev);
  rev.connect(revGain);
  revGain.connect(lpf);
  comp.connect(offline.destination);

  // Pre-generate soft noise buffer for snare, hats & subtle vinyl dust
  const noiseLen = sr * 2;
  const noiseBuf = offline.createBuffer(1, noiseLen, sr);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) nd[i] = Math.random() * 2 - 1;

  // 1. Subtle authentic vinyl dust & gentle warm tape hiss
  const vinylBuf = offline.createBuffer(2, frames, sr);
  for (let ch = 0; ch < 2; ch++) {
    const vd = vinylBuf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < frames; i++) {
      // Soft pink-ish hiss
      lp = lp * 0.94 + (Math.random() * 2 - 1) * 0.06;
      let sample = lp * 0.022;
      // Rare warm vinyl crackle ticks
      if (Math.random() < 0.00018) {
        sample += (Math.random() * 2 - 1) * 0.14;
      }
      vd[i] = sample;
    }
  }
  const vinylSrc = offline.createBufferSource();
  vinylSrc.buffer = vinylBuf;
  const vinylGain = offline.createGain();
  vinylGain.gain.value = variant === 'soft' ? 0.36 : 0.48;
  vinylSrc.connect(vinylGain);
  vinylGain.connect(comp);
  vinylSrc.start(0);

  // Helper: Lush stereo Rhodes electric piano chord (NO cheesy game synths!)
  const playRhodesChord = (bar: number, startSec: number, durSec: number, vel: number, strum = 0.028) => {
    const chord = NEO_SOUL_CHORDS[bar % NEO_SOUL_CHORDS.length];
    chord.forEach((midi, idx) => {
      const freq = midiToHz(midi);
      const t = startSec + idx * strum;

      const osc1 = offline.createOscillator();
      const osc2 = offline.createOscillator();
      const tine = offline.createOscillator();
      const tineG = offline.createGain();
      const g = offline.createGain();
      const pan = offline.createStereoPanner();

      // Subtle analog tape wobble (gentle pitch warmth!)
      const lfo = offline.createOscillator();
      const lfoG = offline.createGain();
      lfo.frequency.value = 0.55 + idx * 0.09;
      lfoG.gain.value = freq * 0.0028;
      lfo.connect(lfoG);
      lfoG.connect(osc1.frequency);
      lfoG.connect(osc2.frequency);

      osc1.type = 'sine';
      osc2.type = 'triangle';
      tine.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.0022, t);
      tine.frequency.setValueAtTime(freq * 2.0, t);

      const mix = offline.createGain();
      const triG = offline.createGain();
      triG.gain.value = 0.24;

      // Soft bell-tine transient (signature Rhodes warmth!)
      tineG.gain.setValueAtTime(0.0005, t);
      tineG.gain.linearRampToValueAtTime(variant === 'hook' ? 0.14 : 0.08, t + 0.012);
      tineG.gain.exponentialRampToValueAtTime(0.0005, t + Math.min(0.65, durSec * 0.45));

      const amp = (vel / chord.length) * 0.72;
      g.gain.setValueAtTime(0.0005, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.025);
      g.gain.exponentialRampToValueAtTime(amp * 0.48, t + durSec * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0005, t + durSec + 0.35);

      pan.pan.value = ((idx / (chord.length - 1)) * 2 - 1) * 0.42;

      osc1.connect(mix);
      osc2.connect(triG);
      triG.connect(mix);
      tine.connect(tineG);
      tineG.connect(mix);
      mix.connect(g);
      g.connect(pan);
      pan.connect(masterBus);

      lfo.start(t);
      osc1.start(t);
      osc2.start(t);
      tine.start(t);
      const stopAt = Math.min(LOOP_DUR, t + durSec + 0.38);
      lfo.stop(stopAt);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      tine.stop(stopAt);
    });
  };

  // Helper: Creamy deep rounded sub/finger bass
  const playBass = (midi: number, t: number, dur: number, vel: number) => {
    const osc = offline.createOscillator();
    const f = offline.createBiquadFilter();
    const g = offline.createGain();
    const freq = midiToHz(midi);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.03, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.045);
    f.type = 'lowpass';
    f.frequency.value = 340;
    g.gain.setValueAtTime(0.0005, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.018);
    g.gain.setValueAtTime(vel * 0.78, t + dur * 0.58);
    g.gain.exponentialRampToValueAtTime(0.0005, Math.min(LOOP_DUR, t + dur + 0.08));
    osc.connect(f);
    f.connect(g);
    g.connect(masterBus);
    osc.start(t);
    osc.stop(Math.min(LOOP_DUR, t + dur + 0.1));
  };

  // Helper: Warm boom-bap lo-fi kick
  const playKick = (t: number, vel = 0.72) => {
    const osc = offline.createOscillator();
    const f = offline.createBiquadFilter();
    const g = offline.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    f.type = 'lowpass';
    f.frequency.value = 260;
    g.gain.setValueAtTime(0.0005, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0005, Math.min(LOOP_DUR, t + 0.24));
    osc.connect(f);
    f.connect(g);
    g.connect(masterBus);
    osc.start(t);
    osc.stop(Math.min(LOOP_DUR, t + 0.26));
  };

  // Helper: Creamy lo-fi snare / rim pocket
  const playSnare = (t: number, vel = 0.42) => {
    // Low-mid wood body
    const body = offline.createOscillator();
    const bg = offline.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, t);
    body.frequency.exponentialRampToValueAtTime(132, t + 0.07);
    bg.gain.setValueAtTime(0.0005, t);
    bg.gain.linearRampToValueAtTime(vel * 0.62, t + 0.004);
    bg.gain.exponentialRampToValueAtTime(0.0005, Math.min(LOOP_DUR, t + 0.11));
    body.connect(bg);
    bg.connect(masterBus);
    body.start(t);
    body.stop(Math.min(LOOP_DUR, t + 0.13));

    // Filtered snappy brush noise
    const ns = offline.createBufferSource();
    ns.buffer = noiseBuf;
    const bp = offline.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1480;
    bp.Q.value = 0.9;
    const ng = offline.createGain();
    ng.gain.setValueAtTime(0.0005, t);
    ng.gain.linearRampToValueAtTime(vel, t + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0005, Math.min(LOOP_DUR, t + 0.145));
    ns.connect(bp);
    bp.connect(ng);
    ng.connect(masterBus);
    ns.start(t, Math.random() * 0.5);
    ns.stop(Math.min(LOOP_DUR, t + 0.16));
  };

  // Helper: Swung crisp muted lo-fi hi-hat
  const playHat = (t: number, vel = 0.1, open = false) => {
    const ns = offline.createBufferSource();
    ns.buffer = noiseBuf;
    const hp = offline.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5200;
    const lp = offline.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 9200;
    const g = offline.createGain();
    const dur = open ? 0.14 : 0.048;
    g.gain.setValueAtTime(0.0005, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0005, Math.min(LOOP_DUR, t + dur));
    ns.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(masterBus);
    ns.start(t, Math.random() * 0.8);
    ns.stop(Math.min(LOOP_DUR, t + dur + 0.02));
  };

  // Helper: Tight snappy pop clap layer for energetic YouTube bounce!
  const playClap = (t: number, vel = 0.28) => {
    [0, 0.011, 0.022].forEach((off, idx) => {
      const ns = offline.createBufferSource();
      ns.buffer = noiseBuf;
      const bp = offline.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 1.1;
      const g = offline.createGain();
      const dur = idx === 2 ? 0.13 : 0.032;
      g.gain.setValueAtTime(0.0005, t + off);
      g.gain.linearRampToValueAtTime(vel * (idx === 2 ? 1.0 : 0.55), t + off + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0005, Math.min(LOOP_DUR, t + off + dur));
      ns.connect(bp);
      bp.connect(g);
      g.connect(masterBus);
      ns.start(t + off, Math.random() * 0.4);
      ns.stop(Math.min(LOOP_DUR, t + off + dur + 0.02));
    });
  };

  // Helper: Bright sunlit electric-bell sparkle note (warm & catchy, never harsh!)
  const playSoulSparkle = (midi: number, t: number, dur: number, vel: number, panVal = 0.25) => {
    const osc = offline.createOscillator();
    const osc2 = offline.createOscillator();
    const g = offline.createGain();
    const p = offline.createStereoPanner();
    const freq = midiToHz(midi);
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);
    const o2g = offline.createGain();
    o2g.gain.value = 0.16;
    g.gain.setValueAtTime(0.0005, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, Math.min(LOOP_DUR, t + dur));
    p.pan.value = panVal;
    osc.connect(g);
    osc2.connect(o2g);
    o2g.connect(g);
    g.connect(p);
    p.connect(masterBus);
    osc.start(t);
    osc2.start(t);
    osc.stop(Math.min(LOOP_DUR, t + dur + 0.03));
    osc2.stop(Math.min(LOOP_DUR, t + dur + 0.03));
  };

  // ── Arrange 4 Bright, Catchy Bars (seamlessly wraps back into Bar 0!) ──
  const sparklePatterns: [number, number, number][] = [
    [0, 0.0, 76], [0, 0.75, 79], [0, 1.5, 81], [0, 2.5, 79], [0, 3.25, 76],
    [1, 0.0, 74], [1, 0.75, 76], [1, 1.5, 79], [1, 2.5, 81], [1, 3.5, 79],
    [2, 0.0, 76], [2, 1.0, 79], [2, 2.0, 83], [2, 3.0, 79],
    [3, 0.0, 76], [3, 0.75, 74], [3, 1.5, 72], [3, 2.5, 76], [3, 3.5, 79],
  ];

  for (let bar = 0; bar < LOOP_BARS; bar++) {
    const b0 = bar * BAR_SEC;
    const bassRoot = NEO_SOUL_BASS[bar];

    // Energetic sunlit Rhodes stabs (downbeat + upbeat off-beat syncopation = instant bounce!)
    if (variant !== 'soft') {
      playRhodesChord(bar, b0, BEAT_SEC * 1.15, variant === 'hook' ? 0.76 : 0.66, 0.014);
      playRhodesChord(bar, b0 + BEAT_SEC * 1.5, BEAT_SEC * 0.9, variant === 'hook' ? 0.62 : 0.52, 0.012);
      playRhodesChord(bar, b0 + BEAT_SEC * 2.5, BEAT_SEC * 1.05, variant === 'hook' ? 0.68 : 0.58, 0.014);
      if (variant === 'hook') {
        playRhodesChord(bar, b0 + BEAT_SEC * 3.5, BEAT_SEC * 0.48, 0.52, 0.01);
      }
    } else {
      playRhodesChord(bar, b0, BEAT_SEC * 2.2, 0.58, 0.032);
      playRhodesChord(bar, b0 + BEAT_SEC * 2.0, BEAT_SEC * 2.0, 0.42, 0.032);
    }

    // Punchy bouncy bassline (moves cleanly with the upbeat drums!)
    playBass(bassRoot, b0, BEAT_SEC * 0.92, variant === 'soft' ? 0.34 : 0.52);
    if (variant !== 'soft') {
      playBass(bassRoot + 12, b0 + BEAT_SEC * 0.95, BEAT_SEC * 0.42, 0.28);
      playBass(bassRoot, b0 + BEAT_SEC * 1.5, BEAT_SEC * 0.85, 0.44);
      playBass(bassRoot + 7, b0 + BEAT_SEC * 2.5, BEAT_SEC * 0.78, 0.42);
      playBass(bassRoot + 12, b0 + BEAT_SEC * 3.5, BEAT_SEC * 0.42, 0.32);
    }

    // Bright Modern Chill-Pop Drums (omitted in soft emotional breakdown!)
    if (variant !== 'soft') {
      // Energetic 4-on-the-pocket bounce kick
      playKick(b0 + 0.0, variant === 'hook' ? 0.84 : 0.72);
      playKick(b0 + BEAT_SEC * 1.5, variant === 'hook' ? 0.64 : 0.52);
      playKick(b0 + BEAT_SEC * 2.0, variant === 'hook' ? 0.78 : 0.62);
      if (bar % 2 === 1) {
        playKick(b0 + BEAT_SEC * 3.5, 0.56);
      }

      // Snappy snare + tight clap on 2 & 4 (instant feel-good energy!)
      playSnare(b0 + BEAT_SEC * 1.0, variant === 'hook' ? 0.42 : 0.34);
      playSnare(b0 + BEAT_SEC * 3.0, variant === 'hook' ? 0.44 : 0.36);
      playClap(b0 + BEAT_SEC * 1.0, variant === 'hook' ? 0.32 : 0.22);
      playClap(b0 + BEAT_SEC * 3.0, variant === 'hook' ? 0.34 : 0.24);

      // Crisp bouncy hi-hats & sunlit shaker groove
      for (let e = 0; e < 8; e++) {
        const ht = b0 + e * (BEAT_SEC * 0.5) + (e % 2 === 1 ? 0.014 : 0);
        if (ht < LOOP_DUR - 0.04) {
          const isOpen = variant === 'hook' && (e === 2 || e === 6) && bar % 2 === 1;
          const vel = e % 2 === 0 ? (variant === 'hook' ? 0.16 : 0.11) : (variant === 'hook' ? 0.11 : 0.075);
          playHat(ht, vel, isOpen);
        }
      }
    }
  }

  // Catchy bright sunlit bell-sparkle motif floating gently over the upbeat groove
  if (variant !== 'soft') {
    sparklePatterns.forEach(([bar, off, midi], i) => {
      const t = bar * BAR_SEC + off * BEAT_SEC;
      playSoulSparkle(midi, t, BEAT_SEC * 0.85, variant === 'hook' ? 0.095 : 0.072, i % 2 === 0 ? 0.32 : -0.32);
    });
  }

  return await offline.startRendering();
}

export type MoodStingKind =
  | 'comic-snatch'
  | 'sad-drop'
  | 'warm-swell'
  | 'reveal-sparkle'
  | 'bet-sting'
  | 'celebration';

export class VideoSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicMoodFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private exportDest: MediaStreamAudioDestinationNode | null = null;
  private freqBuf: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(128));

  private clipBuffers: Map<number, AudioBuffer> = new Map();
  private loadingPromises: Map<number, Promise<AudioBuffer | null>> = new Map();
  private onLoadState?: (loadedIndices: number[]) => void;

  // Pre-baked stereo lo-fi buffers + active native looping sources (ZERO skipping on mobile!)
  private lofiBuffers: Partial<Record<LofiVariant, AudioBuffer>> = {};
  private lofiBakePromise: Promise<void> | null = null;
  private lofiSources: Partial<Record<LofiVariant, AudioBufferSourceNode>> = {};
  private lofiGains: Partial<Record<LofiVariant, GainNode>> = {};
  private activeVariant: LofiVariant = 'hook';
  private lofiRunning = false;

  private activeSource: AudioBufferSourceNode | null = null;
  private isPlayingVoice = false;
  private clipStartCtxTime: number | null = null;
  private clipStartOffset = 0;
  private clipDuration = 0;
  private playbackRate = 1;

  // Broadcast-calibrated loudness against real narration WAVs (~-15 dBFS RMS)
  private masterVolume = 0.96;
  private musicLevel = 0.56;
  private sfxLevel = 0.88;
  private muted = false;
  private musicEnabled = true;
  private sfxEnabled = true;

  private currentTrack: LofiTrackId = 'bet-bounce';
  private moodLevelMul = 1.0;
  private sparseMode = false;
  private noiseBuffer: AudioBuffer | null = null;
  private smoothedAmp = 0;

  setLoadListener(cb: (loaded: number[]) => void) {
    this.onLoadState = cb;
  }

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      // latencyHint: 'playback' allocates a larger smooth buffer so Android phones never crackle/skip!
      try {
        this.ctx = new AudioCtx({ latencyHint: 'playback' });
      } catch {
        this.ctx = new AudioCtx();
      }

      this.masterGain = this.ctx.createGain();
      this.voiceGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      const masterComp = this.ctx.createDynamicsCompressor();
      masterComp.threshold.value = -10;
      masterComp.knee.value = 16;
      masterComp.ratio.value = 2.6;
      masterComp.attack.value = 0.015;
      masterComp.release.value = 0.2;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.55;
      this.freqBuf = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.exportDest = this.ctx.createMediaStreamDestination();

      this.voiceGain.gain.value = 1.0;
      this.musicGain.gain.value = this.musicEnabled ? this.musicLevel : 0;
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxLevel : 0;
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;

      this.musicMoodFilter = this.ctx.createBiquadFilter();
      this.musicMoodFilter.type = 'lowpass';
      this.musicMoodFilter.frequency.value = 7200;
      this.musicMoodFilter.Q.value = 0.45;

      // Gentle vocal pocket so narrator always stays crisp while warm lo-fi fills the room!
      const vocalPocket = this.ctx.createBiquadFilter();
      vocalPocket.type = 'peaking';
      vocalPocket.frequency.value = 2300;
      vocalPocket.Q.value = 1.1;
      vocalPocket.gain.value = -2.8;

      this.voiceGain.connect(this.analyser);
      this.analyser.connect(masterComp);

      this.musicGain.connect(this.musicMoodFilter);
      this.musicMoodFilter.connect(vocalPocket);
      vocalPocket.connect(masterComp);

      this.sfxGain.connect(masterComp);
      masterComp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.exportDest);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = ctx.sampleRate * 1.0;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** Pre-bake all 3 cohesive neo-soul lo-fi loops once in background (fast & zero playback CPU!). */
  private ensureLofiBaked(): Promise<void> {
    if (this.lofiBuffers.hook && this.lofiBuffers.groove && this.lofiBuffers.soft) {
      return Promise.resolve();
    }
    if (!this.lofiBakePromise) {
      this.lofiBakePromise = (async () => {
        try {
          const [hook, groove, soft] = await Promise.all([
            bakeLofiLoop('hook'),
            bakeLofiLoop('groove'),
            bakeLofiLoop('soft'),
          ]);
          this.lofiBuffers = { hook, groove, soft };
        } catch {
          // ignore
        } finally {
          this.lofiBakePromise = null;
        }
      })();
    }
    return this.lofiBakePromise;
  }

  getExportAudioTrack(): MediaStreamTrack | null {
    this.ensureContext();
    const tracks = this.exportDest?.stream.getAudioTracks();
    return tracks && tracks.length > 0 ? tracks[0] : null;
  }

  async loadClip(index: number): Promise<AudioBuffer | null> {
    if (index < 0 || index >= CLIPS.length) return null;
    if (this.clipBuffers.has(index)) return this.clipBuffers.get(index)!;
    if (this.loadingPromises.has(index)) return this.loadingPromises.get(index)!;

    const ctx = this.ensureContext();
    const promise = (async () => {
      try {
        const res = await fetch(CLIPS[index].audioUrl);
        if (!res.ok) return null;
        const ab = await res.arrayBuffer();
        let buffer = parsePcmWav(ctx, ab);
        if (!buffer) buffer = await ctx.decodeAudioData(ab.slice(0));
        this.clipBuffers.set(index, buffer);
        this.onLoadState?.(Array.from(this.clipBuffers.keys()));
        return buffer;
      } catch {
        return null;
      } finally {
        this.loadingPromises.delete(index);
      }
    })();

    this.loadingPromises.set(index, promise);
    return promise;
  }

  prefetchAllInBackground() {
    void (async () => {
      for (let i = 0; i < CLIPS.length; i++) await this.loadClip(i);
    })();
  }

  isClipLoaded(index: number): boolean {
    return this.clipBuffers.has(index);
  }

  setVolume(v: number) {
    this.masterVolume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.04);
    }
  }

  setMusicVolume(v: number) {
    this.musicLevel = Math.max(0, Math.min(1, v));
    if (this.musicGain && this.ctx && this.musicEnabled) {
      const target = this.musicLevel * this.moodLevelMul * (this.isPlayingVoice ? 0.72 : 1.0);
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.04);
    }
  }

  setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      const target = enabled ? this.musicLevel * this.moodLevelMul * (this.isPlayingVoice ? 0.72 : 1.0) : 0;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.14);
    }
  }

  setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? this.sfxLevel : 0, this.ctx.currentTime, 0.05);
    }
  }

  setPlaybackRate(rate: number) {
    if (this.isPlayingVoice && this.ctx && this.clipStartCtxTime !== null) {
      const current = this.clipStartOffset + (this.ctx.currentTime - this.clipStartCtxTime) * this.playbackRate;
      this.clipStartOffset = Math.max(0, Math.min(this.clipDuration, current));
      this.clipStartCtxTime = this.ctx.currentTime;
    }
    this.playbackRate = rate;
    if (this.activeSource) this.activeSource.playbackRate.value = rate;
  }

  getCurrentClipTime(): number | null {
    if (!this.isPlayingVoice || !this.ctx || this.clipStartCtxTime === null) return null;
    const t = this.clipStartOffset + (this.ctx.currentTime - this.clipStartCtxTime) * this.playbackRate;
    return Math.max(0, Math.min(this.clipDuration || t, t));
  }

  async playClipFrom(clipIndex: number, offsetSec: number, onEnded?: () => void): Promise<boolean> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // continue
      }
    }
    this.stopVoice();
    const [buf] = await Promise.all([this.loadClip(clipIndex), this.ensureLofiBaked()]);
    if (!buf) return false;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = this.playbackRate;
    src.connect(this.voiceGain!);

    const safeOffset = Math.max(0, Math.min(buf.duration - 0.05, offsetSec));
    this.isPlayingVoice = true;
    this.activeSource = src;
    this.clipDuration = buf.duration;
    this.clipStartOffset = safeOffset;
    this.clipStartCtxTime = ctx.currentTime;

    src.onended = () => {
      if (this.activeSource === src) {
        this.activeSource = null;
        this.isPlayingVoice = false;
        this.clipStartCtxTime = null;
        onEnded?.();
      }
    };

    src.start(0, safeOffset);
    this.setTrack(CLIPS[clipIndex].trackId);
    this.startMusicLoop();
    this.duckMusic(true);
    return true;
  }

  stopVoice() {
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // ignore
      }
      this.activeSource = null;
    }
    this.isPlayingVoice = false;
    this.clipStartCtxTime = null;
    this.duckMusic(false);
  }

  pauseAll() {
    this.stopVoice();
    this.stopMusicLoop();
  }

  getVoiceAmplitude(): number {
    if (!this.analyser || !this.isPlayingVoice) {
      this.smoothedAmp *= 0.8;
      return this.smoothedAmp;
    }
    this.analyser.getByteTimeDomainData(this.freqBuf);
    let sum = 0;
    for (let i = 0; i < this.freqBuf.length; i++) {
      const v = (this.freqBuf[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / this.freqBuf.length);
    const norm = Math.min(1, Math.max(0, (rms - 0.022) * 7.6));
    this.smoothedAmp = this.smoothedAmp * 0.4 + norm * 0.6;
    return this.smoothedAmp;
  }

  private duckMusic(voiceActive: boolean) {
    if (!this.musicGain || !this.ctx || !this.musicEnabled) return;
    const base = this.musicLevel * this.moodLevelMul;
    this.musicGain.gain.setTargetAtTime(voiceActive ? base * 0.48 : base, this.ctx.currentTime, 0.24);
  }

  private applyVariantCrossfade(variant: LofiVariant, fadeSec = 0.45) {
    this.activeVariant = variant;
    if (!this.ctx || !this.lofiRunning) return;
    const variants: LofiVariant[] = ['hook', 'groove', 'soft'];
    for (const v of variants) {
      const gn = this.lofiGains[v];
      if (gn) {
        gn.gain.setTargetAtTime(v === variant ? 1.0 : 0.0, this.ctx.currentTime, Math.max(0.18, fadeSec));
      }
    }
  }

  /** Smooth phase-locked crossfade between pre-baked stereo lo-fi loops (ZERO skipping!). */
  setMusicMood(opts: {
    trackId: LofiTrackId;
    levelMul?: number;
    filterHz?: number;
    sparse?: boolean;
    fadeSec?: number;
    voiceActive?: boolean;
  }) {
    this.currentTrack = opts.trackId;
    this.moodLevelMul = opts.levelMul ?? 1.0;
    this.sparseMode = Boolean(opts.sparse);
    const fade = Math.max(0.2, opts.fadeSec ?? 0.45);
    const variant = trackToVariant(opts.trackId, this.sparseMode);

    this.applyVariantCrossfade(variant, fade);

    if (this.ctx && this.musicGain && this.musicEnabled) {
      const duck = opts.voiceActive ? 0.48 : 1.0;
      const target = Math.max(0.01, this.musicLevel * this.moodLevelMul * duck);
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, fade);
    }
    if (this.ctx && this.musicMoodFilter && opts.filterHz !== undefined) {
      this.musicMoodFilter.frequency.setTargetAtTime(
        Math.max(1100, Math.min(9000, opts.filterHz)),
        this.ctx.currentTime,
        fade
      );
    }
  }

  playMoodSting(kind: MoodStingKind) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;
    const now = ctx.currentTime;

    const playTone = (
      midi: number,
      delay: number,
      dur: number,
      amp: number,
      type: OscillatorType = 'triangle',
      cutHz = 4200
    ) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(midiToHz(midi), now + delay);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutHz, now + delay);
      g.gain.setValueAtTime(0.0008, now + delay);
      g.gain.linearRampToValueAtTime(amp, now + delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + delay + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.04);
    };

    const popNoise = (delay: number, dur: number, freq: number, amp: number, q = 0.8) => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, now + delay);
      g.gain.linearRampToValueAtTime(amp, now + delay + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, now + delay + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain!);
      src.start(now + delay);
      src.stop(now + delay + dur + 0.03);
    };

    if (kind === 'celebration') {
      // Big unmistakable YouTube celebration moment: confetti pop + sparkle glissando + triumphant chord!
      popNoise(0.0, 0.16, 1800, 0.34, 0.65);
      popNoise(0.05, 0.28, 4200, 0.22, 0.9);
      [65, 69, 72, 76, 79, 81, 84, 88].forEach((m, i) =>
        playTone(m, i * 0.042, 0.72, 0.15, 'triangle', 5800)
      );
      [53, 60, 65, 69, 72, 76].forEach((m) =>
        playTone(m, 0.12, 1.15, 0.12, 'triangle', 4600)
      );
      playTone(89, 0.28, 0.95, 0.2, 'sine', 6400);
      playTone(93, 0.38, 1.05, 0.18, 'sine', 6400);
    } else if (kind === 'comic-snatch') {
      playTone(69, 0, 0.14, 0.24, 'triangle', 3200);
      playTone(76, 0.055, 0.18, 0.26, 'triangle', 3600);
    } else if (kind === 'warm-swell') {
      [53, 57, 60, 64, 67, 72].forEach((m, i) => playTone(m, i * 0.055, 1.5, 0.11, 'sine', 2800));
    } else if (kind === 'sad-drop') {
      playTone(67, 0, 0.7, 0.16, 'triangle', 1600);
      playTone(64, 0.3, 0.85, 0.14, 'triangle', 1500);
      playTone(57, 0.6, 1.3, 0.17, 'sine', 1400);
    } else if (kind === 'reveal-sparkle') {
      [65, 69, 72, 76, 79, 84, 88].forEach((m, i) => playTone(m, i * 0.048, 0.92, 0.12, 'sine', 5200));
    } else if (kind === 'bet-sting') {
      [60, 64, 67, 72].forEach((m, i) => playTone(m, i * 0.05, 0.42, 0.18, 'triangle', 4200));
      playTone(79, 0.18, 0.68, 0.2, 'sine', 5200);
    }
  }

  setTrack(trackId: LofiTrackId) {
    this.currentTrack = trackId;
    const v = trackToVariant(trackId, this.sparseMode);
    this.applyVariantCrossfade(v, 0.45);
  }

  /** Starts all 3 phase-locked native looping lo-fi AudioBufferSourceNodes (ZERO skipping!). */
  startMusicLoop() {
    if (this.lofiRunning) return;
    const ctx = this.ensureContext();
    if (!this.lofiBuffers.hook) {
      void this.ensureLofiBaked().then(() => {
        if (this.isPlayingVoice && !this.lofiRunning) {
          this.startMusicLoop();
        }
      });
      return;
    }

    const startAt = ctx.currentTime + 0.02;
    const variants: LofiVariant[] = ['hook', 'groove', 'soft'];
    this.activeVariant = trackToVariant(this.currentTrack, this.sparseMode);

    for (const v of variants) {
      const buf = this.lofiBuffers[v];
      if (!buf) continue;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gn = ctx.createGain();
      gn.gain.setValueAtTime(v === this.activeVariant ? 1.0 : 0.0, startAt);
      src.connect(gn);
      gn.connect(this.musicGain!);
      src.start(startAt);
      this.lofiSources[v] = src;
      this.lofiGains[v] = gn;
    }
    this.lofiRunning = true;
  }

  stopMusicLoop() {
    if (!this.lofiRunning) return;
    const variants: LofiVariant[] = ['hook', 'groove', 'soft'];
    for (const v of variants) {
      const src = this.lofiSources[v];
      if (src) {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }
      const gn = this.lofiGains[v];
      if (gn) {
        try {
          gn.disconnect();
        } catch {
          // ignore
        }
      }
    }
    this.lofiSources = {};
    this.lofiGains = {};
    this.lofiRunning = false;
  }

  playSfx(id: SfxId, volume = 0.56) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.08, Math.min(1, volume));

    const tone = (freqA: number, freqB: number, dur: number, type: OscillatorType = 'sine', delay = 0, amp = 0.24) => {
      const osc = ctx.createOscillator();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqA, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqB), now + delay + dur);
      f.type = 'lowpass';
      f.frequency.value = 3000;
      g.gain.setValueAtTime(0.001, now + delay);
      g.gain.linearRampToValueAtTime(amp * vol, now + delay + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(f);
      f.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.025);
    };

    const noise = (dur: number, freq: number, q = 1.1, delay = 0, amp = 0.24) => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(amp * vol, now + delay);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxGain!);
      src.start(now + delay);
      src.stop(now + delay + dur + 0.025);
    };

    switch (id) {
      case 'chime':
        tone(587, 587, 0.36, 'triangle', 0, 0.2);
        tone(880, 880, 0.52, 'sine', 0.08, 0.22);
        break;
      case 'notify':
        tone(880, 880, 0.14, 'sine', 0, 0.2);
        tone(1318, 1318, 0.25, 'sine', 0.07, 0.22);
        break;
      case 'sparkle':
        [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, f * 1.02, 0.3, 'sine', i * 0.055, 0.14));
        break;
      case 'ding-yes':
        tone(784, 784, 0.24, 'triangle', 0, 0.22);
        tone(1046, 1046, 0.4, 'sine', 0.07, 0.24);
        break;
      case 'victory-chord':
        [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.8, 'sine', i * 0.05, 0.16));
        break;
      case 'buzz-no':
        tone(220, 185, 0.18, 'triangle', 0, 0.2);
        tone(185, 145, 0.24, 'triangle', 0.11, 0.18);
        break;
      case 'pop':
      case 'bubble-pop':
        tone(340, 780, 0.08, 'sine', 0, 0.24);
        break;
      case 'boing':
        tone(220, 520, 0.16, 'sine', 0, 0.22);
        tone(520, 290, 0.14, 'sine', 0.12, 0.16);
        break;
      case 'record-scratch':
        tone(620, 190, 0.12, 'triangle', 0, 0.16);
        noise(0.12, 1600, 2.2, 0, 0.18);
        break;
      case 'door-latch':
        noise(0.08, 950, 1.8, 0, 0.26);
        tone(170, 75, 0.11, 'triangle', 0.05, 0.28);
        break;
      case 'footstep':
        tone(128, 64, 0.065, 'triangle', 0, 0.22);
        noise(0.048, 560, 1.5, 0, 0.14);
        break;
      case 'spoon-clink':
        tone(2640, 2580, 0.24, 'sine', 0, 0.2);
        tone(3520, 3490, 0.2, 'sine', 0.06, 0.16);
        break;
      case 'freezer-chill':
        noise(0.45, 4200, 0.7, 0, 0.16);
        tone(1200, 1860, 0.38, 'sine', 0.04, 0.14);
        break;
      case 'tap-desk':
        tone(230, 90, 0.08, 'triangle', 0, 0.36);
        noise(0.06, 1400, 2.0, 0, 0.24);
        break;
      case 'splat-beet':
        tone(380, 110, 0.2, 'triangle', 0, 0.22);
        noise(0.15, 780, 1.5, 0.02, 0.28);
        tone(680, 310, 0.16, 'sine', 0.1, 0.18);
        break;
      case 'scrub':
        noise(0.18, 2200, 1.2, 0, 0.2);
        noise(0.16, 2600, 1.2, 0.22, 0.18);
        break;
      case 'bell-ring':
        tone(1320, 1320, 0.32, 'sine', 0, 0.22);
        tone(1760, 1760, 0.42, 'sine', 0.12, 0.18);
        break;
      case 'school-bell':
        for (let i = 0; i < 6; i++) tone(1480, 1440, 0.075, 'triangle', i * 0.08, 0.14);
        break;
      case 'pencil-drop':
        tone(680, 380, 0.08, 'triangle', 0, 0.26);
        tone(520, 340, 0.06, 'triangle', 0.1, 0.2);
        break;
      case 'camera-shutter':
        noise(0.07, 3200, 1.0, 0, 0.3);
        noise(0.1, 1800, 1.3, 0.07, 0.2);
        break;
      case 'page-flip':
        noise(0.18, 1600, 0.8, 0, 0.2);
        break;
      case 'whoosh':
        noise(0.28, 1150, 0.85, 0, 0.24);
        tone(220, 560, 0.16, 'sine', 0, 0.1);
        break;
      case 'swoosh-soft':
        noise(0.22, 900, 0.7, 0, 0.18);
        break;
    }
  }
}

export const soundEngine = new VideoSoundEngine();
