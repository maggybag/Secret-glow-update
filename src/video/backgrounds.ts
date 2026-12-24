import { drawClassmate } from './characters';
import { BackgroundId, ForegroundId } from './types';

const INK = '#4B2435';

function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string | CanvasGradient,
  stroke = true,
  lw = 2.6
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function drawSunbeam(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  x4: number,
  y4: number,
  col = '255, 244, 198',
  alpha = 0.28
) {
  const g = ctx.createLinearGradient(x1, y1, (x3 + x4) * 0.5, (y3 + y4) * 0.5);
  g.addColorStop(0, `rgba(${col}, ${alpha})`);
  g.addColorStop(0.6, `rgba(${col}, ${alpha * 0.42})`);
  g.addColorStop(1, `rgba(${col}, 0)`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPerspectiveFloor(
  ctx: CanvasRenderingContext2D,
  yTop: number,
  c1: string,
  c2: string,
  vpX = 640,
  cols = 10,
  rows = 6,
  spread = 1.0
) {
  ctx.save();
  const base = ctx.createLinearGradient(0, yTop, 0, 720);
  base.addColorStop(0, c1);
  base.addColorStop(1, c2);
  ctx.fillStyle = base;
  ctx.fillRect(0, yTop, 1280, 720 - yTop);

  // Perspective tile lines converging naturally toward vanishing point
  ctx.strokeStyle = 'rgba(75, 42, 52, 0.14)';
  ctx.lineWidth = 2;
  for (let i = -cols; i <= cols; i++) {
    const topX = vpX + i * (120 / cols) * spread * 1.4;
    const botX = vpX + i * (1280 / cols) * spread;
    ctx.beginPath();
    ctx.moveTo(topX, yTop);
    ctx.lineTo(botX, 720);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    const t = Math.pow(r / rows, 1.45);
    const ry = yTop + t * (720 - yTop);
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(1280, ry);
    ctx.stroke();
  }
  // Subtle baseboard trim
  ctx.strokeStyle = 'rgba(75, 36, 53, 0.25)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, yTop);
  ctx.lineTo(1280, yTop);
  ctx.stroke();
  ctx.restore();
}

function drawPerspectiveCheckerFloor(
  ctx: CanvasRenderingContext2D,
  yTop: number,
  c1: string,
  c2: string,
  vpX = 640,
  cols = 8,
  rows = 6
) {
  ctx.save();
  ctx.fillStyle = c1;
  ctx.fillRect(0, yTop, 1280, 720 - yTop);
  for (let r = 0; r < rows; r++) {
    const t0 = Math.pow(r / rows, 1.42);
    const t1 = Math.pow((r + 1) / rows, 1.42);
    const y0 = yTop + t0 * (720 - yTop);
    const y1 = yTop + t1 * (720 - yTop);
    const w0 = 320 + t0 * 960;
    const w1 = 320 + t1 * 960;
    for (let c = -cols; c < cols; c++) {
      if ((r + c) % 2 === 0) continue;
      const x0L = vpX + (c / cols) * w0;
      const x0R = vpX + ((c + 1) / cols) * w0;
      const x1L = vpX + (c / cols) * w1;
      const x1R = vpX + ((c + 1) / cols) * w1;
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.moveTo(x0L, y0);
      ctx.lineTo(x0R, y0);
      ctx.lineTo(x1R, y1);
      ctx.lineTo(x1L, y1);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(75, 36, 53, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, yTop);
  ctx.lineTo(1280, yTop);
  ctx.stroke();
  ctx.restore();
}

function drawHangingPlant(ctx: CanvasRenderingContext2D, x: number, y: number, w = 78) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, y);
  ctx.stroke();
  rr(ctx, x - w * 0.42, y, w * 0.84, w * 0.56, 12, '#DF9278', true, 2.5);
  rr(ctx, x - w * 0.48, y - 4, w * 0.96, 12, 6, '#C87960', true, 2.2);
  const leaf = (lx: number, ly: number, a: number, s = 1, col = '#6CA86A') => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  };
  for (let i = 0; i < 6; i++) {
    leaf(x - 28 + i * 11, y - 4 + (i % 2) * 8, (i - 2.5) * 0.25, 1.05, i % 2 ? '#7EBC7B' : '#5F9A5D');
  }
  [
    [x - 22, y + 36, -0.3],
    [x - 18, y + 62, 0.2],
    [x + 24, y + 40, 0.4],
    [x + 28, y + 70, -0.25],
    [x + 20, y + 96, 0.35],
  ].forEach(([lx, ly, a], i) => leaf(lx, ly, a, 0.85, i % 2 ? '#7EBC7B' : '#5D9B5A'));
  ctx.restore();
}

function drawWallStars(ctx: CanvasRenderingContext2D, pts: [number, number, string, number][]) {
  pts.forEach(([sx, sy, col, r]) => {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = col;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.5;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
}

function drawBookshelf(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  rr(ctx, x, y, w, h, 10, '#D7CCF0', true, 3);
  rr(ctx, x + 12, y + 12, w - 24, h - 24, 6, '#C8B8E3', true, 2);
  const sh = (h - 24) / 3;
  for (let i = 1; i < 3; i++) {
    rr(ctx, x + 4, y + 12 + i * sh - 6, w - 8, 12, 4, '#F5BDD2', true, 2.2);
  }
  const bookCols = ['#5F8B96', '#4E6B8A', '#886E9E', '#E88AA8', '#FDE49B', '#9DBB98', '#F7B787'];
  let bx = x + 20;
  bookCols.forEach((c, i) => {
    const bw = 18 + (i % 2) * 5;
    const bh = 64 + (i % 3) * 12;
    if (bx + bw < x + w - 18) {
      rr(ctx, bx, y + 12 + sh - 6 - bh, bw, bh, 4, c, true, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(bx + 3, y + 12 + sh - 6 - bh + 12, bw - 6, 5);
      bx += bw + 4;
    }
  });
  const r2y = y + 12 + sh * 2 - 6;
  rr(ctx, x + 24, r2y - 52, 62, 46, 10, '#F7B2C9', true, 2.2);
  ctx.fillStyle = '#FFF';
  ctx.beginPath();
  ctx.arc(x + 55, r2y - 29, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#557A95';
  ctx.beginPath();
  ctx.arc(x + 55, r2y - 29, 7, 0, Math.PI * 2);
  ctx.fill();
  rr(ctx, x + 108, r2y - 58, 44, 52, 12, '#FFF3DE', true, 2.2);
  rr(ctx, x + 112, r2y - 68, 36, 12, 5, '#76B5DC', true, 2);
  ctx.fillStyle = '#92DFCC';
  ctx.beginPath();
  ctx.arc(x + 182, r2y - 28, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const r3y = y + h - 12;
  rr(ctx, x + 24, r3y - 54, 92, 52, 8, '#FFF7EA', true, 2.2);
  rr(ctx, x + 134, r3y - 44, 58, 42, 10, '#F5C4D5', true, 2.2);
  ctx.restore();
}

function drawCorkboard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  rr(ctx, x, y, w, h, 10, '#D4B093', true, 3);
  rr(ctx, x + 10, y + 10, w - 20, h - 20, 6, '#E4C4A8', false);
  rr(ctx, x + 20, y + 22, 72, 98, 4, '#9AC8EB', true, 2);
  ctx.fillStyle = '#FFF';
  ctx.font = '800 12px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GLOW', x + 56, y + 58);
  ctx.fillText('30 DAY', x + 56, y + 84);
  rr(ctx, x + 106, y + 24, 62, 68, 4, '#FFF', true, 2);
  ctx.fillStyle = '#F7CBD8';
  ctx.fillRect(x + 112, y + 30, 50, 44);
  rr(ctx, x + 180, y + 36, 60, 78, 4, '#FAD6E4', true, 2);
  ctx.fillStyle = INK;
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText('$0 BET', x + 210, y + 80);
  ctx.restore();
}

function drawCityWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  mode: 'day' | 'morning' | 'sunset' = 'day'
) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (mode === 'morning') {
    g.addColorStop(0, '#A8DCFB');
    g.addColorStop(1, '#FFF3CC');
  } else if (mode === 'sunset') {
    g.addColorStop(0, '#CFAFEA');
    g.addColorStop(0.55, '#F8BFD4');
    g.addColorStop(1, '#FFE7B5');
  } else {
    g.addColorStop(0, '#BFE4FC');
    g.addColorStop(1, '#EEF8FF');
  }
  rr(ctx, x, y, w, h, 24, g, false);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 24);
  ctx.clip();
  // soft clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.28, y + h * 0.28, 48, 17, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.36, y + h * 0.24, 28, 18, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.72, y + h * 0.34, 42, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // distant soft skyline + sunlit green treetops
  ctx.fillStyle = mode === 'sunset' ? '#BCA5DC' : '#AFC4DF';
  for (let i = 0; i < 6; i++) {
    const bx = x + i * (w / 5.5);
    const bh = 62 + ((i * 29) % 58);
    ctx.fillRect(bx, y + h - bh, w / 5.2, bh);
  }
  ctx.fillStyle = '#92CE9A';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(x + i * (w / 6), y + h - 18, 36 + (i % 2) * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  rr(ctx, x, y, w, h, 24, undefined, true, 12);
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 8;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  rr(ctx, x, y, w, h, 24, undefined, true, 3.2);
  ctx.fillStyle = '#FFF';
  ctx.fillRect(x + w / 2 - 4, y + 4, 8, h - 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(x + w / 2 - 4, y + 4, 8, h - 8);
  // cute sill vase
  rr(ctx, x + w * 0.18, y + h - 40, 22, 32, 9, '#FFF8EE', true, 2);
  ctx.fillStyle = '#A889D4';
  ctx.beginPath();
  ctx.arc(x + w * 0.18 + 11, y + h - 50, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawStarburst(ctx: CanvasRenderingContext2D, c1: string, c2: string) {
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.translate(640, 360);
  ctx.fillStyle = c2;
  const rays = 18;
  for (let i = 0; i < rays; i++) {
    const a1 = (i / rays) * Math.PI * 2;
    const a2 = ((i + 0.48) / rays) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a1) * 900, Math.sin(a1) * 900);
    ctx.lineTo(Math.cos(a2) * 900, Math.sin(a2) * 900);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ── Rich Diverse School Classmates WITH REAL EXPRESSIVE FACES! ──────────────
interface StudentSpec {
  x: number;
  y: number;
  s: number;
  shirt: string;
  pants?: string;
  hair: string;
  skin: string;
  bag?: string;
  style?: 'hijab' | 'braids' | 'curly' | 'bob' | 'boy-fade' | 'ponytail';
  glasses?: boolean;
  holding?: 'book' | 'phone' | 'cup' | 'none';
  facing?: 'front' | 'back';
  expr?: 'smile' | 'chat' | 'tired';
}

function drawBgStudents(ctx: CanvasRenderingContext2D, list: StudentSpec[]) {
  const irisPalette = ['#5C4234', '#3D6A68', '#52497A', '#6E4C36', '#46684C', '#3B4C66'];
  list.forEach((st, idx) => {
    const expr = st.expr === 'tired' ? 'tired' : st.expr === 'chat' ? 'laugh' : 'sweet';
    // Render classmates at full natural height matching Momo, Tori, and Mom
    drawClassmate(ctx, st.x, st.y, st.s, {
      shirt: st.shirt,
      pants: st.pants ?? '#556982',
      hair: st.hair,
      skin: st.skin,
      iris: irisPalette[idx % irisPalette.length],
      bag: st.bag,
      style: st.style ?? 'bob',
      glasses: st.glasses,
      holding: st.holding,
      facing: st.facing,
      expr,
      longSleeve: st.style !== 'boy-fade' || idx % 2 === 0,
      flipX: idx % 2 === 1 && st.facing !== 'back',
    });
  });
}

function drawBackgroundRaw(ctx: CanvasRenderingContext2D, bg: BackgroundId) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;

  switch (bg) {
    // ── 1. BEDROOM (Perspective, Sunbeams, Cozy Ruffled Bed, Fairy Lights) ───
    case 'bedroom-desk': {
      const wg = ctx.createLinearGradient(0, 0, 0, 560);
      wg.addColorStop(0, '#CFBEEF');
      wg.addColorStop(1, '#F1E3F8');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, 1280, 560);
      // Perspective side wall panels for real room depth
      ctx.fillStyle = 'rgba(130, 108, 172, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(140, 62);
      ctx.lineTo(140, 560);
      ctx.lineTo(0, 630);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(1280, 0);
      ctx.lineTo(1140, 62);
      ctx.lineTo(1140, 560);
      ctx.lineTo(1280, 630);
      ctx.closePath();
      ctx.fill();
      // Ceiling trim
      ctx.fillStyle = '#FAF5FC';
      ctx.fillRect(0, 0, 1280, 32);

      drawPerspectiveFloor(ctx, 560, '#F7DCE6', '#EAC6D5', 640, 9, 5);
      drawWallStars(ctx, [
        [330, 118, '#B8F2E6', 14],
        [385, 168, '#FFF5C2', 11],
        [818, 122, '#FFF2C0', 13],
        [876, 174, '#D1F7EA', 15],
        [455, 86, '#FFD6E7', 10],
      ]);
      drawCityWindow(ctx, 470, 122, 340, 214, 'morning');
      // Dramatic warm morning window light slashing across bed & floor!
      drawSunbeam(ctx, 470, 126, 810, 126, 1080, 720, 360, 720, '255, 240, 186', 0.28);

      // Star pendant lamp
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(640, 0);
      ctx.lineTo(640, 152);
      ctx.stroke();
      drawWallStars(ctx, [[640, 176, '#FFF7B8', 42]]);

      // Pastel rainbow rug
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(980, 632, 134, 46, 0, Math.PI, 0);
      ctx.strokeStyle = '#F7A8C4';
      ctx.lineWidth = 22;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(980, 632, 110, 36, 0, Math.PI, 0);
      ctx.strokeStyle = '#FFE58A';
      ctx.lineWidth = 18;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(980, 632, 86, 26, 0, Math.PI, 0);
      ctx.strokeStyle = '#B8E4F8';
      ctx.lineWidth = 18;
      ctx.stroke();
      ctx.restore();

      drawBookshelf(ctx, 64, 156, 224, 398);
      drawHangingPlant(ctx, 140, 96, 84);
      // Bed with contact shadow
      ctx.fillStyle = 'rgba(75, 36, 53, 0.14)';
      ctx.beginPath();
      ctx.ellipse(642, 586, 240, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      rr(ctx, 446, 366, 392, 134, 28, '#535A72', true, 3.4);
      rr(ctx, 434, 442, 416, 134, 26, '#FFF4E6', true, 3.4);
      rr(ctx, 438, 502, 408, 72, 20, '#F5B0CA', true, 3);
      ctx.fillStyle = '#D985AC';
      for (let i = 0; i < 6; i++) ctx.fillRect(468 + i * 62, 504, 18, 68);
      rr(ctx, 466, 400, 166, 62, 22, '#FFF9F4', true, 2.8);
      rr(ctx, 646, 400, 166, 62, 22, '#FFE0EC', true, 2.8);
      // Purple heart pillow
      ctx.fillStyle = '#B074D6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(624, 436, 20, 0, Math.PI * 2);
      ctx.arc(656, 436, 20, 0, Math.PI * 2);
      ctx.moveTo(605, 442);
      ctx.lineTo(640, 480);
      ctx.lineTo(675, 442);
      ctx.fill();
      ctx.stroke();

      // Floor lamp casting warm glow
      const lg = ctx.createRadialGradient(354, 276, 10, 354, 276, 150);
      lg.addColorStop(0, 'rgba(255, 232, 156, 0.36)');
      lg.addColorStop(1, 'rgba(255, 232, 156, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(354, 276, 150, 0, Math.PI * 2);
      ctx.fill();
      rr(ctx, 344, 304, 20, 250, 8, '#D7CDF2', true, 2.4);
      ctx.fillStyle = '#F7C2D5';
      ctx.beginPath();
      ctx.moveTo(318, 224);
      ctx.lineTo(390, 224);
      ctx.lineTo(410, 314);
      ctx.lineTo(298, 314);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawCorkboard(ctx, 916, 174, 284, 168);
      rr(ctx, 922, 114, 272, 20, 8, '#F7BBD0', true, 2.6);
      rr(ctx, 948, 62, 54, 52, 10, '#A5DEC5', true, 2.2);
      rr(ctx, 1084, 54, 84, 60, 14, '#FAD2DE', true, 2.2);
      // Warm fairy string lights
      ctx.strokeStyle = '#6E4C5E';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 62);
      ctx.quadraticCurveTo(340, 140, 640, 54);
      ctx.quadraticCurveTo(960, 130, 1280, 48);
      ctx.stroke();
      const bulbs = ['#FFE78A', '#FFB5CE', '#B8F2E6', '#FFD9B3', '#D6C2FF'];
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const bx = 40 + t * 1200;
        const by = 66 + Math.sin(t * Math.PI * 2) * 32;
        ctx.fillStyle = bulbs[i % bulbs.length];
        ctx.beginPath();
        ctx.arc(bx, by + 10, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      break;
    }

    // ── 2. BEDROOM CLOSET (Perspective Sunlit Dressing Area + Rack) ──────────
    case 'bedroom-closet': {
      const wg = ctx.createLinearGradient(0, 0, 0, 560);
      wg.addColorStop(0, '#A8C6C8');
      wg.addColorStop(1, '#CFE2E0');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, 1280, 560);
      // Side walls
      ctx.fillStyle = 'rgba(72, 108, 114, 0.14)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(140, 60);
      ctx.lineTo(140, 560);
      ctx.lineTo(0, 640);
      ctx.closePath();
      ctx.fill();
      drawPerspectiveFloor(ctx, 560, '#F5E4D6', '#E8CEBE', 640, 9, 5);
      drawCityWindow(ctx, 900, 86, 310, 294, 'morning');
      drawSunbeam(ctx, 900, 90, 1210, 90, 980, 720, 320, 720, '255, 240, 186', 0.3);
      drawHangingPlant(ctx, 860, 82, 74);
      drawCorkboard(ctx, 82, 128, 250, 152);
      // Full-length brass arched mirror left!
      rr(ctx, 110, 316, 126, 248, 63, '#E8C06B', true, 3.2);
      rr(ctx, 122, 328, 102, 224, 51, '#E6F5FA', true, 2.2);
      // Wall clock
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(410, 146, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(410, 146);
      ctx.lineTo(410, 118);
      ctx.moveTo(410, 146);
      ctx.lineTo(434, 156);
      ctx.stroke();
      // Golden boutique clothing rack with coordinated Mon–Fri casual capsule!
      ctx.strokeStyle = '#D9A74B';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(310, 198);
      ctx.lineTo(840, 198);
      ctx.moveTo(336, 198);
      ctx.lineTo(336, 558);
      ctx.moveTo(814, 198);
      ctx.lineTo(814, 558);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      const hangCols = ['#F5B8C9', '#FDE18F', '#CFE5F2', '#A8CFB0', '#D4BDF2'];
      const days = ['M', 'T', 'W', 'T', 'F'];
      hangCols.forEach((col, i) => {
        const hx = 398 + i * 94;
        ctx.beginPath();
        ctx.moveTo(hx, 198);
        ctx.lineTo(hx, 232);
        ctx.stroke();
        rr(ctx, hx - 38, 232, 76, 146, 18, col, true, 2.8);
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(hx, 286, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '800 15px "Bricolage Grotesque", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(days[i], hx, 292);
      });
      // Plush oval rug
      ctx.fillStyle = '#F7C9D7';
      ctx.beginPath();
      ctx.ellipse(575, 628, 320, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    // ── 3. FRONT DOOR (Warm Morning Entryway w/ Perspective & Light Beams!) ──
    case 'front-door': {
      const wg = ctx.createLinearGradient(0, 0, 0, 560);
      wg.addColorStop(0, '#FFF0E4');
      wg.addColorStop(1, '#F6D5CA');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, 1280, 560);
      // Perspective left staircase nook peeking in background!
      ctx.fillStyle = '#EED4C7';
      ctx.fillRect(0, 0, 260, 560);
      for (let i = 0; i < 6; i++) {
        rr(ctx, 20 + i * 24, 340 + i * 32, 160, 22, 4, '#DFB496', true, 2);
      }
      // Wainscoting panels
      ctx.fillStyle = '#F0D2C6';
      ctx.fillRect(260, 382, 1020, 178);
      for (let x = 280; x < 1260; x += 120) {
        rr(ctx, x, 400, 96, 134, 8, '#F8E3DA', true, 2);
      }
      drawPerspectiveFloor(ctx, 560, '#E8BC9F', '#D9A685', 640, 10, 6);
      // Arched brass hallway mirror + console table w/ vase
      rr(ctx, 412, 122, 178, 240, 88, '#F7CE78', true, 3.4);
      rr(ctx, 428, 138, 146, 208, 72, '#E4F3FA', true, 2.6);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.moveTo(450, 320);
      ctx.lineTo(525, 150);
      ctx.lineTo(552, 150);
      ctx.lineTo(476, 320);
      ctx.closePath();
      ctx.fill();
      rr(ctx, 376, 398, 250, 22, 8, '#D7A582', true, 2.6);
      rr(ctx, 394, 420, 16, 140, 4, '#C59270', true, 2.2);
      rr(ctx, 592, 420, 16, 140, 4, '#C59270', true, 2.2);
      // Small ceramic flower vase on console
      rr(ctx, 534, 356, 32, 42, 10, '#FFF8EE', true, 2.2);
      ctx.fillStyle = '#F28FB2';
      ctx.beginPath();
      ctx.arc(544, 344, 9, 0, Math.PI * 2);
      ctx.arc(556, 342, 10, 0, Math.PI * 2);
      ctx.fill();
      // Sage front door with sunlit glass window
      rr(ctx, 790, 92, 272, 468, 18, '#8FB588', true, 3.8);
      rr(ctx, 826, 128, 200, 152, 14, '#CBE7F7', true, 3);
      ctx.fillStyle = '#FFF7C2';
      ctx.beginPath();
      ctx.arc(926, 208, 52, 0, Math.PI * 2);
      ctx.fill();
      rr(ctx, 826, 314, 200, 198, 12, '#7EA378', true, 2.6);
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath();
      ctx.arc(822, 368, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bright diagonal morning sunlight beam pouring through the door window!
      drawSunbeam(ctx, 826, 130, 1026, 130, 720, 720, 180, 720, '255, 240, 184', 0.3);
      // Welcome mat
      ctx.fillStyle = '#CFA17C';
      ctx.beginPath();
      ctx.moveTo(760, 576);
      ctx.lineTo(1090, 576);
      ctx.lineTo(1124, 628);
      ctx.lineTo(726, 628);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF5E8';
      ctx.font = '800 18px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HELLO', 925, 608);
      // Backpack & shoes by door
      rr(ctx, 86, 178, 210, 24, 8, '#D7A582', true, 2.6);
      rr(ctx, 114, 210, 102, 122, 22, '#F4A6BE', true, 2.6);
      rr(ctx, 102, 514, 68, 28, 12, '#F598B5', true, 2.2);
      rr(ctx, 186, 514, 68, 28, 12, '#7AB0DF', true, 2.2);
      drawHangingPlant(ctx, 686, 86, 72);
      drawHangingPlant(ctx, 1152, 110, 82);
      break;
    }

    // ── 4. KITCHEN (Perspective Cafe Kitchen w/ Lights, Pans & Sunbeams!) ────
    case 'kitchen': {
      const wg = ctx.createLinearGradient(0, 0, 0, 560);
      wg.addColorStop(0, '#FFF7EA');
      wg.addColorStop(1, '#F8E6DA');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, 1280, 560);
      // Ceiling soffit & pendant lamps
      ctx.fillStyle = '#F0DFD2';
      ctx.fillRect(0, 0, 1280, 34);
      [480, 800].forEach((lx) => {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(lx, 34);
        ctx.lineTo(lx, 84);
        ctx.stroke();
        ctx.fillStyle = '#FFF0B8';
        ctx.beginPath();
        ctx.arc(lx, 96, 18, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const lg = ctx.createRadialGradient(lx, 104, 8, lx, 140, 120);
        lg.addColorStop(0, 'rgba(255, 240, 178, 0.34)');
        lg.addColorStop(1, 'rgba(255, 240, 178, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, 120, 120, 0, Math.PI * 2);
        ctx.fill();
      });
      // Subway tile backsplash
      ctx.fillStyle = '#FAF2EC';
      ctx.fillRect(0, 292, 1280, 134);
      ctx.strokeStyle = 'rgba(75,36,53,0.08)';
      ctx.lineWidth = 1.8;
      for (let y = 292; y < 426; y += 26) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1280, y);
        ctx.stroke();
        const off = (y / 26) % 2 === 0 ? 0 : 32;
        for (let x = off; x < 1280; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 26);
          ctx.stroke();
        }
      }
      drawPerspectiveCheckerFloor(ctx, 560, '#FFF8EE', '#F4D8E2', 640, 8, 6);
      // Retro mint fridge
      rr(ctx, 52, 84, 246, 476, 36, '#B8DFD6', true, 3.6);
      ctx.beginPath();
      ctx.moveTo(52, 268);
      ctx.lineTo(298, 268);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      rr(ctx, 256, 152, 16, 76, 8, '#FFF', true, 2.4);
      rr(ctx, 256, 302, 16, 116, 8, '#FFF', true, 2.4);
      drawWallStars(ctx, [
        [136, 180, '#FDE49B', 14],
        [188, 214, '#F7A8C4', 12],
      ]);
      // Bright sunlit kitchen window + sunbeam
      drawCityWindow(ctx, 568, 66, 340, 224, 'morning');
      drawSunbeam(ctx, 568, 70, 908, 70, 1140, 720, 420, 720, '255, 242, 192', 0.28);
      drawHangingPlant(ctx, 526, 76, 68);
      // Sage cabinets + utensil bar with gleaming spoons
      rr(ctx, 336, 70, 178, 178, 16, '#A5C79F', true, 3);
      rr(ctx, 956, 70, 272, 178, 16, '#A5C79F', true, 3);
      rr(ctx, 362, 286, 156, 8, 4, '#6B525A', true, 2);
      [390, 424, 458, 492].forEach((sx, i) => {
        ctx.fillStyle = i < 2 ? '#DFEEF8' : '#F4C16B';
        ctx.beginPath();
        ctx.ellipse(sx, 334, 8, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(sx - 2, 294, 4, 28);
      });
      // Marble counter & lower cabinets
      rr(ctx, 326, 408, 920, 152, 14, '#B9D4B2', true, 3.2);
      rr(ctx, 314, 390, 944, 28, 10, '#FFFDF9', true, 3);
      for (let i = 0; i < 4; i++) {
        rr(ctx, 350 + i * 222, 434, 198, 44, 10, '#A5C79F', true, 2.4);
        rr(ctx, 426 + i * 222, 452, 46, 8, 4, '#F2C14E', true, 2);
      }
      // Oats jar, honey pot, strawberry bowl
      rr(ctx, 976, 320, 58, 70, 14, '#F7EBCE', true, 2.6);
      rr(ctx, 970, 306, 70, 16, 6, '#D9A077', true, 2.4);
      rr(ctx, 1054, 334, 52, 56, 18, '#F5C44B', true, 2.6);
      rr(ctx, 1050, 322, 60, 14, 6, '#FFF', true, 2.2);
      ctx.fillStyle = '#E6497E';
      ctx.beginPath();
      ctx.arc(1152, 372, 12, 0, Math.PI * 2);
      ctx.arc(1170, 368, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      rr(ctx, 1126, 372, 70, 20, 10, '#FFF', true, 2.2);
      break;
    }

    // ── 5. KITCHEN ANGLE (Golden-Hour Reverse Angle w/ Steam & Shelves!) ──────
    case 'kitchen-angle': {
      const wg = ctx.createLinearGradient(0, 0, 0, 560);
      wg.addColorStop(0, '#FFF5E6');
      wg.addColorStop(1, '#F7E0CE');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, 1280, 560);
      drawPerspectiveCheckerFloor(ctx, 560, '#FFF8EE', '#F4D8E2', 520, 8, 6);
      drawCityWindow(ctx, 98, 78, 372, 268, 'morning');
      drawSunbeam(ctx, 104, 82, 466, 82, 1080, 720, 340, 720, '255, 240, 186', 0.36);
      // Warm open oak shelves lined with ceramic mugs & jars
      rr(ctx, 640, 162, 540, 18, 6, '#D9A77F', true, 2.6);
      rr(ctx, 640, 284, 540, 18, 6, '#D9A77F', true, 2.6);
      [690, 760, 830, 960, 1040, 1110].forEach((mx, i) => {
        rr(
          ctx,
          mx,
          i < 3 ? 112 : 234,
          44,
          48,
          10,
          ['#F7BFD0', '#FFF6E8', '#BEE0F5', '#C6E6C3', '#FFE59E', '#E3C2F2'][i],
          true,
          2.2
        );
      });
      // Marble island foreground with teapot & rising steam
      rr(ctx, 0, 428, 1280, 132, 0, '#B9D4B2', true, 3);
      rr(ctx, 0, 408, 1280, 28, 0, '#FFFDF9', true, 3);
      rr(ctx, 880, 346, 68, 62, 22, '#F7BED2', true, 2.6);
      rr(ctx, 900, 336, 28, 12, 5, '#FFF', true, 2);
      drawHangingPlant(ctx, 560, 74, 72);
      break;
    }

    // ── 6. BATHROOM VANITY (Perspective Spa Vanity w/ Glowing Bulbs & Light!) ─
    case 'bathroom-vanity': {
      const wg = ctx.createLinearGradient(0, 0, 0, 560);
      wg.addColorStop(0, '#E3F4FA');
      wg.addColorStop(1, '#F5FBFD');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, 1280, 560);
      // Perspective frosted window left casting clean daylight glow!
      rr(ctx, 44, 72, 198, 250, 20, '#D7F1FC', true, 3.2);
      drawSunbeam(ctx, 44, 76, 242, 76, 760, 720, 200, 720, '232, 248, 255', 0.34);
      // Soft subway tile lines
      ctx.strokeStyle = 'rgba(75,36,53,0.08)';
      ctx.lineWidth = 1.8;
      for (let y = 0; y < 410; y += 38) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1280, y);
        ctx.stroke();
        const off = (y / 38) % 2 === 0 ? 0 : 42;
        for (let x = off; x < 1280; x += 84) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 38);
          ctx.stroke();
        }
      }
      drawPerspectiveCheckerFloor(ctx, 560, '#FFFDFB', '#CFE8F2', 640, 8, 6);
      // Big pink arched Hollywood mirror with warm light halos
      rr(ctx, 356, 62, 568, 314, 156, '#F7BED2', true, 3.8);
      const mg = ctx.createLinearGradient(380, 86, 900, 350);
      mg.addColorStop(0, '#D9F1FC');
      mg.addColorStop(1, '#FFF9F4');
      rr(ctx, 384, 90, 512, 260, 128, mg, true, 2.8);
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.moveTo(450, 350);
      ctx.lineTo(570, 90);
      ctx.lineTo(626, 90);
      ctx.lineTo(506, 350);
      ctx.closePath();
      ctx.fill();
      [
        [332, 160],
        [332, 240],
        [332, 320],
        [948, 160],
        [948, 240],
        [948, 320],
      ].forEach(([bx, by]) => {
        const bg = ctx.createRadialGradient(bx, by, 6, bx, by, 44);
        bg.addColorStop(0, 'rgba(255, 242, 162, 0.52)');
        bg.addColorStop(1, 'rgba(255, 242, 162, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF9D6';
        ctx.beginPath();
        ctx.arc(bx, by, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      });
      // Floating shelf w/ Vaseline jar & pastel skincare bottles + eucalyptus
      rr(ctx, 962, 176, 224, 18, 8, '#F7BBD0', true, 2.4);
      rr(ctx, 984, 126, 46, 50, 10, '#FFF7CE', true, 2.2);
      rr(ctx, 980, 114, 54, 14, 5, '#2F65B8', true, 2);
      rr(ctx, 1052, 110, 42, 66, 10, '#C8E6F5', true, 2.2);
      rr(ctx, 1112, 132, 46, 44, 14, '#FAD0DF', true, 2.2);
      drawHangingPlant(ctx, 1152, 74, 78);
      // Marble vanity counter + sink + rolled towels
      rr(ctx, 146, 404, 988, 156, 18, '#F7D5E0', true, 3.4);
      rr(ctx, 128, 386, 1024, 28, 12, '#FFFFFF', true, 3.2);
      ctx.fillStyle = '#E1F0F5';
      ctx.beginPath();
      ctx.ellipse(640, 401, 126, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      rr(ctx, 210, 356, 72, 30, 14, '#C4E8CE', true, 2.2);
      rr(ctx, 210, 332, 64, 26, 12, '#F7C2D5', true, 2.2);
      break;
    }

    // ── 7. SCHOOL CAFETERIA (Perspective w/ Windows, Pendants & Students!) ───
    case 'lunch-table': {
      const wg = ctx.createLinearGradient(0, 0, 0, 520);
      wg.addColorStop(0, '#FFF5E6');
      wg.addColorStop(1, '#F8E3CC');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, 1280, 520);
      ctx.fillStyle = '#F2C58C';
      ctx.fillRect(0, 344, 1280, 176);
      drawPerspectiveCheckerFloor(ctx, 520, '#F7F2E8', '#9CC2DE', 640, 8, 6);
      drawCityWindow(ctx, 64, 62, 260, 232, 'day');
      drawCityWindow(ctx, 956, 62, 260, 232, 'day');
      drawSunbeam(ctx, 64, 66, 324, 66, 560, 720, 120, 720, '255, 246, 208', 0.25);
      drawSunbeam(ctx, 956, 66, 1216, 66, 1140, 720, 720, 720, '255, 246, 208', 0.25);
      // Warm hanging pendant lamps
      [390, 640, 890].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, 62);
        ctx.stroke();
        rr(ctx, lx - 36, 58, 72, 22, 11, '#F79EC0', true, 2.6);
      });
      // Menu board
      rr(ctx, 412, 114, 456, 166, 18, '#FFFFFF', true, 3.4);
      rr(ctx, 434, 136, 412, 122, 12, '#FFF3CC', false);
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.font = '800 28px "Bricolage Grotesque", sans-serif';
      ctx.fillText('LUNCH CAFETERIA', 640, 188);
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Strawberry Milk • Bento • Fruit Cups', 640, 226);
      // Diverse classmates with REAL FACES hanging out in cafeteria!
      drawBgStudents(ctx, [
        { x: 185, y: 632, s: 0.82, shirt: '#F2A2B8', hair: '#2D1F22', skin: '#D49E7E', style: 'bob', expr: 'chat', holding: 'cup' },
        { x: 325, y: 626, s: 0.78, shirt: '#7BB8DE', hair: '#1E1A22', skin: '#9C684C', style: 'boy-fade', expr: 'smile' },
        { x: 952, y: 628, s: 0.8, shirt: '#92C99A', hair: '#6A4E85', skin: '#C88D6A', style: 'hijab', expr: 'smile', holding: 'book' },
        { x: 1098, y: 634, s: 0.82, shirt: '#F7C96B', hair: '#3B2823', skin: '#F0C8AE', style: 'ponytail', expr: 'chat', glasses: true },
      ]);
      // Cafeteria table foreground edge w/ trays
      rr(ctx, 180, 488, 920, 42, 16, '#F4C4A0', true, 3.2);
      rr(ctx, 286, 466, 110, 22, 8, '#7DC383', true, 2.2);
      rr(ctx, 884, 466, 110, 22, 8, '#F7A8C4', true, 2.2);
      break;
    }

    // ── 8. CLASSROOM HARSH (Moody Perspective + Tired Classmates w/ Faces!) ──
    case 'classroom-harsh': {
      ctx.fillStyle = '#DED6B8';
      ctx.fillRect(0, 0, 1280, 560);
      drawPerspectiveFloor(ctx, 560, '#C5BCAB', '#AEA593', 640, 9, 5);
      // Harsh yellow fluorescent ceiling strips & downward wash
      [210, 750].forEach((fx) => {
        rr(ctx, fx, 22, 320, 28, 6, '#FFFCE0', true, 2.8);
        drawSunbeam(ctx, fx, 50, fx + 320, 50, fx + 440, 560, fx - 120, 560, '255, 250, 172', 0.34);
      });
      rr(ctx, 180, 112, 700, 268, 14, '#4B675B', true, 5.5);
      ctx.fillStyle = 'rgba(255,255,255,0.74)';
      ctx.font = '700 24px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('PERIOD 1 — ALGEBRA', 234, 174);
      ctx.fillText('2x + 7 = 19   →   x = 6', 234, 224);
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Pop Quiz Friday • No Sleeping!', 234, 276);
      // Wall clock
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(1038, 162, 50, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1038, 162);
      ctx.lineTo(1038, 126);
      ctx.moveTo(1038, 162);
      ctx.lineTo(1066, 176);
      ctx.stroke();
      // Tired real-faced classmates slumped in rows!
      drawBgStudents(ctx, [
        { x: 205, y: 634, s: 0.82, shirt: '#8598A8', hair: '#2A1F1D', skin: '#EBC2A4', style: 'boy-fade', expr: 'tired' },
        { x: 1068, y: 634, s: 0.82, shirt: '#9A8DA6', hair: '#3B2823', skin: '#C48A6A', style: 'braids', expr: 'tired', glasses: true },
      ]);
      [100, 520, 920].forEach((dx) => rr(ctx, dx, 480, 240, 24, 6, '#C8A57E', true, 2.6));
      break;
    }

    // ── 9. CLASSROOM GLOW (Golden-Hour Perspective Homeroom!) ────────────────
    case 'classroom-glow': {
      const g = ctx.createLinearGradient(0, 0, 0, 560);
      g.addColorStop(0, '#FFF6EA');
      g.addColorStop(1, '#F9E0DA');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1280, 560);
      drawPerspectiveFloor(ctx, 560, '#EAC4A8', '#DCAC8E', 640, 9, 5);
      drawCityWindow(ctx, 880, 82, 324, 286, 'morning');
      drawSunbeam(ctx, 880, 86, 1204, 86, 920, 720, 220, 720, '255, 240, 184', 0.3);
      drawHangingPlant(ctx, 840, 74, 72);
      rr(ctx, 114, 110, 680, 274, 18, '#5E8875', true, 5.5);
      ctx.fillStyle = '#FFF9E8';
      ctx.font = '800 32px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('HOMEROOM ✨', 170, 180);
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Day 30 • Natural Glow!', 170, 232);
      drawWallStars(ctx, [
        [720, 162, '#FFE88A', 18],
        [758, 212, '#FFB5D0', 14],
      ]);
      // Happy diverse classmates with real faces!
      drawBgStudents(ctx, [
        { x: 180, y: 638, s: 0.84, shirt: '#F7B5C8', hair: '#2D2024', skin: '#9E6B50', style: 'curly', expr: 'smile' },
        { x: 1098, y: 640, s: 0.84, shirt: '#85C7B2', hair: '#4A2F26', skin: '#EBC2A4', style: 'ponytail', expr: 'smile', glasses: true },
      ]);
      [120, 530, 920].forEach((dx) => rr(ctx, dx, 480, 230, 24, 8, '#E4BA94', true, 2.6));
      break;
    }

    // ── 10. CLASSROOM ANGLE (Reverse Angle Looking at Sunlit Windows!) ───────
    case 'classroom-angle': {
      const g = ctx.createLinearGradient(0, 0, 0, 560);
      g.addColorStop(0, '#FFF5E8');
      g.addColorStop(1, '#F6DFD8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1280, 560);
      drawPerspectiveFloor(ctx, 560, '#E8C4A8', '#DAB093', 640, 9, 5);
      drawCityWindow(ctx, 68, 72, 260, 280, 'morning');
      drawCityWindow(ctx, 376, 72, 260, 280, 'morning');
      drawSunbeam(ctx, 68, 76, 636, 76, 1260, 720, 360, 720, '255, 240, 186', 0.34);
      rr(ctx, 740, 118, 490, 250, 14, '#598270', true, 5);
      ctx.fillStyle = 'rgba(255, 250, 232, 0.78)';
      ctx.font = '700 22px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('MATH • CHAPTER 4', 784, 178);
      ctx.fillText('QUIZ FRIDAY', 784, 224);
      drawBgStudents(ctx, [
        { x: 185, y: 636, s: 0.82, shirt: '#8CB8D9', hair: '#3B2823', skin: '#EBC2A4', style: 'bob', expr: 'smile', glasses: true },
        { x: 470, y: 626, s: 0.78, shirt: '#EFA4BC', hair: '#241B1E', skin: '#C48A6A', style: 'hijab', expr: 'chat' },
        { x: 1090, y: 640, s: 0.84, shirt: '#9DC9A4', hair: '#4A3126', skin: '#F0CAAE', style: 'boy-fade', expr: 'smile' },
      ]);
      [80, 440, 820].forEach((dx) => rr(ctx, dx, 486, 260, 24, 6, '#DEBA96', true, 2.6));
      break;
    }

    // ── 11. HALLWAY LOCKERS (Perspective Backup) ─────────────────────────────
    case 'hallway-lockers':
    case 'hallway-perspective': {
      const vpX = 640;
      const vpY = 292;
      ctx.fillStyle = '#F3EFE6';
      ctx.fillRect(0, 0, 1280, 720);
      // Ceiling trapezoid + receding light panels
      ctx.fillStyle = '#FAF8F4';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1280, 0);
      ctx.lineTo(790, 212);
      ctx.lineTo(490, 212);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const t = i / 4;
        const t2 = (i + 0.55) / 4;
        const ly1 = 18 + t * 182;
        const ly2 = 18 + t2 * 182;
        const w1 = 210 * (1 - t * 0.68);
        const w2 = 210 * (1 - t2 * 0.68);
        ctx.fillStyle = '#FFFDF0';
        ctx.strokeStyle = '#DDD6C8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vpX - w1, ly1);
        ctx.lineTo(vpX + w1, ly1);
        ctx.lineTo(vpX + w2, ly2);
        ctx.lineTo(vpX - w2, ly2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Perspective floor grid
      const fBase = ctx.createLinearGradient(0, 388, 0, 720);
      fBase.addColorStop(0, '#E9E2D4');
      fBase.addColorStop(1, '#DDD5C4');
      ctx.fillStyle = fBase;
      ctx.beginPath();
      ctx.moveTo(0, 720);
      ctx.lineTo(1280, 720);
      ctx.lineTo(790, 388);
      ctx.lineTo(490, 388);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 118, 98, 0.22)';
      ctx.lineWidth = 1.8;
      for (let c = -6; c <= 6; c++) {
        ctx.beginPath();
        ctx.moveTo(vpX + c * 25, 388);
        ctx.lineTo(vpX + c * 145, 720);
        ctx.stroke();
      }
      for (let r = 0; r < 6; r++) {
        const ry = 388 + Math.pow(r / 5, 1.55) * 332;
        const span = 150 + ((ry - 388) / 332) * 490;
        ctx.beginPath();
        ctx.moveTo(vpX - span, ry);
        ctx.lineTo(vpX + span, ry);
        ctx.stroke();
      }
      // Far corridor wall + double glass exit doors + green EXIT sign
      ctx.fillStyle = '#EFE9DC';
      ctx.fillRect(490, 212, 300, 176);
      rr(ctx, 578, 250, 124, 138, 6, '#B8D4DE', true, 2.4);
      ctx.beginPath();
      ctx.moveTo(640, 250);
      ctx.lineTo(640, 388);
      ctx.stroke();
      rr(ctx, 608, 224, 64, 18, 4, '#4B9E6D', false);
      ctx.fillStyle = '#FFF';
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('EXIT', 640, 237);

      const drawLockerSide = (side: -1 | 1) => {
        const wallGrad = ctx.createLinearGradient(side < 0 ? 0 : 1280, 0, side < 0 ? 490 : 790, 0);
        wallGrad.addColorStop(0, '#2B6EC7');
        wallGrad.addColorStop(0.55, '#4A8FE3');
        wallGrad.addColorStop(1, '#7DB0EC');
        ctx.fillStyle = wallGrad;
        ctx.beginPath();
        if (side < 0) {
          ctx.moveTo(0, 720);
          ctx.lineTo(490, 388);
          ctx.lineTo(490, 212);
          ctx.lineTo(0, 0);
        } else {
          ctx.moveTo(1280, 720);
          ctx.lineTo(790, 388);
          ctx.lineTo(790, 212);
          ctx.lineTo(1280, 0);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#F6F1E7';
        ctx.beginPath();
        if (side < 0) {
          ctx.moveTo(0, 0);
          ctx.lineTo(490, 212);
          ctx.lineTo(490, 240);
          ctx.lineTo(0, 88);
        } else {
          ctx.moveTo(1280, 0);
          ctx.lineTo(790, 212);
          ctx.lineTo(790, 240);
          ctx.lineTo(1280, 88);
        }
        ctx.closePath();
        ctx.fill();
        for (let i = 0; i < 9; i++) {
          const t = Math.pow(i / 8, 1.38);
          const x = side < 0 ? t * 490 : 1280 - t * 490;
          const yTop = 88 + t * (240 - 88);
          const yBot = 720 - t * (720 - 388);
          ctx.strokeStyle = 'rgba(20, 48, 92, 0.34)';
          ctx.lineWidth = Math.max(1.2, (1 - t) * 3.4);
          ctx.beginPath();
          ctx.moveTo(x, yTop);
          ctx.lineTo(x, yBot);
          ctx.stroke();
          if (i < 7) {
            const nt = Math.pow((i + 0.5) / 8, 1.38);
            const mx = side < 0 ? nt * 490 : 1280 - nt * 490;
            const myTop = 88 + nt * (240 - 88);
            const myBot = 720 - nt * (720 - 388);
            const h = myBot - myTop;
            ctx.fillStyle = 'rgba(20, 48, 92, 0.25)';
            ctx.fillRect(mx - 6 * (1 - nt * 0.5), myTop + h * 0.14, 12 * (1 - nt * 0.5), h * 0.06);
            ctx.fillStyle = '#F5E4A8';
            ctx.fillRect(mx + side * 6 * (1 - nt * 0.5), myTop + h * 0.44, 4 * (1 - nt * 0.5), 14 * (1 - nt * 0.5));
          }
        }
      };
      drawLockerSide(-1);
      drawLockerSide(1);

      const posters: [number, number, number, number, string, string][] = [
        [86, 18, 56, 72, '#F7A844', 'CLUB'],
        [240, 96, 48, 62, '#6A9CE8', 'VOTE'],
        [1126, 20, 62, 78, '#E885AA', 'GO!'],
        [980, 98, 48, 62, '#92C99A', 'ART'],
      ];
      posters.forEach(([px, py, pw, ph, col, label]) => {
        ctx.save();
        ctx.fillStyle = '#FFFDF9';
        ctx.strokeStyle = 'rgba(60, 45, 55, 0.25)';
        ctx.lineWidth = 2;
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeRect(px, py, pw, ph);
        ctx.fillStyle = col;
        ctx.fillRect(px + 6, py + 8, pw - 12, ph * 0.55);
        ctx.fillStyle = INK;
        ctx.font = '800 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, px + pw / 2, py + ph - 10);
        ctx.restore();
      });

      // RICH DIVERSE STUDENTS WITH REAL EXPRESSIVE FACES populating the entire hallway!
      drawBgStudents(ctx, [
        { x: 540, y: 492, s: 0.48, shirt: '#E88CA8', hair: '#402B26', skin: '#E5B494', style: 'bob', expr: 'smile' },
        { x: 742, y: 496, s: 0.5, shirt: '#8AB8E6', hair: '#2A2226', skin: '#C88B68', style: 'boy-fade', expr: 'smile' },
        { x: 432, y: 558, s: 0.66, shirt: '#F5C469', hair: '#5A3828', skin: '#F0C8AE', bag: '#6E9A74', style: 'ponytail', expr: 'chat', facing: 'back' },
        { x: 862, y: 562, s: 0.68, shirt: '#9ACBA2', hair: '#2D1E1E', skin: '#D9A07E', bag: '#E594A8', style: 'braids', expr: 'smile', holding: 'book' },
        { x: 194, y: 662, s: 0.92, shirt: '#C99CE0', hair: '#3B2823', skin: '#E8B899', bag: '#5B84B8', style: 'curly', expr: 'smile', holding: 'cup' },
        { x: 1090, y: 666, s: 0.94, shirt: '#E89B74', hair: '#5E4B8B', skin: '#A66F52', bag: '#F2C14E', style: 'hijab', expr: 'smile', holding: 'phone', glasses: true },
      ]);
      const haze = ctx.createRadialGradient(vpX, vpY + 60, 20, vpX, vpY + 60, 340);
      haze.addColorStop(0, 'rgba(255, 248, 224, 0.3)');
      haze.addColorStop(1, 'rgba(255, 248, 224, 0)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, 1280, 720);
      break;
    }

    // ── 12. HALLWAY ANGLE LEFT (Open Locker Right + Real-Faced Students Left!)
    case 'hallway-angle-left': {
      ctx.fillStyle = '#F5F1E8';
      ctx.fillRect(0, 0, 1280, 720);
      rr(ctx, 48, 130, 260, 150, 10, '#D4B093', true, 2.5);
      rr(ctx, 64, 150, 68, 76, 4, '#FFE7A0', false);
      rr(ctx, 148, 154, 72, 62, 4, '#B9E2FA', false);
      rr(ctx, 232, 162, 62, 84, 4, '#F9C4D6', false);
      drawPerspectiveFloor(ctx, 560, '#EDE7DA', '#DDD5C4', 320, 8, 5);
      drawBgStudents(ctx, [
        { x: 108, y: 656, s: 0.9, shirt: '#8C7EC4', hair: '#5E4B8B', skin: '#9E6B50', style: 'hijab', holding: 'book', expr: 'smile' },
        { x: 252, y: 662, s: 0.94, shirt: '#F5B5C6', hair: '#4A2F26', skin: '#EBC2A4', style: 'ponytail', holding: 'phone', expr: 'chat' },
        { x: 382, y: 650, s: 0.86, shirt: '#8AC4A0', hair: '#231A1D', skin: '#D49E7E', style: 'boy-fade', expr: 'smile', glasses: true },
      ]);
      ctx.fillStyle = '#3B7DD4';
      ctx.fillRect(460, 0, 820, 720);
      for (let i = 0; i < 4; i++) {
        const lx = 472 + i * 206;
        ctx.fillStyle = i === 2 ? '#1F4B88' : '#4C8FE6';
        ctx.fillRect(lx, 0, 192, 720);
        ctx.strokeStyle = 'rgba(20, 48, 92, 0.36)';
        ctx.lineWidth = 4;
        ctx.strokeRect(lx, 0, 192, 720);
        if (i === 2) {
          const bookCols = ['#E8635B', '#F5AE4E', '#62B87C', '#5C8CE6', '#A874D4'];
          bookCols.forEach((bc, bi) => rr(ctx, lx + 16 + bi * 32, 130, 26, 130, 4, bc, true, 2));
          rr(ctx, lx + 10, 260, 172, 12, 4, '#2A5FA8', true, 2);
          for (let li = 0; li < 6; li++) {
            ctx.fillStyle = '#FFF0A0';
            ctx.beginPath();
            ctx.arc(lx + 24 + li * 28, 286 + (li % 2) * 8, 5, 0, Math.PI * 2);
            ctx.fill();
          }
          rr(ctx, lx + 42, 318, 108, 180, 18, '#6B99CF', true, 2.6);
          ctx.fillStyle = '#FFF';
          ctx.fillRect(lx + 92, 318, 8, 180);
          rr(ctx, lx - 38, 0, 40, 720, 4, '#3674C7', true, 3);
        } else {
          ctx.fillStyle = 'rgba(18, 42, 82, 0.25)';
          for (let v = 0; v < 4; v++) ctx.fillRect(lx + 36, 92 + v * 16, 120, 8);
          rr(ctx, lx + 150, 316, 18, 52, 6, '#F7E096', true, 2.2);
          if (i === 1) {
            rr(ctx, lx + 34, 210, 76, 86, 6, '#FFE8B6', true, 2);
            ctx.fillStyle = '#E885AA';
            ctx.beginPath();
            ctx.arc(lx + 72, 248, 18, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }

    // ── 13. HALLWAY ANGLE RIGHT (Lockers Left + Real-Faced Students Right!) ──
    case 'hallway-angle-right': {
      ctx.fillStyle = '#F5F1E8';
      ctx.fillRect(0, 0, 1280, 720);
      drawPerspectiveFloor(ctx, 560, '#EDE7DA', '#DDD5C4', 960, 8, 5);
      ctx.fillStyle = '#2F6FC2';
      ctx.fillRect(0, 0, 690, 720);
      for (let i = 0; i < 4; i++) {
        const lx = i * 172;
        ctx.fillStyle = i % 2 === 0 ? '#4A8FE3' : '#3C7FD4';
        ctx.fillRect(lx, 0, 162, 720);
        ctx.strokeStyle = 'rgba(18, 44, 88, 0.34)';
        ctx.lineWidth = 4;
        ctx.strokeRect(lx, 0, 162, 720);
        ctx.fillStyle = 'rgba(18, 42, 82, 0.25)';
        for (let v = 0; v < 4; v++) ctx.fillRect(lx + 32, 92 + v * 16, 98, 7);
        rr(ctx, lx + 124, 316, 16, 48, 6, '#F7E096', true, 2);
      }
      rr(ctx, 64, 248, 86, 102, 6, '#FFF8DF', true, 2.5);
      ctx.fillStyle = '#F2B872';
      ctx.beginPath();
      ctx.arc(107, 298, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HI!', 107, 336);
      rr(ctx, 790, 96, 360, 82, 12, '#2B56C6', true, 3);
      ctx.fillStyle = '#FFE48C';
      ctx.font = '800 22px "Bricolage Grotesque", sans-serif';
      ctx.fillText('WELCOME FRESHMEN', 970, 146);
      drawBgStudents(ctx, [
        { x: 860, y: 658, s: 0.92, shirt: '#7BB8DE', hair: '#2A1D1B', skin: '#B87C5C', bag: '#D97B98', style: 'boy-fade', facing: 'back' },
        { x: 1018, y: 664, s: 0.94, shirt: '#F2C14E', hair: '#1E1B24', skin: '#EBC2A6', bag: '#5C8258', style: 'bob', holding: 'book', expr: 'smile' },
        { x: 1164, y: 652, s: 0.88, shirt: '#C98BB8', hair: '#3B2822', skin: '#8F5E46', style: 'curly', expr: 'chat' },
      ]);
      break;
    }

    // ── 14. DREAM CONFETTI & STARBURSTS ──────────────────────────────────────
    case 'dream-confetti': {
      const dg = ctx.createRadialGradient(640, 320, 40, 640, 360, 820);
      dg.addColorStop(0, '#FFF8FA');
      dg.addColorStop(0.5, '#FFD6E6');
      dg.addColorStop(1, '#F5B5D2');
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, 1280, 720);
      ctx.save();
      ctx.translate(640, 340);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      for (let i = 0; i < 14; i++) {
        const a1 = (i / 14) * Math.PI * 2;
        const a2 = ((i + 0.42) / 14) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a1) * 900, Math.sin(a1) * 900);
        ctx.lineTo(Math.cos(a2) * 900, Math.sin(a2) * 900);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(218, 128, 168, 0.14)';
      for (let i = 0; i < 8; i++) ctx.fillRect(i * 164, 90, 146, 560);
      const cCols = ['#FF6FA5', '#FFD85C', '#7FD8BE', '#92B8FF', '#FFFFFF'];
      for (let i = 0; i < 42; i++) {
        const cx = (i * 197 + 40) % 1280;
        const cy = (i * 131 + 20) % 720;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(((i * 37) % 180) * (Math.PI / 180));
        ctx.fillStyle = cCols[i % cCols.length];
        if (i % 5 === 0) {
          ctx.beginPath();
          ctx.arc(-6, 0, 7, 0, Math.PI * 2);
          ctx.arc(6, 0, 7, 0, Math.PI * 2);
          ctx.moveTo(-13, 2);
          ctx.lineTo(0, 18);
          ctx.lineTo(13, 2);
          ctx.fill();
        } else {
          ctx.fillRect(-11, -4, 22, 8);
        }
        ctx.restore();
      }
      break;
    }

    case 'starburst-pink':
      drawStarburst(ctx, '#FFD3E4', '#FFB3D0');
      break;
    case 'starburst-blue':
      drawStarburst(ctx, '#CFE6FF', '#A7D0FC');
      break;
    case 'starburst-gold':
      drawStarburst(ctx, '#FFF2B8', '#FFE07D');
      break;
    case 'starburst-mint':
      drawStarburst(ctx, '#CFF5E7', '#A4E8D0');
      break;

    case 'scrapbook-card':
    default: {
      const g = ctx.createLinearGradient(0, 0, 1280, 720);
      g.addColorStop(0, '#FFF1F6');
      g.addColorStop(0.5, '#FFF8EC');
      g.addColorStop(1, '#ECF7F1');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1280, 720);
      ctx.strokeStyle = 'rgba(185, 103, 140, 0.08)';
      ctx.lineWidth = 2;
      for (let x = 0; x < 1280; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 720);
        ctx.stroke();
      }
      for (let y = 0; y < 720; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1280, y);
        ctx.stroke();
      }
      drawWallStars(ctx, [
        [110, 110, '#FFE48C', 22],
        [1170, 124, '#F9B3CE', 24],
        [1140, 580, '#A8E5CF', 20],
        [135, 595, '#C4DCFA', 19],
      ]);
      break;
    }
  }
  ctx.restore();
}

// Offscreen background cache -> renders in <0.1ms per frame (ZERO LAG!)
const bgCache = new Map<BackgroundId, HTMLCanvasElement>();
const bgBlurCache = new Map<BackgroundId, HTMLCanvasElement>();

function getSharpBackground(bg: BackgroundId): HTMLCanvasElement {
  let cached = bgCache.get(bg);
  if (!cached) {
    cached = document.createElement('canvas');
    cached.width = 1280;
    cached.height = 720;
    const g = cached.getContext('2d');
    if (g) drawBackgroundRaw(g, bg);
    bgCache.set(bg, cached);
  }
  return cached;
}

export function drawBackground(ctx: CanvasRenderingContext2D, bg: BackgroundId, _t: number, blur = false) {
  if (!blur) {
    ctx.drawImage(getSharpBackground(bg), 0, 0);
    return;
  }
  let blurred = bgBlurCache.get(bg);
  if (!blurred) {
    const src = getSharpBackground(bg);
    blurred = document.createElement('canvas');
    blurred.width = 640;
    blurred.height = 360;
    const g = blurred.getContext('2d');
    if (g) {
      try {
        g.filter = 'blur(4.5px)';
      } catch {
        // graceful fallback
      }
      g.drawImage(src, -12, -12, 664, 384);
      g.filter = 'none';
      g.fillStyle = 'rgba(255, 248, 250, 0.08)';
      g.fillRect(0, 0, 640, 360);
    }
    bgBlurCache.set(bg, blurred);
  }
  ctx.drawImage(blurred, 0, 0, 1280, 720);
}

// Floating cinema dust motes / sunlit sparkles
export function drawAmbientSparkles(ctx: CanvasRenderingContext2D, t: number, bright = false) {
  ctx.save();
  const count = bright ? 22 : 14;
  for (let i = 0; i < count; i++) {
    const seed = i * 137.508;
    const x = (seed * 9.7 + t * (bright ? 20 : 9)) % 1280;
    const y = ((seed * 5.3 + Math.sin(t * 0.8 + i) * 24) % 560) + 30;
    const alpha = (bright ? 0.62 : 0.3) * (0.45 + 0.55 * Math.sin(t * 2.5 + i * 1.9));
    const r = bright ? 3.5 + (i % 3) * 2.2 : 2.1 + (i % 2) * 1.5;

    ctx.fillStyle = bright ? `rgba(255, 236, 148, ${alpha})` : `rgba(255, 252, 242, ${alpha})`;
    if (bright && i % 2 === 0) {
      ctx.beginPath();
      ctx.moveTo(x, y - r * 2.1);
      ctx.quadraticCurveTo(x, y, x + r * 2.1, y);
      ctx.quadraticCurveTo(x, y, x, y + r * 2.1);
      ctx.quadraticCurveTo(x, y, x - r * 2.1, y);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Smooth cinema lens radial vignette
export function drawVignette(
  ctx: CanvasRenderingContext2D,
  mode: 'soft' | 'warm' | 'cool' | 'dramatic' | 'glow' = 'soft'
) {
  ctx.save();
  const rg = ctx.createRadialGradient(640, 340, 260, 640, 360, 820);
  rg.addColorStop(0, 'rgba(0, 0, 0, 0)');
  if (mode === 'dramatic') {
    rg.addColorStop(0.7, 'rgba(180, 24, 82, 0.08)');
    rg.addColorStop(1, 'rgba(110, 12, 52, 0.36)');
  } else if (mode === 'cool') {
    rg.addColorStop(0.7, 'rgba(56, 72, 92, 0.08)');
    rg.addColorStop(1, 'rgba(32, 46, 66, 0.32)');
  } else if (mode === 'glow') {
    rg.addColorStop(0.7, 'rgba(255, 224, 150, 0.04)');
    rg.addColorStop(1, 'rgba(210, 130, 110, 0.18)');
  } else if (mode === 'warm') {
    rg.addColorStop(0.72, 'rgba(84, 42, 34, 0.04)');
    rg.addColorStop(1, 'rgba(64, 28, 28, 0.22)');
  } else {
    rg.addColorStop(0.75, 'rgba(40, 20, 32, 0.03)');
    rg.addColorStop(1, 'rgba(40, 20, 32, 0.16)');
  }
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
}

// ── Foreground Depth Layer (drawn AFTER characters for true 3-layer movie staging!) ──
export function drawForeground(
  ctx: CanvasRenderingContext2D,
  fg: ForegroundId | undefined,
  t: number
) {
  if (!fg || fg === 'none') return;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (fg === 'classroom-desk') {
    // Angled foreground student desks flanking + hero center desk with spiral notebook & pencil!
    const drawSchoolDesk = (x: number, y: number, w: number, h: number, main = false) => {
      // Soft contact shadow falling forward
      ctx.fillStyle = 'rgba(38, 28, 24, 0.22)';
      ctx.beginPath();
      ctx.roundRect(x - 10, y + 8, w + 20, h + 16, 14);
      ctx.fill();
      // Desk front metal apron
      rr(ctx, x + 20, y + 26, w - 40, h + 90, 6, '#6B747E', true, 3);
      // Warm beveled wood desk surface
      const wg = ctx.createLinearGradient(0, y, 0, y + 40);
      wg.addColorStop(0, main ? '#E2BC8E' : '#CEAA80');
      wg.addColorStop(1, main ? '#C49A6E' : '#B58D64');
      ctx.beginPath();
      ctx.moveTo(x + 28, y);
      ctx.lineTo(x + w - 28, y);
      ctx.lineTo(x + w, y + 36);
      ctx.lineTo(x, y + 36);
      ctx.closePath();
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      // Front edge bevel highlight
      rr(ctx, x, y + 32, w, 18, 6, '#B88D60', true, 2.8);
    };

    // Flanking classmate desks
    drawSchoolDesk(-90, 512, 340, 210, false);
    drawSchoolDesk(1030, 512, 340, 210, false);
    // Hero foreground desk right in front of seated Momo!
    drawSchoolDesk(356, 488, 568, 232, true);

    // Open spiral notebook on Momo's desk
    ctx.save();
    ctx.translate(546, 482);
    ctx.rotate(-0.04);
    rr(ctx, -68, -12, 136, 38, 6, '#FFFDF7', true, 2.5);
    ctx.strokeStyle = '#9DB8CF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 24);
    ctx.moveTo(-54, 0);
    ctx.lineTo(-14, 0);
    ctx.moveTo(-54, 10);
    ctx.lineTo(-14, 10);
    ctx.moveTo(14, 0);
    ctx.lineTo(54, 0);
    ctx.moveTo(14, 10);
    ctx.lineTo(44, 10);
    ctx.stroke();
    // spiral wire rings
    ctx.fillStyle = '#4B5563';
    for (let i = -3; i <= 3; i++) {
      ctx.fillRect(-3, i * 4 + 4, 6, 2.2);
    }
    ctx.restore();

    // Yellow pencil resting neatly beside notebook
    ctx.save();
    ctx.translate(716, 496);
    ctx.rotate(0.14);
    rr(ctx, -42, -5, 76, 10, 3, '#FFD447', true, 2.2);
    rr(ctx, -50, -5, 10, 10, 3, '#F58FB5', true, 2.2);
    ctx.fillStyle = '#F2D2B0';
    ctx.beginPath();
    ctx.moveTo(34, -5);
    ctx.lineTo(48, 0);
    ctx.lineTo(34, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Pastel pencil pouch
    rr(ctx, 768, 474, 96, 26, 11, '#F7BBD0', true, 2.5);
    ctx.fillStyle = '#D985A7';
    ctx.fillRect(776, 480, 80, 5);
  } else if (fg === 'cafeteria-table') {
    // Full-width warm oak lunch table spanning across bottom-middle foreground in front of seated Momo & Tori!
    const ty = 486;
    // Soft ambient shadow cast onto seated laps
    ctx.fillStyle = 'rgba(42, 24, 28, 0.22)';
    ctx.fillRect(100, ty + 8, 1080, 26);
    // Table skirt
    rr(ctx, 130, ty + 48, 1020, 210, 10, '#C79670', true, 3.2);
    // Table tabletop surface (perspective trapezoid!)
    const tg = ctx.createLinearGradient(0, ty, 0, ty + 52);
    tg.addColorStop(0, '#F5CFA8');
    tg.addColorStop(1, '#E2B389');
    ctx.beginPath();
    ctx.moveTo(156, ty);
    ctx.lineTo(1124, ty);
    ctx.lineTo(1196, ty + 52);
    ctx.lineTo(84, ty + 52);
    ctx.closePath();
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    // Front rounded bevel lip
    rr(ctx, 84, ty + 46, 1112, 24, 10, '#CE9B70', true, 3);

    // Momo's green school lunch tray (left)
    rr(ctx, 326, ty + 8, 198, 28, 10, '#82C78E', true, 2.5);
    // Tori's blush pink tray (right)
    rr(ctx, 756, ty + 8, 198, 28, 10, '#F7A8C4', true, 2.5);

    // Brown paper lunch bag next to Momo
    rr(ctx, 536, ty - 42, 66, 62, 7, '#E4B584', true, 2.6);
    ctx.strokeStyle = '#BA8958';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(542, ty - 28);
    ctx.lineTo(596, ty - 28);
    ctx.stroke();
    // Cute heart sticker on bag
    ctx.fillStyle = '#E86A92';
    ctx.beginPath();
    ctx.arc(564, ty - 10, 5.5, 0, Math.PI * 2);
    ctx.arc(574, ty - 10, 5.5, 0, Math.PI * 2);
    ctx.moveTo(559, ty - 8);
    ctx.lineTo(569, ty + 4);
    ctx.lineTo(579, ty - 8);
    ctx.fill();

    // Strawberry milk carton between them
    rr(ctx, 628, ty - 38, 42, 58, 5, '#FFF5F8', true, 2.5);
    ctx.fillStyle = '#F58AB0';
    ctx.fillRect(630, ty - 14, 38, 24);
    ctx.beginPath();
    ctx.moveTo(628, ty - 38);
    ctx.lineTo(649, ty - 52);
    ctx.lineTo(670, ty - 38);
    ctx.closePath();
    ctx.fillStyle = '#F7BDD2';
    ctx.fill();
    ctx.stroke();

    // Shiny red apple on Tori's side
    ctx.fillStyle = '#E8536B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(712, ty + 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.beginPath();
    ctx.ellipse(706, ty - 4, 4, 7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6EA863';
    ctx.beginPath();
    ctx.ellipse(720, ty - 16, 8, 4.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Juice box on right tray
    rr(ctx, 882, ty - 28, 36, 46, 5, '#FFD966', true, 2.4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(906, ty - 28);
    ctx.lineTo(916, ty - 44);
    ctx.stroke();
  } else if (fg === 'front-door-trim') {
    // Subtle dark blurred foreground doorframe + swaying indoor plant leaf silhouette for movie depth!
    const sway = Math.sin(t * 1.4) * 5;
    ctx.fillStyle = 'rgba(58, 32, 34, 0.32)';
    ctx.fillRect(0, 0, 34, 720);
    ctx.fillRect(1246, 0, 34, 720);
    // Soft foreground greenery leaves peeking bottom-right corner
    ctx.save();
    ctx.translate(1248, 636 + sway * 0.4);
    ctx.globalAlpha = 0.72;
    [
      [-34, -44, -0.6, 52, 22],
      [-58, -14, -0.25, 48, 20],
      [-28, 22, 0.2, 42, 18],
    ].forEach(([lx, ly, rot, rx, ry], i) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot + Math.sin(t * 1.3 + i) * 0.04);
      ctx.fillStyle = i % 2 === 0 ? '#4B774D' : '#3C623E';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  ctx.restore();
}
