import { drawAmbientSparkles, drawBackground, drawForeground, drawVignette } from './backgrounds';
import { drawCharacter, INK } from './characters';
import { drawOverlay, drawPopups, drawPropShowcase } from './overlays';
import { CLIPS } from './storyboard';
import { ClipSpec, Shot, SubtitleCue } from './types';

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
}

export function findActiveShot(clip: ClipSpec, offsetSec: number): Shot {
  for (let i = clip.shots.length - 1; i >= 0; i--) {
    if (offsetSec >= clip.shots[i].start) return clip.shots[i];
  }
  return clip.shots[0];
}

export function findActiveSubtitle(clip: ClipSpec, offsetSec: number): SubtitleCue | null {
  for (const cue of clip.subtitles) {
    if (offsetSec >= cue.start && offsetSec < cue.end) return cue;
  }
  return null;
}

export function drawTimeTag(ctx: CanvasRenderingContext2D, text: string, elapsed: number) {
  const alpha = Math.min(0.88, elapsed / 0.35);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '700 12px "JetBrains Mono", monospace';
  const tw = ctx.measureText(text).width;
  const x = CANVAS_W - tw - 54;
  const y = 26;
  ctx.fillStyle = 'rgba(26, 16, 28, 0.56)';
  ctx.beginPath();
  ctx.roundRect(x, y, tw + 26, 28, 14);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 250, 244, 0.94)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 13, y + 14);
  ctx.restore();
}

export function drawFilmstripBorder(ctx: CanvasRenderingContext2D) {
  // Subtle warm nostalgic cinema memory wash (no distracting sprocket bars!)
  ctx.save();
  ctx.fillStyle = 'rgba(170, 128, 88, 0.16)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Subtle letterbox cinema bars top/bottom during flashbacks for movie feel
  ctx.fillStyle = 'rgba(24, 14, 22, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, 38);
  ctx.fillRect(0, CANVAS_H - 38, CANVAS_W, 38);
  ctx.restore();
}

// Split a subtitle line into crisp 3-5 word phrases breaking cleanly at punctuation
function splitCaptionPhrases(text: string): string[][] {
  const words = text.split(/\s+/).filter(Boolean);
  const phrases: string[][] = [];
  let cur: string[] = [];
  let curChars = 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const nextChars = curChars + (cur.length > 0 ? 1 : 0) + w.length;
    const endsPunct = /[.!?,;:—–]$/.test(w);
    const shouldBreakBefore = cur.length >= 5 || (cur.length >= 3 && nextChars > 28);

    if (shouldBreakBefore) {
      phrases.push(cur);
      cur = [w];
      curChars = w.length;
    } else {
      cur.push(w);
      curChars = nextChars;
    }

    if (endsPunct && cur.length > 0) {
      phrases.push(cur);
      cur = [];
      curChars = 0;
    }
  }
  if (cur.length > 0) phrases.push(cur);
  return phrases;
}

