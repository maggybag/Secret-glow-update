import * as THREE from 'three';

export type FaceEmotion =
  | 'happy'
  | 'wink'
  | 'shock'
  | 'sweet'
  | 'tired'
  | 'beet'
  | 'sad'
  | 'laugh'
  | 'neutral';

export type FaceGlowState = 'normal' | 'day1' | 'day3' | 'day5' | 'day30';
export type FaceMaskState = 'none' | 'oat-honey' | 'oat-rinse' | 'tooth-foam' | 'beet-circles' | 'beet-fade' | 'rosy-flush';

export interface FaceDrawState {
  blink?: boolean;
  emotion?: FaceEmotion;
  mouthOpen?: number; // 0..1
  lookX?: number; // -1..1
  glowState?: FaceGlowState;
  maskState?: FaceMaskState;
}

export interface FaceController {
  texture: THREE.CanvasTexture;
  draw: (state?: FaceDrawState) => void;
  setSkin: (skinHex: string) => void;
}

export interface FaceOptions {
  skin: string;
  eyeColor: string;
  eyeHi: string;
  lipColor: string;
  lashes?: boolean;
  freckles?: boolean;
  mature?: boolean;
}

/**
 * 1024x1024 expressive painted cartoon anime face texture controller.
 * Matches Momo, Tori, and Mom identities with dynamic wide D-smile w/ teeth,
 * cheeky wink, shock, soft sadness, Day 1 puffy tired eyes, beet blush panic,
 * and Day 30 radiant dewy glow.
 */
