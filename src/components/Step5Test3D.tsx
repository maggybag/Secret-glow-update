import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Captions,
  Film,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MoodStingKind, soundEngine } from '../video/soundEngine';
import { CLIPS } from '../video/storyboard';
import { LofiTrackId, SfxId } from '../video/types';
import {
  ACT1_DURATION,
  ACT12_DURATION,
  ACT123_DURATION,
  ACT2_DURATION,
  ACT3_DURATION,
  getStep5BeatMeta,
  OUT_H,
  OUT_W,
  Step5BeatMeta,
  Step5Director3D,
} from '../video3d/step5Director';

const CLIP_DURS = [
  CLIPS[0].duration, // 32.15s
  CLIPS[1].duration, // 57.78s
  CLIPS[2].duration, // 63.57s
  CLIPS[3].duration, // 161.10s
  CLIPS[4].duration, // 112.35s
  CLIPS[5].duration, // 159.70s
];

type PlayScope = 'act3' | 'clip5' | 'clip6' | 'act2' | 'clip4' | 'act1' | 'all';

interface ScopeSpec {
  clips: number[];
  duration: number;
  startLabel: string;
}

const SCOPE_SPECS: Record<PlayScope, ScopeSpec> = {
  act3: { clips: [4, 5], duration: ACT3_DURATION, startLabel: 'PLAY ACT 3' },
  clip5: { clips: [4], duration: CLIP_DURS[4], startLabel: 'PLAY CLIP 5' },
  clip6: { clips: [5], duration: CLIP_DURS[5], startLabel: 'PLAY CLIP 6' },
  act2: { clips: [2, 3], duration: ACT2_DURATION, startLabel: 'PLAY ACT 2' },
  clip4: { clips: [3], duration: CLIP_DURS[3], startLabel: 'PLAY CLIP 4' },
  act1: { clips: [0, 1], duration: ACT1_DURATION, startLabel: 'PLAY ACT 1' },
  all: { clips: [0, 1, 2, 3, 4, 5], duration: ACT123_DURATION, startLabel: 'PLAY ACTS 1–3' },
};

interface MusicCue {
  id: string;
  at: number;
  label: string;
  trackId: LofiTrackId;
  levelMul: number;
  filterHz: number;
  sparse: boolean;
  fadeSec: number;
}

interface FoleyCue {
  at: number;
  sfx?: SfxId;
  sting?: MoodStingKind;
  vol?: number;
}