// Clean borderless white rounded pill caption with 3-5 words & two-tone reveal:
// spoken + current word in crisp charcoal (#1E1A24), upcoming words in soft gray (#ACA7B3).
export function drawCleanCaption(ctx: CanvasRenderingContext2D, cue: SubtitleCue, offsetSec: number) {
  const phrases = splitCaptionPhrases(cue.text);
  if (phrases.length === 0) return;

  // Weight each word roughly by syllable/char count so timing tracks spoken cadence naturally
  const flatWords: { word: string; phraseIdx: number; wordInPhrase: number; weight: number }[] = [];
  phrases.forEach((ph, pIdx) => {
    ph.forEach((w, wIdx) => {
      const bareLen = w.replace(/[^a-zA-Z0-9]/g, '').length;
      const pauseBonus = /[.!?]$/.test(w) ? 4.2 : /[,;:—–]$/.test(w) ? 2.4 : 0;
      flatWords.push({
        word: w,
        phraseIdx: pIdx,
        wordInPhrase: wIdx,
        weight: Math.max(2.2, bareLen) + 1.4 + pauseBonus,
      });
    });
  });

  const totalWeight = flatWords.reduce((s, x) => s + x.weight, 0);
  const dur = Math.max(0.25, cue.end - cue.start);
  const rel = Math.max(0, Math.min(dur - 0.001, offsetSec - cue.start));
  const targetWeight = (rel / dur) * totalWeight;

  let acc = 0;
  let activeFlat = flatWords[flatWords.length - 1];
  for (const fw of flatWords) {
    acc += fw.weight;
    if (targetWeight < acc) {
      activeFlat = fw;
      break;
    }
  }

  const phrase = phrases[activeFlat.phraseIdx];
  const activeIdx = activeFlat.wordInPhrase;

  ctx.save();
  const fontSize = 27;
  const spokenFont = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const upcomingFont = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const spaceW = 9;

  // Measure each word in its rendered weight so spacing stays balanced and jitter-free
  const widths = phrase.map((w, i) => {
    ctx.font = i <= activeIdx ? spokenFont : upcomingFont;
    return ctx.measureText(w).width;
  });
  const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, phrase.length - 1);

  const pillW = Math.min(980, Math.max(150, totalW + 76));
  const pillH = 56;
  const bx = (CANVAS_W - pillW) / 2;
  const by = CANVAS_H - pillH - 28;

  // Soft ambient shadow (no hard outline or colored border)
  ctx.fillStyle = 'rgba(20, 12, 24, 0.14)';
  ctx.beginPath();
  ctx.roundRect(bx, by + 4, pillW, pillH, pillH / 2);
  ctx.fill();

  // Clean soft-white rounded pill
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  ctx.roundRect(bx, by, pillW, pillH, pillH / 2);
  ctx.fill();

  // Two-tone progressive text reveal
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let curX = (CANVAS_W - totalW) / 2;
  const textY = by + pillH / 2 + 1;

  phrase.forEach((word, i) => {
    if (i <= activeIdx) {
      ctx.font = spokenFont;
      ctx.fillStyle = '#1E1A24';
    } else {
      ctx.font = upcomingFont;
      ctx.fillStyle = '#ACA7B3';
    }
    ctx.fillText(word, curX, textY);
    curX += widths[i] + spaceW;
  });

  ctx.restore();
}

export function renderPosterFrame(ctx: CanvasRenderingContext2D, globalT = 0) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawBackground(ctx, 'bedroom-desk', globalT);
  drawAmbientSparkles(ctx, globalT, true);

  // Title ribbon
  ctx.save();
  ctx.fillStyle = 'rgba(75,36,53,0.16)';
  ctx.beginPath();
  ctx.roundRect(216, 54, 860, 144, 28);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(210, 48, 860, 144, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#D85A8B';
  ctx.font = '800 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ANIMATED STORYTIME  •  11:09  •  7 ZERO-DOLLAR HABITS', 640, 86);
  ctx.fillStyle = INK;
  ctx.font = '800 40px "Bricolage Grotesque", sans-serif';
  ctx.fillText('How I Secretly Glowed Up for School', 640, 136);
  ctx.fillStyle = '#6B4958';
  ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('No Makeup  •  Strict Parents  •  30-Day Bestie Bet', 640, 170);
  ctx.restore();

  const blink = globalT % 3.6 > 3.45 ? 1 : 0;
  drawCharacter(ctx, 'tori', 260, 668, 0.92, {
    expr: 'laugh',
    blink,
    pose: 'wave',
    time: globalT,
  });
  drawCharacter(ctx, 'mom', 1020, 668, 0.94, {
    expr: 'sweet',
    blink: globalT % 4.1 > 3.95 ? 1 : 0,
    prop: 'mug',
    flipX: true,
    time: globalT,
  });
  drawCharacter(ctx, 'momo', 640, 676, 1.0, {
    expr: 'laugh',
    outfit: 'cardigan',
    blink,
    prop: 'spoons',
    pose: 'celebrate',
    glow: 0.9,
    blushGlow: true,
    floatingStars: true,
    time: globalT,
  });
}