export function createFaceController(opts: FaceOptions): FaceController {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;

  let skin = opts.skin;
  let lastKey = '';

  function draw({
    blink = false,
    emotion = 'sweet',
    mouthOpen = 0,
    lookX = 0,
    glowState = 'normal',
    maskState = 'none',
  }: FaceDrawState = {}) {
    const mStep = Math.round(mouthOpen * 6) / 6;
    const key = `${skin}|${blink}|${emotion}|${mStep}|${Math.round(lookX * 10)}|${glowState}|${maskState}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // crisp 512x512 logical & physical match (4x lighter GPU upload!)

    // Warm skin base
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle soft forehead gloom tint on tired/sad/shock beats
    if (emotion === 'sad' || emotion === 'tired') {
      const dg = ctx.createLinearGradient(0, 145, 0, 232);
      dg.addColorStop(0, 'rgba(98, 72, 128, 0.28)');
      dg.addColorStop(1, 'rgba(98, 72, 128, 0)');
      ctx.fillStyle = dg;
      ctx.fillRect(150, 145, 212, 92);
    }

    // Cheek blush (subtle contoured warmth on mature mom, lively rosy on teens)
    const cheekCol =
      emotion === 'beet'
        ? 'rgba(255, 42, 118, 0.85)'
        : glowState === 'day1'
          ? 'rgba(205, 146, 140, 0.26)'
          : glowState === 'day30'
            ? 'rgba(248, 112, 148, 0.62)'
            : opts.mature
              ? 'rgba(218, 128, 134, 0.28)'
              : 'rgba(242, 134, 146, 0.48)';
    const cheekR = emotion === 'beet' ? 38 : glowState === 'day30' ? 32 : opts.mature ? 24 : 28;
    const cheekY = opts.mature ? 274 : 279;
    [203, 309].forEach((bx) => {
      const g = ctx.createRadialGradient(bx, cheekY, 2, bx, cheekY, cheekR);
      g.addColorStop(0, cheekCol);
      g.addColorStop(1, 'rgba(242, 134, 146, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, cheekY, cheekR, 0, Math.PI * 2);
      ctx.fill();
    });

    // Subtle poised adult cheekbone contour & soft smile-line accents for Mom
    if (opts.mature) {
      ctx.strokeStyle = 'rgba(138, 86, 68, 0.32)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      // Gentle upper-cheek smile folds (warm & natural, not harsh)
      ctx.moveTo(222, 286); ctx.quadraticCurveTo(214, 298, 218, 309);
      ctx.moveTo(290, 286); ctx.quadraticCurveTo(298, 298, 294, 309);
      ctx.stroke();
      // Soft faint outer eye expression line
      ctx.strokeStyle = 'rgba(138, 86, 68, 0.22)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(200, 238); ctx.lineTo(194, 240);
      ctx.moveTo(312, 238); ctx.lineTo(318, 240);
      ctx.stroke();
    }

    // Optional cute freckles
    if (opts.freckles) {
      ctx.fillStyle = 'rgba(155, 92, 66, 0.35)';
      [[198, 276], [208, 281], [216, 275], [296, 275], [304, 281], [314, 276]].forEach(([fx, fy]) => {
        ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, Math.PI * 2); ctx.fill();
      });
    }

    // Day 1 puffy under-eye bags + tiny blemishes
    if (glowState === 'day1') {
      [220, 292].forEach((ex) => {
        ctx.fillStyle = 'rgba(148, 118, 128, 0.36)';
        ctx.beginPath(); ctx.ellipse(ex, 260, 18, 7.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(116, 86, 94, 0.55)';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(ex, 254, 15, 0.3, Math.PI - 0.3); ctx.stroke();
      });
      [[204, 294, 4.2], [298, 296, 3.6], [252, 336, 3.8]].forEach(([bx, by, br]) => {
        ctx.fillStyle = 'rgba(218, 118, 112, 0.34)';
        ctx.beginPath(); ctx.arc(bx, by, br + 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#cf7674';
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      });
    }

    // Day 3 tiny fading chin/cheek bumps (eyes bright!)
    if (glowState === 'day3') {
      [[208, 296, 3.2], [262, 334, 3.4]].forEach(([bx, by, br]) => {
        ctx.fillStyle = 'rgba(206, 114, 112, 0.45)';
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      });
    }

    // Day 30 radiant dewy cheek highlight specks
    if (glowState === 'day30') {
      ctx.fillStyle = 'rgba(255, 250, 232, 0.72)';
      [[192, 268, 5, 2.5], [320, 268, 5, 2.5], [256, 266, 3, 2]].forEach(([hx, hy, rx, ry]) => {
        ctx.beginPath(); ctx.ellipse(hx, hy, rx, ry, -0.2, 0, Math.PI * 2); ctx.fill();
      });
    }

    // Creamy rolled-oat & honey face mask (clearly visible across cheeks, nose & chin!)
    if (maskState === 'oat-honey' || maskState === 'oat-rinse') {
      const a = maskState === 'oat-honey' ? 0.88 : 0.4;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#f2dfc0';
      ctx.strokeStyle = '#d4ad6a';
      ctx.lineWidth = 2.6;
      // Left cheek patch
      ctx.beginPath();
      ctx.ellipse(204, 286, 34, 24, -0.18, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Right cheek patch
      ctx.beginPath();
      ctx.ellipse(308, 286, 34, 24, 0.18, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Chin & forehead soft mask smears
      ctx.beginPath();
      ctx.ellipse(256, 344, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(256, 174, 42, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Honey golden glossy swirl highlights
      ctx.fillStyle = 'rgba(235, 168, 48, 0.55)';
      ctx.beginPath(); ctx.ellipse(196, 282, 14, 7, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(316, 282, 14, 7, 0.2, 0, Math.PI * 2); ctx.fill();
      // Tiny real rolled oat flecks
      ctx.fillStyle = '#bc8a4b';
      const flecks: [number, number, number][] = [
        [188, 286, 3.2], [206, 294, 2.8], [218, 278, 2.4], [198, 274, 2.1],
        [296, 284, 3.0], [312, 296, 2.6], [324, 279, 2.8], [304, 275, 2.2],
        [244, 342, 2.4], [264, 346, 2.8], [242, 172, 2.3], [272, 176, 2.5],
      ];
      flecks.forEach(([fx, fy, fr]) => {
        ctx.beginPath(); ctx.ellipse(fx, fy, fr, fr * 0.65, fx * 0.05, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();

      // Sparkling rinse water droplets rolling down cheeks during rinse!
      if (maskState === 'oat-rinse') {
        ctx.fillStyle = 'rgba(130, 214, 255, 0.85)';
        [[184, 296, 5], [220, 312, 4.2], [292, 306, 4.8], [328, 294, 5.2], [252, 355, 4.5]].forEach(([dx, dy, dr]) => {
          ctx.beginPath(); ctx.ellipse(dx, dy, dr * 0.8, dr * 1.3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(dx - dr * 0.25, dy - dr * 0.4, dr * 0.3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(130, 214, 255, 0.85)';
        });
      }
    }

    // Hilarious Day 5 unblended giant neon-pink beet circles stamped on BOTH cheeks!
    if (maskState === 'beet-circles' || maskState === 'beet-fade') {
      const a = maskState === 'beet-circles' ? 0.94 : 0.42;
      ctx.save();
      ctx.globalAlpha = a;
      [198, 314].forEach((bx) => {
        ctx.fillStyle = '#ff2878';
        ctx.beginPath();
        ctx.arc(bx, 282, maskState === 'beet-circles' ? 32 : 28, 0, Math.PI * 2);
        ctx.fill();
        if (maskState === 'beet-circles') {
          ctx.strokeStyle = '#d9165e';
          ctx.lineWidth = 3.2;
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255, 195, 222, 0.55)';
        ctx.beginPath();
        ctx.ellipse(bx - 10, 271, 8, 5, -0.3, 0, Math.PI * 2);
        ctx.fill();
      });
      // Tiny beet juice dot on center lower lip too
      if (maskState === 'beet-circles') {
        ctx.fillStyle = '#ff2d78';
        ctx.beginPath(); ctx.arc(256, 318, 6.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      if (maskState === 'beet-fade') {
        ctx.fillStyle = 'rgba(145, 224, 255, 0.78)';
        [[186, 300, 4.6], [218, 316, 4.2], [298, 312, 4.8], [326, 298, 4.4]].forEach(([dx, dy, dr]) => {
          ctx.beginPath(); ctx.ellipse(dx, dy, dr * 0.8, dr * 1.3, 0, 0, Math.PI * 2); ctx.fill();
        });
      }
    }

    // Soft, pretty, seamlessly blended rosy cheek & lip flush (the "done right" Habit 4 payoff!)
    if (maskState === 'rosy-flush') {
      ctx.save();
      [198, 314].forEach((bx) => {
        const rg = ctx.createRadialGradient(bx, 278, 4, bx, 278, 42);
        rg.addColorStop(0, 'rgba(244, 102, 142, 0.56)');
        rg.addColorStop(0.55, 'rgba(248, 134, 166, 0.28)');
        rg.addColorStop(1, 'rgba(248, 134, 166, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.ellipse(bx, 278, 42, 28, bx < 256 ? -0.14 : 0.14, 0, Math.PI * 2);
        ctx.fill();
      });
      // Soft natural rosy lip tint highlight
      ctx.fillStyle = 'rgba(232, 86, 128, 0.45)';
      ctx.beginPath();
      ctx.ellipse(256, 316, 15, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 250, 245, 0.65)';
      ctx.beginPath();
      ctx.ellipse(190, 266, 6, 3, -0.25, 0, Math.PI * 2);
      ctx.ellipse(322, 266, 6, 3, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Eyebrows (expressive dynamic arches; poised & slightly sculpted for Mom)
    const ink = '#341c28';
    ctx.strokeStyle = ink;
    ctx.lineWidth = opts.mature ? 4.4 : 5.4;
    ctx.lineCap = 'round';
    const browLift = opts.mature ? -6 : 0;
    ctx.beginPath();
    if (emotion === 'shock' || emotion === 'beet') {
      ctx.moveTo(196, 198 + browLift); ctx.quadraticCurveTo(220, 178 + browLift, 240, 192 + browLift);
      ctx.moveTo(272, 192 + browLift); ctx.quadraticCurveTo(292, 178 + browLift, 316, 198 + browLift);
    } else if (emotion === 'sad') {
      ctx.moveTo(198, 214 + browLift); ctx.quadraticCurveTo(222, 200 + browLift, 242, 198 + browLift);
      ctx.moveTo(270, 198 + browLift); ctx.quadraticCurveTo(290, 200 + browLift, 314, 214 + browLift);
    } else if (emotion === 'tired') {
      ctx.moveTo(198, 210 + browLift); ctx.lineTo(240, 214 + browLift);
      ctx.moveTo(272, 214 + browLift); ctx.lineTo(314, 210 + browLift);
    } else if (emotion === 'wink') {
      ctx.moveTo(198, 204 + browLift); ctx.quadraticCurveTo(220, 190 + browLift, 240, 202 + browLift);
      ctx.moveTo(272, 208 + browLift); ctx.quadraticCurveTo(292, 196 + browLift, 314, 208 + browLift);
    } else if (emotion === 'laugh' || emotion === 'happy') {
      ctx.moveTo(198, 202 + browLift); ctx.quadraticCurveTo(220, 188 + browLift, 240, 200 + browLift);
      ctx.moveTo(272, 200 + browLift); ctx.quadraticCurveTo(292, 188 + browLift, 314, 202 + browLift);
    } else {
      ctx.moveTo(200, 206 + browLift); ctx.quadraticCurveTo(221, 194 + browLift, 240, 205 + browLift);
      ctx.moveTo(272, 205 + browLift); ctx.quadraticCurveTo(291, 194 + browLift, 312, 206 + browLift);
    }
    ctx.stroke();

    // Eyes
    [220, 292].forEach((ex, idx) => {
      const isRightWink = emotion === 'wink' && idx === 1;
      const isHappyArc = emotion === 'laugh' || isRightWink;

      if (blink) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(ex, 236, opts.mature ? 14 : 16, 0.2, Math.PI - 0.2);
        ctx.stroke();
      } else if (isHappyArc) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = opts.mature ? 4.8 : 5.4;
        ctx.beginPath();
        ctx.arc(ex, 246, opts.mature ? 15 : 17, Math.PI + 0.22, -0.22);
        ctx.stroke();
        if (opts.lashes) {
          ctx.lineWidth = 3.4;
          const dir = idx === 0 ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(ex + dir * 16, 238);
          ctx.lineTo(ex + dir * 23, 232);
          ctx.stroke();
        }
      } else {
        const isShock = emotion === 'shock' || emotion === 'beet';
        const isTired = emotion === 'tired';
        const eyeRx = isShock ? (opts.mature ? 16 : 18) : opts.mature ? 15.5 : 17;
        const eyeRy = isShock ? (opts.mature ? 16 : 19.5) : isTired ? 11.5 : opts.mature ? 12.2 : 16.5;

        // Sclera
        ctx.fillStyle = '#fffaf7';
        ctx.beginPath();
        ctx.ellipse(ex, 238, eyeRx, eyeRy, 0, 0, Math.PI * 2);
        ctx.fill();

        // Clip iris cleanly inside sclera
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ex, 238, eyeRx, eyeRy, 0, 0, Math.PI * 2);
        ctx.clip();

        // Radial painted anime iris (calmer smaller iris for mature Mom)
        const ix = ex + lookX * 6.5;
        const iy = isTired ? 241 : 239;
        const irisR = isShock ? 9 : opts.mature ? 9.4 : 12;
        const ig = ctx.createRadialGradient(ix, iy - 4, 2, ix, iy, irisR);
        ig.addColorStop(0, opts.eyeHi);
        ig.addColorStop(0.68, opts.eyeColor);
        ig.addColorStop(1, '#1a1016');
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.arc(ix, iy, irisR, 0, Math.PI * 2);
        ctx.fill();

        // Pupil
        ctx.fillStyle = '#190e14';
        ctx.beginPath();
        ctx.arc(ix, iy, isShock ? 4.0 : opts.mature ? 4.5 : 5.4, 0, Math.PI * 2);
        ctx.fill();

        // Soft bottom rim glow inside iris
        if (!opts.mature) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
          ctx.beginPath();
          ctx.ellipse(ix, iy + 7, 6.2, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Dual painted sparkle highlights (subtle single gleam for Mom)
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ix - (opts.mature ? 3.2 : 4.2), iy - (opts.mature ? 3.6 : 5), opts.mature ? 2.8 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        if (!opts.mature) {
          ctx.beginPath();
          ctx.arc(ix + 4.0, iy + 4.5, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Upper lid drop for tired/sad
        if (isTired) {
          ctx.fillStyle = skin;
          ctx.fillRect(ex - 22, 214, 44, 20);
        }
        ctx.restore();

        // Soft adult upper eyelid crease above eye for Mom
        if (opts.mature && !isShock) {
          ctx.strokeStyle = 'rgba(128, 76, 62, 0.38)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(ex, 236, 14.5, Math.PI + 0.4, -0.4);
          ctx.stroke();
        }

        // Crisp upper lash arch
        ctx.strokeStyle = ink;
        ctx.lineWidth = opts.mature ? 4.8 : 5.4;
        ctx.beginPath();
        const topY = isTired ? 231 : 238 - eyeRy - 2;
        if (idx === 0) {
          ctx.moveTo(ex - (opts.mature ? 18 : 21), 233);
          ctx.quadraticCurveTo(ex, topY, ex + (opts.mature ? 15 : 17), 235);
        } else {
          ctx.moveTo(ex - (opts.mature ? 15 : 17), 235);
          ctx.quadraticCurveTo(ex, topY, ex + (opts.mature ? 18 : 21), 233);
        }
        ctx.stroke();

        // Signature cute wing lashes
        if (opts.lashes) {
          ctx.lineWidth = 3.5;
          const dir = idx === 0 ? -1 : 1;
          ctx.beginPath();
          ctx.moveTo(ex + dir * 18, 231);
          ctx.lineTo(ex + dir * 25, 224);
          ctx.moveTo(ex + dir * 19, 237);
          ctx.lineTo(ex + dir * 25, 234);
          ctx.stroke();
        }

        // Sad glossy teardrop shimmer
        if (emotion === 'sad') {
          ctx.fillStyle = '#8ad6ff';
          ctx.beginPath();
          ctx.ellipse(ex + (idx === 0 ? -10 : 10), 255, 5.2, 7.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(ex + (idx === 0 ? -11.5 : 8.5), 253, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // Delicate painted nose curve
    ctx.strokeStyle = '#a86b52';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(256, 261);
    ctx.quadraticCurveTo(261, 275, 253, 281);
    ctx.stroke();

    // Dynamic mouth — wide curved D-smile with teeth when happy/laughing/helpful!
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.4;
    if (emotion === 'happy' || emotion === 'laugh' || (mStep > 0.14 && emotion !== 'shock' && emotion !== 'beet' && emotion !== 'sad')) {
      const openAmt = Math.max(emotion === 'laugh' ? 0.92 : emotion === 'happy' ? 0.68 : 0.35, mStep);
      const mh = 12 + openAmt * 16;
      const mw = emotion === 'laugh' ? 24 : 21;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(256 - mw, 304);
      ctx.lineTo(256 + mw, 304);
      ctx.quadraticCurveTo(256 + mw, 304 + mh * 1.35, 256, 304 + mh * 1.35);
      ctx.quadraticCurveTo(256 - mw, 304 + mh * 1.35, 256 - mw, 304);
      ctx.closePath();
      ctx.fillStyle = '#782638';
      ctx.fill();
      ctx.clip();
      // Clean white top teeth bar
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(256 - mw, 303, mw * 2, 8.5);
      // Warm coral tongue arc
      ctx.fillStyle = '#ec7d94';
      ctx.beginPath();
      ctx.arc(256, 304 + mh * 1.25, mw * 0.66, Math.PI, 0);
      ctx.fill();
      ctx.restore();
      // Outer crisp smile outline
      ctx.beginPath();
      ctx.moveTo(256 - mw, 304);
      ctx.lineTo(256 + mw, 304);
      ctx.quadraticCurveTo(256 + mw, 304 + mh * 1.35, 256, 304 + mh * 1.35);
      ctx.quadraticCurveTo(256 - mw, 304 + mh * 1.35, 256 - mw, 304);
      ctx.closePath();
      ctx.stroke();
    } else if (emotion === 'shock' || emotion === 'beet') {
      ctx.fillStyle = '#782638';
      ctx.beginPath();
      ctx.ellipse(256, 315, 13, 15 + mStep * 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillRect(247, 302, 18, 4.5);
      ctx.fillStyle = '#ec7d94';
      ctx.beginPath();
      ctx.arc(256, 323, 8, Math.PI, 0);
      ctx.fill();
    } else if (emotion === 'sad') {
      ctx.beginPath();
      ctx.moveTo(238, 318);
      ctx.quadraticCurveTo(256, 305, 274, 318);
      ctx.stroke();
    } else if (emotion === 'tired') {
      ctx.beginPath();
      ctx.moveTo(240, 313);
      ctx.quadraticCurveTo(256, 308, 272, 314);
      ctx.stroke();
    } else if (emotion === 'wink') {
      ctx.fillStyle = opts.lipColor;
      ctx.beginPath();
      ctx.moveTo(236, 308);
      ctx.quadraticCurveTo(256, 330, 279, 304);
      ctx.quadraticCurveTo(256, 314, 236, 308);
      ctx.fill();
      ctx.stroke();
    } else {
      // Sweet gentle smile (with sculpted rosy lipstick for Mom)
      if (opts.mature) {
        ctx.fillStyle = opts.lipColor;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.moveTo(234, 310);
        ctx.quadraticCurveTo(246, 304, 256, 308);
        ctx.quadraticCurveTo(266, 304, 278, 310);
        ctx.quadraticCurveTo(256, 326, 234, 310);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#6f2e3b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(234, 310);
        ctx.quadraticCurveTo(256, 320, 278, 310);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(256, 316, 6.5, 2.0, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(236, 309);
        ctx.quadraticCurveTo(256, 326, 276, 309);
        ctx.stroke();
        // Subtle lower lip gloss tint
        ctx.fillStyle = opts.lipColor;
        ctx.globalAlpha = 0.52;
        ctx.beginPath();
        ctx.ellipse(256, 319, 8.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Minty toothpaste foam bubbles right at mouth corner while brushing teeth!
    if (maskState === 'tooth-foam') {
      ctx.save();
      ctx.fillStyle = 'rgba(244, 252, 255, 0.94)';
      ctx.strokeStyle = 'rgba(128, 206, 212, 0.65)';
      ctx.lineWidth = 1.8;
      [[242, 314, 9], [256, 318, 10], [272, 313, 8.5], [280, 322, 6]].forEach(([bx, by, br]) => {
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      ctx.restore();
    }

    ctx.restore();
    tex.needsUpdate = true;
  }

  draw();

  return {
    texture: tex,
    draw,
    setSkin(nextSkin: string) {
      if (nextSkin !== skin) {
        skin = nextSkin;
        lastKey = '';
      }
    },
  };
}