// Bright, sunny, energetic viral storytime chill-pop cues (Fmaj9 -> G6/9 -> Em9 -> Am9 @ 104 BPM):
// Open airy mix, snappy claps/hats, cohesive flow (~4–5 smooth crossfades per clip, zero jumping).
const MUSIC_CUES: Record<number, MusicCue[]> = {
  0: [
    { id: 'c1-m1', at: 0.0, label: 'Upbeat Chill-Pop • Front Door', trackId: 'bet-bounce', levelMul: 0.98, filterHz: 7600, sparse: false, fadeSec: 0.3 },
    { id: 'c1-m2', at: 18.75, label: 'Soft Reflection Keys • Classroom', trackId: 'morning-haze', levelMul: 0.85, filterHz: 1900, sparse: true, fadeSec: 0.55 },
  ],
  1: [
    { id: 'c2-m1', at: 0.0, label: 'Upbeat Chill-Pop • Lunch & Bet', trackId: 'bet-bounce', levelMul: 0.98, filterHz: 7600, sparse: false, fadeSec: 0.32 },
    { id: 'c2-m2', at: 19.7, label: 'Sunlit Glow Groove • Day 30 & Hacks', trackId: 'glow-groove', levelMul: 0.98, filterHz: 6800, sparse: false, fadeSec: 0.45 },
    { id: 'c2-m3', at: 43.4, label: 'Peak Energy Drop • Day 5 Teaser', trackId: 'bet-bounce', levelMul: 1.0, filterHz: 7800, sparse: false, fadeSec: 0.25 },
    { id: 'c2-m4', at: 47.9, label: 'Bright Finale • Let’s Fix It!', trackId: 'glow-groove', levelMul: 1.0, filterHz: 7400, sparse: false, fadeSec: 0.45 },
  ],
  2: [
    { id: 'c3-m1', at: 0.0, label: 'Bright Morning Bounce • Spoons', trackId: 'bet-bounce', levelMul: 0.96, filterHz: 7200, sparse: false, fadeSec: 0.35 },
    { id: 'c3-m2', at: 15.4, label: 'Warning Drop • No Bare Ice', trackId: 'morning-haze', levelMul: 0.88, filterHz: 2400, sparse: true, fadeSec: 0.35 },
    { id: 'c3-m3', at: 22.65, label: 'Sunlit Habit Groove • Freezer Routine', trackId: 'glow-groove', levelMul: 0.98, filterHz: 6800, sparse: false, fadeSec: 0.45 },
    { id: 'c3-m4', at: 46.5, label: 'Cheeky Kitchen Bounce • Mom Walks In', trackId: 'bet-bounce', levelMul: 0.98, filterHz: 7500, sparse: false, fadeSec: 0.3 },
    { id: 'c3-m5', at: 59.95, label: 'Radiant Celebration • Habit 1 Win', trackId: 'glow-groove', levelMul: 1.0, filterHz: 7600, sparse: false, fadeSec: 0.35 },
  ],
  3: [
    { id: 'c4-m1', at: 0.0, label: 'Warm Daylight Groove • Day 3 Skin', trackId: 'glow-groove', levelMul: 0.95, filterHz: 6400, sparse: false, fadeSec: 0.4 },
    { id: 'c4-m2', at: 13.2, label: 'Alert Dip • Skip Harsh Mixes', trackId: 'morning-haze', levelMul: 0.86, filterHz: 2200, sparse: true, fadeSec: 0.35 },
    { id: 'c4-m3', at: 22.1, label: 'Upbeat Chill-Pop • Oat & Honey Mask', trackId: 'bet-bounce', levelMul: 0.98, filterHz: 7200, sparse: false, fadeSec: 0.4 },
    { id: 'c4-m4', at: 56.6, label: 'Lively Bounce • Day 4 Classroom', trackId: 'bet-bounce', levelMul: 0.98, filterHz: 7600, sparse: false, fadeSec: 0.35 },
    { id: 'c4-m5', at: 82.6, label: 'Sunlit Glow Groove • Week 2 Lashes', trackId: 'glow-groove', levelMul: 0.98, filterHz: 7000, sparse: false, fadeSec: 0.5 },
    { id: 'c4-m6', at: 152.3, label: 'Radiant Finale • Glossy Lash Lift!', trackId: 'glow-groove', levelMul: 1.0, filterHz: 7800, sparse: false, fadeSec: 0.35 },
  ],
  4: [
    { id: 'c5-m1', at: 0.0, label: 'Playful Bounce • Habit 4 Beet Tint', trackId: 'bet-bounce', levelMul: 0.96, filterHz: 7200, sparse: false, fadeSec: 0.35 },
    { id: 'c5-m2', at: 10.3, label: 'Soft Caution Dip • Lip Care', trackId: 'morning-haze', levelMul: 0.88, filterHz: 2400, sparse: true, fadeSec: 0.35 },
    { id: 'c5-m3', at: 26.7, label: 'Upbeat Chill-Pop • Kitchen Beet Hunt', trackId: 'glow-groove', levelMul: 0.98, filterHz: 7000, sparse: false, fadeSec: 0.4 },
    { id: 'c5-m4', at: 46.6, label: 'High-Energy Panic • Day 5 Fail!', trackId: 'bet-bounce', levelMul: 1.0, filterHz: 7800, sparse: false, fadeSec: 0.25 },
    { id: 'c5-m5', at: 82.4, label: 'Warm Daylight Groove • Natural Flush', trackId: 'glow-groove', levelMul: 0.96, filterHz: 6900, sparse: false, fadeSec: 0.5 },
    { id: 'c5-m6', at: 94.1, label: 'Interactive Poll Groove • A or B?', trackId: 'bet-bounce', levelMul: 0.96, filterHz: 7300, sparse: false, fadeSec: 0.4 },
  ],
  5: [
    { id: 'c6-m1', at: 0.0, label: 'Sunlit Week 3 • All 5 Hair Types', trackId: 'glow-groove', levelMul: 0.98, filterHz: 7200, sparse: false, fadeSec: 0.4 },
    { id: 'c6-m2', at: 48.8, label: 'Cozy Evening Lofi • Night Scarf Wrap', trackId: 'morning-haze', levelMul: 0.9, filterHz: 3200, sparse: true, fadeSec: 0.45 },
    { id: 'c6-m3', at: 69.1, label: 'Fresh Scent Bounce • Habit 6', trackId: 'bet-bounce', levelMul: 0.98, filterHz: 7400, sparse: false, fadeSec: 0.35 },
    { id: 'c6-m4', at: 121.1, label: 'Sunday Closet Groove • Habit 7', trackId: 'glow-groove', levelMul: 0.98, filterHz: 7200, sparse: false, fadeSec: 0.45 },
    { id: 'c6-m5', at: 151.3, label: 'Act 3 Finale • All 7 Habits Ready!', trackId: 'glow-groove', levelMul: 1.0, filterHz: 7800, sparse: false, fadeSec: 0.3 },
  ],
};