export interface RenderFrameOpts {
  clipIndex: number;
  offsetSec: number;
  globalTimeSec: number;
  voiceAmp: number;
  showCaptions: boolean;
}

// Reusable single offscreen canvas for true outgoing-to-incoming scene transitions
let prevTransitionCanvas: HTMLCanvasElement | null = null;
function getPrevCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!prevTransitionCanvas) {
    prevTransitionCanvas = document.createElement('canvas');
    prevTransitionCanvas.width = CANVAS_W;
    prevTransitionCanvas.height = CANVAS_H;
  }
  return prevTransitionCanvas;
}

function getTransitionDuration(tr: Shot['transition']): number {
  switch (tr) {
    case 'wave-wipe':
      return 0.56;
    case 'iris':
      return 0.48;
    case 'fade':
      return 0.44;
    case 'zoom':
      return 0.44;
    case 'diag-wipe':
    case 'wipe':
    case 'slide':
    case 'push-left':
    case 'push-right':
      return 0.42;
    case 'flash':
      return 0.30;
    default:
      return 0;
  }
}

function drawShotContent(
  ctx: CanvasRenderingContext2D,
  shot: Shot,
  sub: SubtitleCue | null,
  shotElapsed: number,
  shotDuration: number,
  shotProgress: number,
  globalTimeSec: number,
  voiceAmp: number
) {
  // Rig-calibrated framing:
  // K = 500/591 (~0.846). Local eyes ~= 175, chin ~= 250, chest ~= 330, feet = 665.
  // Relative to character base y: eyeY = y - 415*scale, chestY = y - 283*scale, hairTop = y - 512*scale.
  const focus = shot.shotFocus ?? 'wide';
  const hasBlockingOverlay = Boolean(
    shot.overlay &&
      shot.overlay.type !== 'none' &&
      shot.overlay.type !== 'counter-pill' &&
      shot.overlay.type !== 'habit-badge' &&
      shot.overlay.type !== 'stamp'
  );

  // Pick the active character for vertical anchor alignment
  let focusChar = shot.chars[0];
  if (shot.chars.length > 1) {
    const talking = sub ? shot.chars.find((c) => c.id === sub.speaker) : undefined;
    if (talking) focusChar = talking;
    else if (shot.focusX !== undefined) {
      focusChar = shot.chars.reduce((best, c) =>
        Math.abs(c.x - shot.focusX!) < Math.abs(best.x - shot.focusX!) ? c : best
      );
    }
  }

  let focusScale = 1;
  let focusAnchorX = CANVAS_W / 2;
  let focusAnchorY = CANVAS_H / 2;
  let screenTargetY = CANVAS_H / 2;

  if (focus === 'wide') {
    if (!hasBlockingOverlay && shot.chars.length > 0 && !shot.overlay) {
      focusScale = shot.foreground ? 1.12 : 1.18;
      focusAnchorY = 398;
      screenTargetY = 404;
    } else {
      focusScale = 1;
    }
  } else if (focus === 'medium') {
    const isMulti = shot.chars.length > 1;
    focusScale = isMulti ? 1.54 : 1.84;
    if (focusChar) {
      const chestY = focusChar.y - 310 * focusChar.scale;
      focusAnchorY = chestY + (isMulti ? 26 : 12);
      screenTargetY = isMulti ? 418 : 438;
    } else {
      focusAnchorY = 320;
      screenTargetY = 425;
    }
  } else if (focus === 'closeup') {
    focusScale = 2.28;
    if (focusChar) {
      const eyeY = focusChar.y - 418 * focusChar.scale;
      focusAnchorY = eyeY;
      screenTargetY = 285;
    } else {
      focusAnchorY = 205;
      screenTargetY = 285;
    }
  } else if (focus === 'extreme') {
    focusScale = 2.66;
    if (focusChar) {
      const eyeY = focusChar.y - 418 * focusChar.scale;
      focusAnchorY = eyeY + 8;
      screenTargetY = 294;
    } else {
      focusAnchorY = 208;
      screenTargetY = 294;
    }
  }

  if (shot.focusX !== undefined) focusAnchorX = shot.focusX;
  else if (focus !== 'wide' && shot.chars.length === 1 && focusChar) focusAnchorX = focusChar.x;
  if (shot.focusY !== undefined) focusAnchorY = shot.focusY;

  // Subtle living cinema camera push-in
  const z0 = shot.camera?.zoom ?? 1;
  const z1 = shot.camera?.zoomEnd ?? (focus === 'wide' ? 1.035 : 1.055);
  const zoom = (z0 + (z1 - z0) * shotProgress) * focusScale;
  const panX = (shot.camera?.panX ?? 0) * shotProgress;
  const panY = (shot.camera?.panY ?? 0) * shotProgress;
  const shakeAmt =
    shot.camera?.shake && shotElapsed < 0.65
      ? shot.camera.shake * (1 - shotElapsed / 0.65)
      : 0;
  const sx = shakeAmt ? Math.sin(globalTimeSec * 48) * shakeAmt : 0;
  const sy = shakeAmt ? Math.cos(globalTimeSec * 53) * shakeAmt : 0;

  // 1. Cached background (sharp on wide establishing, gentle cinema lens bokeh on MCU/CU)
  const useBlur = Boolean(
    shot.bgBlur ||
      focus === 'closeup' ||
      focus === 'extreme' ||
      shot.overlay?.type === 'phone-insert'
  );
  ctx.save();
  ctx.translate(CANVAS_W / 2 + panX * 0.35 + sx, CANVAS_H / 2 + panY * 0.25 + sy);
  const bgZoom = useBlur ? 1.06 + 0.03 * shotProgress : z0 + (z1 - z0) * shotProgress;
  ctx.scale(bgZoom, bgZoom);
  ctx.translate(-CANVAS_W / 2, -CANVAS_H / 2);
  drawBackground(ctx, shot.bg, globalTimeSec, useBlur);
  drawAmbientSparkles(ctx, globalTimeSec, Boolean(shot.moodSparkles));
  ctx.restore();

  ctx.save();
  ctx.translate(CANVAS_W / 2 + panX + sx, screenTargetY + panY + sy);
  ctx.scale(zoom, zoom);
  ctx.translate(-focusAnchorX, -focusAnchorY);

  // 2. Characters with true WALK/RUN motion, 22 acting poses & live lip-sync
  shot.chars.forEach((ch, idx) => {
    const enterP = Math.min(1, shotElapsed / 0.36);
    const ease = easeOutCubic(enterP);
    let offsetX = 0;
    let offsetY = 0;
    if (ch.enterFrom === 'left') offsetX = (1 - ease) * -260;
    else if (ch.enterFrom === 'right') offsetX = (1 - ease) * 260;
    else if (ch.enterFrom === 'bottom') offsetY = (1 - ease) * 190;

    // Smooth walking / running path!
    const curX = ch.endX !== undefined ? ch.x + (ch.endX - ch.x) * shotProgress : ch.x;
    const curY = ch.endY !== undefined ? ch.y + (ch.endY - ch.y) * shotProgress : ch.y;

    const isTalking = sub?.speaker === ch.id;
    const mouthOpen = isTalking ? Math.min(1, voiceAmp * 1.18) : 0;
    const dim = sub && !isTalking && shot.chars.length > 1 ? 0.22 : 0;

    // Staggered natural blinks
    const period = 3.2 + idx * 0.85;
    const phase = (globalTimeSec + idx * 1.13) % period;
    const blink = phase > period - 0.14 ? 1 - Math.abs(phase - (period - 0.07)) / 0.07 : 0;

    // Footstep dust puffs when walking or running
    if (ch.pose === 'walk' || ch.pose === 'run') {
      ctx.save();
      const puffP = (globalTimeSec * (ch.pose === 'run' ? 6 : 3.5)) % 1;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.55 * (1 - puffP)})`;
      ctx.beginPath();
      ctx.arc(curX - (ch.flipX ? -28 : 28) - puffP * 26, curY - 10 - puffP * 14, 10 + puffP * 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const bob =
      (ch.bob !== false && ch.pose !== 'walk' && ch.pose !== 'run'
        ? Math.sin(globalTimeSec * 2.2 + idx * 1.4) * 2.4
        : 0) + (isTalking ? -Math.abs(voiceAmp) * 3 : 0);

    drawCharacter(ctx, ch.id, curX + offsetX, curY + offsetY, ch.scale, {
      expr: ch.expr,
      glowState: ch.glowState,
      seated: ch.seated,
      outfit: ch.outfit,
      toriOutfit: ch.toriOutfit,
      momOutfit: ch.momOutfit,
      prop: ch.prop,
      pose: ch.pose,
      flipX: ch.flipX,
      mouthOpen,
      blink,
      gesture: (ch.gesture ?? 0) + (isTalking ? Math.sin(globalTimeSec * 5.2 + idx) * 0.12 : 0),
      dim,
      glow: shot.moodSparkles && ch.id === 'momo' ? 0.8 : 0,
      bobOffset: bob,
      time: globalTimeSec + idx * 0.7,
      sweatDrops: ch.sweatDrops,
      blushGlow: ch.blushGlow,
      floatingStars: ch.floatingStars,
      motionLines: ch.motionLines,
    });
  });

  ctx.restore();

  // 3. Action prop showcases drawn cleanly in screen coordinates (never zoomed off-screen!)
  drawPropShowcase(ctx, shot.propShowcase, globalTimeSec, shotElapsed);

  // 3b. True 3-Layer Foreground Depth (classroom desks, cafeteria table, entryway doorframe)
  if (shot.foreground && shot.foreground !== 'none') {
    ctx.save();
    ctx.translate(CANVAS_W / 2 + panX * 1.15 + sx, screenTargetY + panY * 0.5 + sy);
    const fgScale = focus === 'wide' ? zoom : 1 + ((z0 + (z1 - z0) * shotProgress) - 1) * 1.1;
    ctx.scale(fgScale, fgScale);
    ctx.translate(-focusAnchorX, -focusAnchorY);
    drawForeground(ctx, shot.foreground, globalTimeSec);
    ctx.restore();
  }

  // 4. Lightweight edge vignette
  drawVignette(ctx, shot.vignette ?? 'soft');

  // 5. Split screens & infographic cards
  drawOverlay(ctx, shot.overlay, shotElapsed, shotDuration, globalTimeSec);

  // 6. Vintage cinema letterbox wash for flashbacks
  if (shot.filmstrip) {
    drawFilmstripBorder(ctx);
  }

  // 7. Purposeful die-cut illustrated icons
  drawPopups(ctx, shot.popups, shotElapsed);

  // 8. Time Tag
  if (shot.timeTag) {
    drawTimeTag(ctx, shot.timeTag, shotElapsed);
  }
}

function drawWavePath(ctx: CanvasRenderingContext2D, baseY: number, phase: number, amp: number) {
  ctx.moveTo(0, CANVAS_H + 10);
  ctx.lineTo(0, baseY);
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    const x = (CANVAS_W / steps) * i;
    const wy =
      baseY +
      Math.sin((x / CANVAS_W) * Math.PI * 3.2 + phase) * amp +
      Math.cos((x / CANVAS_W) * Math.PI * 6.0 - phase * 0.8) * (amp * 0.28);
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(CANVAS_W, CANVAS_H + 10);
  ctx.closePath();
}

export function renderVideoFrame(ctx: CanvasRenderingContext2D, opts: RenderFrameOpts) {
  const clipIdx = Math.max(0, Math.min(CLIPS.length - 1, opts.clipIndex));
  const clip = CLIPS[clipIdx];
  let shotIdx = 0;
  for (let i = clip.shots.length - 1; i >= 0; i--) {
    if (opts.offsetSec >= clip.shots[i].start) {
      shotIdx = i;
      break;
    }
  }
  const shot = clip.shots[shotIdx];
  const sub = findActiveSubtitle(clip, opts.offsetSec);
  const shotElapsed = Math.max(0, opts.offsetSec - shot.start);
  const shotDuration = Math.max(0.1, shot.end - shot.start);
  const shotProgress = Math.min(1, shotElapsed / shotDuration);

  // Determine outgoing shot for real scene-to-scene transitions
  const tr = shot.transition ?? 'cut';
  const trDur = getTransitionDuration(tr);
  let prevShot: Shot | null = null;
  let prevSub: SubtitleCue | null = null;
  if (tr !== 'cut' && trDur > 0 && shotElapsed < trDur) {
    if (shotIdx > 0) {
      prevShot = clip.shots[shotIdx - 1];
      prevSub = findActiveSubtitle(clip, Math.max(0, prevShot.end - 0.05));
    } else if (clipIdx > 0) {
      const prevClip = CLIPS[clipIdx - 1];
      prevShot = prevClip.shots[prevClip.shots.length - 1];
      prevSub = findActiveSubtitle(prevClip, Math.max(0, prevShot.end - 0.05));
    }
  }

  ctx.save();
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  const prevCanvas = prevShot ? getPrevCanvas() : null;
  if (prevShot && prevCanvas) {
    const pCtx = prevCanvas.getContext('2d');
    if (pCtx) {
      const prevDur = Math.max(0.1, prevShot.end - prevShot.start);
      pCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      drawShotContent(pCtx, prevShot, prevSub, prevDur, prevDur, 1, opts.globalTimeSec, 0);
    }

    const t = Math.min(1, shotElapsed / trDur);
    const e = easeOutCubic(t);

    if (tr === 'wave-wipe') {
      // Outgoing scene sits behind, incoming scene rises smoothly with a crisp white wave crest!
      ctx.drawImage(prevCanvas, 0, 0);
      const baseY = CANVAS_H + 40 - (CANVAS_H + 100) * e;
      const amp = Math.sin(t * Math.PI) * 26 + 8;
      ctx.save();
      ctx.beginPath();
      drawWavePath(ctx, baseY, t * 7.5, amp);
      ctx.clip();
      drawShotContent(ctx, shot, sub, shotElapsed, shotDuration, shotProgress, opts.globalTimeSec, opts.voiceAmp);
      ctx.restore();
      // Crisp glowing cream wave crest line
      ctx.save();
      ctx.beginPath();
      const steps = 32;
      for (let i = 0; i <= steps; i++) {
        const x = (CANVAS_W / steps) * i;
        const wy =
          baseY +
          Math.sin((x / CANVAS_W) * Math.PI * 3.2 + t * 7.5) * amp +
          Math.cos((x / CANVAS_W) * Math.PI * 6.0 - t * 6.0) * (amp * 0.28);
        if (i === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.restore();
    } else if (tr === 'iris') {
      ctx.drawImage(prevCanvas, 0, 0);
      const maxR = Math.hypot(CANVAS_W, CANVAS_H) * 0.56;
      const r = maxR * e;
      ctx.save();
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, CANVAS_H / 2, Math.max(1, r), 0, Math.PI * 2);
      ctx.clip();
      drawShotContent(ctx, shot, sub, shotElapsed, shotDuration, shotProgress, opts.globalTimeSec, opts.voiceAmp);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 9 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, CANVAS_H / 2, Math.max(1, r), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (tr === 'diag-wipe') {
      ctx.drawImage(prevCanvas, 0, 0);
      const slant = 210;
      const edgeX = -slant + (CANVAS_W + slant * 2) * e;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(edgeX + slant, 0);
      ctx.lineTo(edgeX, CANVAS_H);
      ctx.lineTo(0, CANVAS_H);
      ctx.closePath();
      ctx.clip();
      drawShotContent(ctx, shot, sub, shotElapsed, shotDuration, shotProgress, opts.globalTimeSec, opts.voiceAmp);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 248, 252, 0.92)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(edgeX + slant, 0);
      ctx.lineTo(edgeX, CANVAS_H);
      ctx.stroke();
      ctx.restore();
    } else if (tr === 'wipe') {
      ctx.drawImage(prevCanvas, 0, 0);
      const edgeX = CANVAS_W * e;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, edgeX, CANVAS_H);
      ctx.clip();
      drawShotContent(ctx, shot, sub, shotElapsed, shotDuration, shotProgress, opts.globalTimeSec, opts.voiceAmp);
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillRect(edgeX - 4, 0, 8, CANVAS_H);
    } else if (tr === 'push-left' || tr === 'slide') {
      ctx.save();
      ctx.translate(-CANVAS_W * e, 0);
      ctx.drawImage(prevCanvas, 0, 0);
      ctx.restore();
      ctx.save();
      ctx.translate(CANVAS_W * (1 - e), 0);
      drawShotContent(ctx, shot, sub, shotElapsed, shotDuration, shotProgress, opts.globalTimeSec, opts.voiceAmp);
      ctx.restore();
    } else if (tr === 'push-right') {
      ctx.save();
      ctx.translate(CANVAS_W * e, 0);
      ctx.drawImage(prevCanvas, 0, 0);
      ctx.restore();
      ctx.save();
      ctx.translate(-CANVAS_W * (1 - e), 0);
      drawShotContent(ctx, shot, sub, shotElapsed, shotDuration, shotProgress, opts.globalTimeSec, opts.voiceAmp);
      ctx.restore();
    } else if (tr === 'zoom') {
      // Outgoing zooms subtly out & dissolves while incoming punches in cleanly!
      ctx.save();
      const sPrev = 1 + e * 0.14;
      ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
      ctx.scale(sPrev, sPrev);
      ctx.drawImage(prevCanvas, -CANVAS_W / 2, -CANVAS_H / 2);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = e;
      const sNext = 1.12 - e * 0.12;
      ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
      ctx.scale(sNext, sNext);
      ctx.translate(-CANVAS_W / 2, -CANVAS_H / 2);
      drawShotContent(ctx, shot, sub, shotElapsed, shotDuration, shotProgress, opts.globalTimeSec, opts.voiceAmp);
      ctx.restore();
    } else if (tr === 'flash') {
      // Snappy cross-cut flash pop
      if (t < 0.25) {
        ctx.drawImage(prevCanvas, 0, 0);
      } else {
        drawShotContent(ctx, shot, sub, shotElapsed, shotDuration, shotProgress, opts.globalTimeSec, opts.voiceAmp);
      }
      const flashA = t < 0.25 ? t / 0.25 : 1 - (t - 0.25) / 0.75;
      ctx.fillStyle = `rgba(255, 250, 240, ${Math.max(0, flashA) * 0.9})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    } else {
      // True smooth cross-fade
      ctx.drawImage(prevCanvas, 0, 0);
      ctx.save();
      ctx.globalAlpha = e;
      drawShotContent(ctx, shot, sub, shotElapsed, shotDuration, shotProgress, opts.globalTimeSec, opts.voiceAmp);
      ctx.restore();
    }
  } else {
    drawShotContent(ctx, shot, sub, shotElapsed, shotDuration, shotProgress, opts.globalTimeSec, opts.voiceAmp);
    // Still show gentle opening flash/fade at very start of clip 1
    if (tr === 'flash' && trDur > 0 && shotElapsed < trDur) {
      const p = 1 - shotElapsed / trDur;
      ctx.fillStyle = `rgba(255, 250, 240, ${p * 0.85})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    } else if (tr !== 'cut' && trDur > 0 && shotElapsed < trDur && clipIdx === 0 && shotIdx === 0) {
      const p = 1 - shotElapsed / trDur;
      ctx.fillStyle = `rgba(255, 248, 242, ${p * 0.8})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }

  // 10. Clean borderless two-tone pill captions always crisp above transitions
  if (opts.showCaptions && sub) {
    drawCleanCaption(ctx, sub, opts.offsetSec);
  }

  ctx.restore();
}