const FOLEY_CUES: Record<number, FoleyCue[]> = {
  0: [
    { at: 0.45, sfx: 'footstep', vol: 0.26 },
    { at: 1.0, sfx: 'footstep', vol: 0.24 },
    { at: 1.55, sfx: 'footstep', vol: 0.26 },
    { at: 2.05, sfx: 'footstep', vol: 0.2 },
    { at: 5.18, sfx: 'footstep', vol: 0.3 },
    { at: 5.62, sfx: 'footstep', vol: 0.3 },
    { at: 6.02, sfx: 'footstep', vol: 0.26 },
    { at: 6.42, sting: 'comic-snatch' },
    { at: 21.0, sting: 'warm-swell' },
    { at: 30.25, sting: 'sad-drop' },
  ],
  1: [
    { at: 5.15, sfx: 'boing', vol: 0.48 },
    { at: 9.15, sting: 'bet-sting' },
    { at: 16.74, sfx: 'pop', vol: 0.6 },
    { at: 16.82, sting: 'celebration' },
    { at: 17.42, sting: 'bet-sting' },
    { at: 19.74, sting: 'reveal-sparkle' },
    { at: 20.3, sfx: 'footstep', vol: 0.26 },
    { at: 20.78, sfx: 'footstep', vol: 0.26 },
    { at: 21.26, sfx: 'footstep', vol: 0.26 },
    { at: 43.48, sfx: 'whoosh', vol: 0.55 },
    { at: 43.8, sfx: 'footstep', vol: 0.26 },
    { at: 44.1, sfx: 'footstep', vol: 0.26 },
    { at: 44.4, sfx: 'footstep', vol: 0.26 },
    { at: 44.7, sfx: 'footstep', vol: 0.24 },
    { at: 45.0, sfx: 'footstep', vol: 0.24 },
    { at: 54.45, sting: 'warm-swell' },
  ],
  2: [
    { at: 0.85, sfx: 'footstep', vol: 0.24 },
    { at: 1.5, sfx: 'footstep', vol: 0.24 },
    { at: 2.15, sfx: 'footstep', vol: 0.24 },
    { at: 9.55, sting: 'comic-snatch' },
    { at: 22.9, sfx: 'footstep', vol: 0.24 },
    { at: 23.4, sfx: 'footstep', vol: 0.24 },
    { at: 34.45, sting: 'reveal-sparkle' },
    { at: 46.9, sfx: 'footstep', vol: 0.26 },
    { at: 47.4, sfx: 'footstep', vol: 0.26 },
    { at: 47.9, sfx: 'footstep', vol: 0.26 },
    { at: 50.85, sfx: 'pop', vol: 0.5 },
    { at: 55.1, sting: 'warm-swell' },
    { at: 60.05, sting: 'celebration' },
  ],
  3: [
    { at: 8.9, sfx: 'footstep', vol: 0.24 },
    { at: 9.5, sfx: 'footstep', vol: 0.24 },
    { at: 10.1, sfx: 'footstep', vol: 0.24 },
    { at: 13.3, sting: 'sad-drop' },
    { at: 22.2, sting: 'reveal-sparkle' },
    { at: 51.6, sting: 'celebration' },
    { at: 59.5, sfx: 'footstep', vol: 0.26 },
    { at: 60.1, sfx: 'footstep', vol: 0.26 },
    { at: 60.7, sfx: 'footstep', vol: 0.26 },
    { at: 62.9, sting: 'comic-snatch' },
    { at: 74.7, sting: 'warm-swell' },
    { at: 82.9, sfx: 'footstep', vol: 0.25 },
    { at: 83.45, sfx: 'footstep', vol: 0.25 },
    { at: 84.0, sfx: 'footstep', vol: 0.25 },
    { at: 95.65, sting: 'reveal-sparkle' },
    { at: 121.05, sting: 'reveal-sparkle' },
    { at: 152.4, sting: 'celebration' },
  ],
  4: [
    { at: 10.4, sting: 'sad-drop' },
    { at: 27.1, sfx: 'footstep', vol: 0.24 },
    { at: 27.65, sfx: 'footstep', vol: 0.24 },
    { at: 42.8, sting: 'comic-snatch' },
    { at: 46.7, sting: 'bet-sting' },
    { at: 49.3, sfx: 'footstep', vol: 0.34 },
    { at: 49.65, sfx: 'footstep', vol: 0.34 },
    { at: 50.0, sfx: 'footstep', vol: 0.32 },
    { at: 56.3, sting: 'comic-snatch' },
    { at: 70.4, sfx: 'whoosh', vol: 0.5 },
    { at: 70.75, sfx: 'footstep', vol: 0.28 },
    { at: 71.1, sfx: 'footstep', vol: 0.28 },
    { at: 71.45, sfx: 'footstep', vol: 0.28 },
    { at: 85.1, sting: 'warm-swell' },
    { at: 88.95, sting: 'reveal-sparkle' },
    { at: 92.3, sting: 'celebration' },
    { at: 94.2, sting: 'reveal-sparkle' },
  ],
  5: [
    { at: 4.4, sting: 'reveal-sparkle' },
    { at: 21.4, sting: 'reveal-sparkle' },
    { at: 38.4, sting: 'warm-swell' },
    { at: 69.2, sting: 'bet-sting' },
    { at: 97.7, sting: 'reveal-sparkle' },
    { at: 121.2, sfx: 'pop', vol: 0.32 },
    { at: 127.2, sfx: 'footstep', vol: 0.22 },
    { at: 127.8, sfx: 'footstep', vol: 0.22 },
    { at: 128.4, sfx: 'footstep', vol: 0.22 },
    { at: 133.4, sfx: 'pop', vol: 0.28 },
    { at: 135.15, sting: 'reveal-sparkle' },
    { at: 137.4, sfx: 'pop', vol: 0.3 },
    { at: 142.85, sfx: 'pop', vol: 0.3 },
    { at: 146.65, sting: 'reveal-sparkle' },
    { at: 151.4, sting: 'celebration' },
  ],
};

function findActiveMusicCue(clipIdx: number, sec: number): MusicCue {
  const list = MUSIC_CUES[clipIdx] || MUSIC_CUES[0];
  let cur = list[0];
  for (const cue of list) {
    if (sec >= cue.at) cur = cue;
  }
  return cur;
}

function fmtSec(s: number): string {
  const cl = Math.max(0, s);
  const mins = Math.floor(cl / 60);
  const rem = cl % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`;
}

function scopeToGlobal(scope: PlayScope, localSec: number): { clipIdx: number; offsetSec: number } {
  const spec = SCOPE_SPECS[scope];
  let rem = Math.max(0, localSec);
  for (let i = 0; i < spec.clips.length; i++) {
    const idx = spec.clips[i];
    const dur = CLIP_DURS[idx];
    if (rem < dur || i === spec.clips.length - 1) {
      return { clipIdx: idx, offsetSec: Math.min(dur, Math.max(0, rem)) };
    }
    rem -= dur;
  }
  const last = spec.clips[spec.clips.length - 1];
  return { clipIdx: last, offsetSec: CLIP_DURS[last] };
}

function clipOffsetToScope(scope: PlayScope, clipIdx: number, offsetSec: number): number {
  const spec = SCOPE_SPECS[scope];
  let sum = 0;
  for (const idx of spec.clips) {
    if (idx === clipIdx) return sum + offsetSec;
    sum += CLIP_DURS[idx];
  }
  return offsetSec;
}

export const Step5Test3D: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const directorRef = useRef<Step5Director3D | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  const [scope, setScope] = useState<PlayScope>('act3');
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [displaySec, setDisplaySec] = useState(0);
  const [activeClipIdx, setActiveClipIdx] = useState(4);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [musicVol, setMusicVol] = useState(0.56);
  const [sfxOn, setSfxOn] = useState(true);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [activeBeat, setActiveBeat] = useState<Step5BeatMeta>(getStep5BeatMeta('c5-s1'));
  const [musicMoodLabel, setMusicMoodLabel] = useState(MUSIC_CUES[4][0].label);
  const [directorGen, setDirectorGen] = useState(0);
  const retryCountRef = useRef(0);

  const maxDuration = SCOPE_SPECS[scope].duration;

  const stRef = useRef({
    playing: false,
    scope: 'act3' as PlayScope,
    clipIdx: 4,
    offsetSec: 0,
    captionsOn: true,
    dirty: true,
    firedSfx: new Set<string>(),
    lastCueId: '',
    lastVoiceActive: false,
    lastFrameMs: 0,
    advancing: false,
  });

  useEffect(() => {
    stRef.current.scope = scope;
    stRef.current.dirty = true;
  }, [scope]);

  useEffect(() => {
    stRef.current.captionsOn = captionsOn;
    stRef.current.dirty = true;
  }, [captionsOn]);

  // Preload active scope WAVs cleanly without starving Android Chrome bandwidth!
  useEffect(() => {
    for (const idx of SCOPE_SPECS[scope].clips) {
      void soundEngine.loadClip(idx);
    }
  }, [scope]);

  const startClipAt = useCallback(async (targetClip: number, offsetSec: number) => {
    const st = stRef.current;
    st.clipIdx = targetClip;
    st.offsetSec = offsetSec;
    st.firedSfx.clear();
    st.lastCueId = '';
    st.advancing = true;
    setActiveClipIdx(targetClip);
    setDisplaySec(clipOffsetToScope(st.scope, targetClip, offsetSec));
    setHasStarted(true);
    if (directorRef.current) {
      setActiveBeat(directorRef.current.getBeatMeta(targetClip, offsetSec));
    }
    setIsLoadingAudio(!soundEngine.isClipLoaded(targetClip));

    soundEngine.ensureContext();
    const startCue = findActiveMusicCue(targetClip, offsetSec);
    const ok = await soundEngine.playClipFrom(targetClip, offsetSec, () => {
      if (!stRef.current.playing) return;
      const spec = SCOPE_SPECS[stRef.current.scope];
      const pos = spec.clips.indexOf(targetClip);
      if (pos >= 0 && pos < spec.clips.length - 1) {
        // Seamless auto-advance to next clip inside active scope!
        void startClipAt(spec.clips[pos + 1], 0);
      } else {
        stRef.current.playing = false;
        soundEngine.pauseAll();
        setIsPlaying(false);
        setDisplaySec(spec.duration);
      }
    });

    if (ok) {
      st.lastCueId = startCue.id;
      const clip = CLIPS[targetClip];
      const voiceActive = clip.subtitles.some((s) => offsetSec >= s.start && offsetSec < s.end);
      st.lastVoiceActive = voiceActive;
      soundEngine.setMusicMood({
        trackId: startCue.trackId,
        levelMul: startCue.levelMul,
        filterHz: startCue.filterHz,
        sparse: startCue.sparse,
        fadeSec: 0.45,
        voiceActive,
      });
      setMusicMoodLabel(startCue.label);
    }

    setIsLoadingAudio(false);
    st.advancing = false;
    st.lastFrameMs = performance.now();
    if (!ok) {
      st.playing = false;
      setIsPlaying(false);
    }
  }, []);

  // Build Three.js director and run smooth render loop (auto-recovers on mobile WebGL context loss)
  useEffect(() => {
    const director = new Step5Director3D();
    directorRef.current = director;

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let recoverTimer = 0;
    let lastUiSync = 0;

    director.setContextListener((lost) => {
      if (disposed) return;
      if (!lost) {
        retryCountRef.current = 0;
        clearTimeout(recoverTimer);
        stRef.current.dirty = true;
      } else if (retryCountRef.current < 2) {
        clearTimeout(recoverTimer);
        recoverTimer = window.setTimeout(() => {
          if (!disposed && director.isContextLost()) {
            retryCountRef.current += 1;
            setDirectorGen((g) => g + 1);
          }
        }, 700);
      }
    });

    const onVisibility = () => {
      if (document.hidden || disposed) return;
      if (director.isContextLost() && retryCountRef.current < 2) {
        retryCountRef.current += 1;
        setDirectorGen((g) => g + 1);
      } else {
        stRef.current.dirty = true;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const initialCtx = canvasRef.current?.getContext('2d', { alpha: false });
    if (initialCtx) {
      const st = stRef.current;
      const showOffset = st.playing || st.offsetSec > 0 ? st.offsetSec : 0.35;
      try {
        director.renderFrame(initialCtx, st.clipIdx, showOffset, 0, st.captionsOn);
      } catch {
        // retry on next tick
      }
      stRef.current.dirty = false;
    }

    const renderTick = (now: number) => {
      if (disposed) return;
      const st = stRef.current;
      const ctx = canvasRef.current?.getContext('2d', { alpha: false });

      if (st.playing && !st.advancing) {
        const audioTime = soundEngine.getCurrentClipTime();
        if (audioTime !== null) {
          st.offsetSec = audioTime;
        } else {
          const dt = st.lastFrameMs ? Math.min(0.1, (now - st.lastFrameMs) / 1000) : 0;
          st.offsetSec += dt;
        }

        const clip = CLIPS[st.clipIdx];
        const voiceActive = clip.subtitles.some((s) => st.offsetSec >= s.start && st.offsetSec < s.end);
        const cue = findActiveMusicCue(st.clipIdx, st.offsetSec);
        if (cue.id !== st.lastCueId || voiceActive !== st.lastVoiceActive) {
          const cueChanged = cue.id !== st.lastCueId;
          st.lastCueId = cue.id;
          st.lastVoiceActive = voiceActive;
          soundEngine.setMusicMood({
            trackId: cue.trackId,
            levelMul: cue.levelMul,
            filterHz: cue.filterHz,
            sparse: cue.sparse,
            fadeSec: cueChanged ? cue.fadeSec : 0.45,
            voiceActive,
          });
          if (cueChanged) {
            setMusicMoodLabel(cue.label);
          }
        }

        // Storyboard SFX cues
        for (const shot of clip.shots) {
          if (shot.sfx && st.offsetSec >= shot.start && st.offsetSec < shot.end) {
            for (const sfxCue of shot.sfx) {
              const key = `${shot.id}-${sfxCue.at}-${sfxCue.id}`;
              if (!st.firedSfx.has(key) && st.offsetSec >= shot.start + sfxCue.at) {
                st.firedSfx.add(key);
                soundEngine.playSfx(sfxCue.id, sfxCue.volume ?? 0.38);
              }
            }
          }
        }

        // Footsteps & musical punctuation stings
        const foley = FOLEY_CUES[st.clipIdx] || [];
        for (let fi = 0; fi < foley.length; fi++) {
          const fc = foley[fi];
          const fKey = `foley-${st.clipIdx}-${fi}`;
          if (!st.firedSfx.has(fKey) && st.offsetSec >= fc.at && st.offsetSec < fc.at + 0.35) {
            st.firedSfx.add(fKey);
            if (fc.sfx) soundEngine.playSfx(fc.sfx, fc.vol ?? 0.24);
            if (fc.sting) soundEngine.playMoodSting(fc.sting);
          }
        }

        if (now - lastUiSync > 180) {
          lastUiSync = now;
          setDisplaySec(clipOffsetToScope(st.scope, st.clipIdx, st.offsetSec));
          setActiveBeat(director.getBeatMeta(st.clipIdx, st.offsetSec));
        }

        st.dirty = true;
      }
      st.lastFrameMs = now;

      // Only draw WebGL + 2D composite when playing or explicitly dirty (seek/caption/scope)!
      if (ctx && st.dirty) {
        st.dirty = false;
        const showOffset = st.playing || st.offsetSec > 0 ? st.offsetSec : 0.35;
        const amp = st.playing ? soundEngine.getVoiceAmplitude() : 0;
        try {
          director.renderFrame(ctx, st.clipIdx, showOffset, amp, st.captionsOn);
        } catch {
          // keep animation loop alive after transient GPU hiccup
        }
      }

      if (director.isSoftwareGl) {
        timerId = window.setTimeout(() => renderTick(performance.now()), st.playing ? 80 : 120);
      } else if (!st.playing) {
        // Light idle check when paused so CPU stays completely quiet!
        timerId = window.setTimeout(() => renderTick(performance.now()), 90);
      } else {
        rafId = requestAnimationFrame(renderTick);
      }
    };

    timerId = window.setTimeout(() => renderTick(performance.now()), 60);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      clearTimeout(recoverTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      director.setContextListener(undefined);
      director.dispose();
      directorRef.current = null;
    };
  }, [directorGen]);

  useEffect(() => {
    return () => {
      soundEngine.pauseAll();
    };
  }, []);

  const togglePlay = useCallback(async () => {
    const st = stRef.current;
    if (st.playing) {
      st.playing = false;
      soundEngine.pauseAll();
      setIsPlaying(false);
      return;
    }
    const maxD = SCOPE_SPECS[st.scope].duration;
    const curScopeSec = clipOffsetToScope(st.scope, st.clipIdx, st.offsetSec);
    const restart = curScopeSec >= maxD - 0.2;
    const { clipIdx, offsetSec } = scopeToGlobal(st.scope, restart ? 0 : curScopeSec);
    st.playing = true;
    setIsPlaying(true);
    await startClipAt(clipIdx, offsetSec);
  }, [startClipAt]);

  const seekToScopeSec = useCallback(
    async (sec: number, targetScope?: PlayScope) => {
      const s = targetScope ?? stRef.current.scope;
      const maxD = SCOPE_SPECS[s].duration;
      const clamped = Math.max(0, Math.min(maxD - 0.05, sec));
      const { clipIdx, offsetSec } = scopeToGlobal(s, clamped);
      const st = stRef.current;
      st.scope = s;
      st.clipIdx = clipIdx;
      st.offsetSec = offsetSec;
      st.firedSfx.clear();
      st.lastCueId = '';
      st.dirty = true;
      setActiveClipIdx(clipIdx);
      setDisplaySec(clamped);
      setHasStarted(true);
      setMusicMoodLabel(findActiveMusicCue(clipIdx, offsetSec).label);
      if (directorRef.current) {
        setActiveBeat(directorRef.current.getBeatMeta(clipIdx, offsetSec));
      }
      if (st.playing) {
        await startClipAt(clipIdx, offsetSec);
      }
    },
    [startClipAt]
  );

  const handleScopeChange = (nextScope: PlayScope) => {
    setScope(nextScope);
    void seekToScopeSec(0, nextScope);
  };

  const handleRestart = () => {
    void seekToScopeSec(0);
    if (!stRef.current.playing) {
      void togglePlay();
    }
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = timelineRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    void seekToScopeSec(frac * maxDuration);
  };

  const boundaryTicks = useMemo(() => {
    const clips = SCOPE_SPECS[scope].clips;
    if (clips.length <= 1) return [];
    const ticks: { pct: number; label: string }[] = [];
    let acc = 0;
    for (let i = 0; i < clips.length - 1; i++) {
      acc += CLIP_DURS[clips[i]];
      ticks.push({
        pct: (acc / maxDuration) * 100,
        label: `Clip ${clips[i + 1] + 1} (${fmtSec(acc)})`,
      });
    }
    return ticks;
  }, [scope, maxDuration]);

  const visibleChips = useMemo(() => {
    const spec = SCOPE_SPECS[scope];
    const items: {
      id: string;
      clipIdx: number;
      scopeStart: number;
      meta: Step5BeatMeta;
    }[] = [];
    let acc = 0;
    for (const cIdx of spec.clips) {
      for (const sh of CLIPS[cIdx].shots) {
        items.push({
          id: sh.id,
          clipIdx: cIdx,
          scopeStart: acc + sh.start,
          meta: getStep5BeatMeta(sh.id),
        });
      }
      acc += CLIP_DURS[cIdx];
    }
    return items;
  }, [scope]);

  const progressPct = Math.min(100, (displaySec / maxDuration) * 100);

  return (
    <div className="flex flex-col gap-4">
      {/* Main 16:9 1280x720 HD Viewport — unobstructed */}
      <div className="rounded-2xl overflow-hidden bg-[#2A1520] border border-[#4B2938] shadow-2xl shadow-black/45 flex flex-col">
        <div
          className="relative w-full aspect-video bg-[#1E1017] cursor-pointer select-none"
          onClick={() => void togglePlay()}
        >
          <canvas
            ref={canvasRef}
            width={OUT_W}
            height={OUT_H}
            className="w-full h-full block"
          />

          {!hasStarted && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#2A121D]/20">
              <div className="group flex flex-col items-center gap-3">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#D85A8B] border-4 border-[#FFF9F4] flex items-center justify-center shadow-2xl group-hover:scale-105 transition-transform">
                  <Play className="w-9 h-9 sm:w-10 sm:h-10 text-white fill-white ml-1" />
                </div>
                <span className="px-4 py-1.5 rounded-full bg-[#2A121D]/85 text-[#FFF7F2] text-xs font-semibold tracking-wide">
                  {SCOPE_SPECS[scope].startLabel} • {fmtSec(maxDuration)} • 720P HD
                </span>
              </div>
            </div>
          )}

          {isLoadingAudio && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/25 pointer-events-none">
              <div className="px-4 py-2 rounded-full bg-[#2A121D]/90 text-[#FFF7F2] text-xs font-semibold flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-[#F3CBD3] border-t-transparent rounded-full animate-spin" />
                Loading Clip {activeClipIdx + 1} audio…
              </div>
            </div>
          )}
        </div>

        {/* Transport Controls Bar (strictly below video canvas) */}
        <div className="bg-[#23121B]/95 border-t border-[#452635] px-4 py-3 flex flex-col gap-2.5">
          {/* Scrubber Timeline */}
          <div
            ref={timelineRef}
            onClick={handleTimelineClick}
            className="relative h-3 flex items-center cursor-pointer group"
          >
            <div className="w-full h-1.5 rounded-full bg-[#442836] overflow-hidden relative">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#E885AA] to-[#FDE49B]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {boundaryTicks.map((tk) => (
              <div
                key={tk.label}
                className="absolute top-1/2 -translate-y-1/2 w-[3px] h-3.5 bg-[#FDE49B] rounded-full pointer-events-none"
                style={{ left: `${tk.pct}%` }}
                title={`${tk.label} starts here`}
              />
            ))}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#FFF7F2] border-2 border-[#D85A8B] shadow-md group-hover:scale-125 transition-transform"
              style={{ left: `${progressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void togglePlay()}
                className="w-9 h-9 rounded-xl bg-[#D85A8B] hover:bg-[#E46B9A] text-white flex items-center justify-center transition-colors"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="p-2 rounded-lg text-[#E6C5D3] hover:text-white hover:bg-[#3A202D] transition-colors"
                title="Restart"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <span className="font-mono text-xs sm:text-sm text-[#FFF7F2] tabular-nums">
                {fmtSec(displaySec)}
                <span className="text-[#9E7587]"> / {fmtSec(maxDuration)}</span>
              </span>
            </div>

            {/* Scope Switcher */}
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#2E1924] border border-[#4D2C3C]">
              <button
                type="button"
                onClick={() => handleScopeChange('act3')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                  scope === 'act3' ? 'bg-[#D85A8B] text-white' : 'text-[#DFBDCB] hover:text-white'
                }`}
              >
                <Film className="w-3 h-3" />
                Act 3 ({fmtSec(ACT3_DURATION)})
              </button>
              <button
                type="button"
                onClick={() => handleScopeChange('clip5')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  scope === 'clip5' ? 'bg-[#D85A8B] text-white' : 'text-[#DFBDCB] hover:text-white'
                }`}
              >
                Clip 5 (1:52)
              </button>
              <button
                type="button"
                onClick={() => handleScopeChange('clip6')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  scope === 'clip6' ? 'bg-[#D85A8B] text-white' : 'text-[#DFBDCB] hover:text-white'
                }`}
              >
                Clip 6 (2:40)
              </button>
              <button
                type="button"
                onClick={() => handleScopeChange('act2')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  scope === 'act2' ? 'bg-[#D85A8B] text-white' : 'text-[#DFBDCB] hover:text-white'
                }`}
              >
                Act 2 (3:45)
              </button>
              <button
                type="button"
                onClick={() => handleScopeChange('act1')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  scope === 'act1' ? 'bg-[#D85A8B] text-white' : 'text-[#DFBDCB] hover:text-white'
                }`}
              >
                Act 1 (1:30)
              </button>
              <button
                type="button"
                onClick={() => handleScopeChange('all')}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  scope === 'all' ? 'bg-[#D85A8B] text-white' : 'text-[#DFBDCB] hover:text-white'
                }`}
              >
                1–3 (9:47)
              </button>
            </div>

            {/* Audio & Caption Toggles + Music Volume Slider */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  soundEngine.setMuted(next);
                }}
                className="p-2 rounded-lg text-[#E6C5D3] hover:text-white hover:bg-[#3A202D] transition-colors"
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <div className="flex items-center gap-1 rounded-lg bg-[#2E1924] px-1">
                <button
                  type="button"
                  onClick={() => {
                    const next = !musicOn;
                    setMusicOn(next);
                    soundEngine.setMusicEnabled(next);
                  }}
                  className={`px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                    musicOn ? 'bg-[#3C2230] text-[#FDE49B]' : 'text-[#8F6B7B] hover:bg-[#331C27]'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  Score
                </button>
                <input
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.02}
                  value={musicOn ? musicVol : 0}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setMusicVol(v);
                    const en = v > 0;
                    setMusicOn(en);
                    soundEngine.setMusicEnabled(en);
                    soundEngine.setMusicVolume(v);
                  }}
                  className="hidden sm:block w-14 accent-[#FDE49B]"
                  aria-label="Music score level"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !sfxOn;
                  setSfxOn(next);
                  soundEngine.setSfxEnabled(next);
                }}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  sfxOn ? 'bg-[#3C2230] text-[#B8E6C3]' : 'text-[#8F6B7B] hover:bg-[#331C27]'
                }`}
              >
                SFX
              </button>
              <button
                type="button"
                onClick={() => setCaptionsOn((v) => !v)}
                className={`p-2 rounded-lg transition-colors ${
                  captionsOn ? 'bg-[#3C2230] text-[#F3CBD3]' : 'text-[#8F6B7B] hover:bg-[#331C27]'
                }`}
                title="Toggle captions"
              >
                <Captions className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Active Beat Info + Shot Jump Chips (strictly below canvas) */}
      <div className="rounded-xl bg-[#281620] border border-[#462736] p-3.5 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[#F7E5EC] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#FDE49B] shrink-0" />
            <span className="text-[#C79BAE] font-semibold">Clip {activeClipIdx + 1}:</span>
            <strong className="text-[#FDE49B]">{activeBeat.label}</strong>
            <span className="text-[#B88F9F]">• {activeBeat.cameraLabel} • {activeBeat.roomLabel}</span>
            <span className="text-[#DFBDCB]">— {activeBeat.note}</span>
          </p>
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[#361E2A] border border-[#5A3244] text-[#FDE49B] flex items-center gap-1.5">
            <Music className="w-3 h-3" />
            {musicMoodLabel}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
          {visibleChips.map((ch) => {
            const isActive = activeBeat.id === ch.id;
            const altTint = ch.clipIdx % 2 === 1 && SCOPE_SPECS[scope].clips.length > 1;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => void seekToScopeSec(ch.scopeStart)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#D85A8B] text-white'
                    : altTint
                      ? 'bg-[#2E2034] text-[#DFC4E8] hover:bg-[#412D4A]'
                      : 'bg-[#361E2A] text-[#DFBDCB] hover:bg-[#492A3A]'
                }`}
              >
                <span className="font-mono opacity-80 mr-1">{fmtSec(ch.scopeStart)}</span>
                {ch.meta.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
