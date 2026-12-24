import * as THREE from 'three';

// Rich warm-plum cartoon ink matching Momo/Tori/Mom palette (never harsh pure black)
export const INK_HEX = '#341c28';

// Crisp 2-tone flat painted cel gradient (hard light/shade border per look.md, lush warm shadow)
export const toonGradient = (() => {
  const data = new Uint8Array([
    176, 176, 176, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
})();

export const inkMat = new THREE.MeshBasicMaterial({
  color: INK_HEX,
  side: THREE.BackSide,
});

export function toonMat(
  color: string | number,
  opts: Partial<THREE.MeshToonMaterialParameters> = {}
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient,
    ...opts,
  });
}

export function brightMat(
  color: string | number,
  map: THREE.Texture | null = null,
  opts: Partial<THREE.MeshBasicMaterialParameters> = {}
): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial(
    map ? { map, color, ...opts } : { color, ...opts }
  );
}

export function addOutline<T extends THREE.Mesh>(mesh: T, scale = 1.035): T {
  const outline = new THREE.Mesh(mesh.geometry, inkMat);
  outline.scale.setScalar(scale);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return mesh;
}

export function mk(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  outline = 1.03,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  if (outline > 1) addOutline(m, outline);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

export function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeatX > 1 || repeatY > 1) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  }
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createSkyDome(
  top = '#5d8ed4',
  mid = '#b2d5f7',
  bot = '#fde2cb',
  sunDir = new THREE.Vector3(-0.35, 0.3, -0.88).normalize()
): THREE.Mesh {
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(top) },
      mid: { value: new THREE.Color(mid) },
      bot: { value: new THREE.Color(bot) },
      sunDir: { value: sunDir },
    },
    vertexShader: `
      varying vec3 vP;
      void main() {
        vP = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vP;
      uniform vec3 top, mid, bot, sunDir;
      void main() {
        float h = clamp(vP.y, 0.0, 1.0);
        vec3 c = mix(bot, mid, smoothstep(0.0, 0.28, h));
        c = mix(c, top, smoothstep(0.28, 0.92, h));
        float s = max(dot(normalize(vP), sunDir), 0.0);
        c += vec3(1.0, 0.94, 0.78) * pow(s, 42.0) * 0.65;
        c += vec3(1.0, 0.85, 0.66) * pow(s, 6.0) * 0.18;
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(120, 24, 16), skyMat);
}

// ── Shared Procedural Textures Mapped to the 15 Pinterest References ────────

export const textures = {
  // Bedroom pastel pink plank floor (Ref #1)
  pinkWoodFloor: makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e7c4d0';
    ctx.fillRect(0, 0, w, h);
    const plankH = 64;
    for (let y = 0; y < h; y += plankH) {
      ctx.fillStyle = (y / plankH) % 2 === 0 ? '#e8c4d1' : '#dfbac7';
      ctx.fillRect(0, y, w, plankH - 3);
      ctx.fillStyle = '#c89bab';
      ctx.fillRect(0, y + plankH - 3, w, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, y + 6, w, 4);
      const offset = ((y / plankH) % 2) * 160;
      ctx.fillRect(offset + 120, y, 2, plankH);
    }
  }, 3, 3),

  // Classroom warm oak floor (Ref #5)
  oakFloor: makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c49464';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? '#c89868' : '#ba8a5b';
      ctx.fillRect(0, y, w, 61);
      ctx.fillStyle = '#9a6e43';
      ctx.fillRect(0, y + 61, w, 3);
      const ox = ((y / 64) % 2) * 140;
      ctx.fillRect(ox + 90, y, 2, 64);
      ctx.fillRect(ox + 340, y, 2, 64);
    }
  }, 3, 3),

  // Entryway warm terracotta square tile (Ref #6)
  terracottaTile: makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8b5d4e';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#b97862' : '#c6836c';
        ctx.fillRect(c * 64 + 3, r * 64 + 3, 58, 58);
        ctx.fillStyle = 'rgba(255,220,200,0.16)';
        ctx.fillRect(c * 64 + 6, r * 64 + 6, 52, 8);
      }
    }
  }, 4, 4),

  // Cherry pattern runner rug (Ref #6)
  cherryRug: makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f2e4e6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d9a9b5';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    const cherries = [
      [68, 78], [186, 126], [84, 210], [176, 270], [72, 344], [182, 412], [90, 456],
    ];
    cherries.forEach(([cx, cy]) => {
      ctx.strokeStyle = '#536b5d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy);
      ctx.quadraticCurveTo(cx - 2, cy - 34, cx + 10, cy - 38);
      ctx.moveTo(cx + 14, cy + 6);
      ctx.quadraticCurveTo(cx + 14, cy - 26, cx + 10, cy - 38);
      ctx.stroke();
      ctx.fillStyle = '#e694a8';
      ctx.beginPath();
      ctx.arc(cx - 14, cy + 4, 15, 0, Math.PI * 2);
      ctx.arc(cx + 14, cy + 10, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd6e0';
      ctx.beginPath();
      ctx.arc(cx - 18, cy, 4, 0, Math.PI * 2);
      ctx.arc(cx + 10, cy + 6, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }),

  // Kitchen pastel checkerboard tile & backsplash (Ref #2 — richer saturation so tiles pop)
  pastelGridTile: makeCanvasTex(256, 256, (ctx, w, h) => {
    const pal = ['#f59ab9', '#7ad8cf', '#bda4f0', '#f9cf78', '#f8e6ee', '#8bc5f0'];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = pal[(r * 3 + c * 5) % pal.length];
        ctx.fillRect(c * 64 + 3, r * 64 + 3, 58, 58);
      }
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i, 256);
      ctx.moveTo(0, i); ctx.lineTo(256, i);
      ctx.stroke();
    }
  }, 4, 2),

  // Home bathroom light-blue/white checkered floor (Ref #13)
  blueCheckerTile: makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#dce8f5';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#9ac0e3';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
  }, 4, 4),

  // School bathroom pink/white checkered floor (Ref #14)
  pinkCheckerTile: makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#ebe5e9';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#e588a8';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
  }, 5, 5),

  // School bathroom white wall tile with grout (Ref #14)
  whiteSubwayTile: makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#e4e0e5';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#b9aeb8';
    ctx.lineWidth = 3;
    for (let y = 0; y <= 256; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
  }, 4, 2),

  // Cafeteria aqua/white checkered floor (Ref #4)
  cafeFloor: makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#d4eaee';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#8ccad4';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
  }, 6, 5),

  // Coral-pink school lockers with stickers & vents (Ref #7)
  pinkLockers: makeCanvasTex(512, 512, (ctx) => {
    ctx.fillStyle = '#df6a82';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 128) {
      ctx.fillStyle = '#c8556e';
      ctx.fillRect(x + 4, 12, 120, 488);
      ctx.fillStyle = '#ee7b93';
      ctx.fillRect(x + 10, 18, 108, 476);
      // Vents
      ctx.fillStyle = '#7c2f42';
      for (let v = 42; v <= 86; v += 14) {
        ctx.fillRect(x + 30, v, 68, 6);
      }
      for (let v = 408; v <= 446; v += 14) {
        ctx.fillRect(x + 30, v, 68, 6);
      }
      // Silver latch
      ctx.fillStyle = '#d7dfe8';
      ctx.fillRect(x + 92, 232, 14, 40);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + 96, 240, 6, 22);
      // Retro stickers / mini posters
      if ((x / 128) % 2 === 0) {
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(x + 26, 126, 54, 62);
        ctx.fillStyle = '#f472b6';
        ctx.beginPath(); ctx.arc(x + 53, 152, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(x + 28, 300, 52, 34);
      } else {
        ctx.fillStyle = '#a7f3d0';
        ctx.beginPath(); ctx.arc(x + 56, 152, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff5f7';
        ctx.fillRect(x + 24, 210, 56, 66);
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(x + 32, 220, 40, 26);
      }
    }
  }, 3, 1),

  // Classroom cork bulletin board (BACK wall behind students — strictly NO chalkboard behind students!)
  corkBoard: makeCanvasTex(512, 256, (ctx) => {
    ctx.fillStyle = '#c48f5a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#7c5330';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 494, 238);
    // Pinned colorful student art, schedules, notes, stars
    const cards: [string, number, number, number, number][] = [
      ['#fef08a', 34, 34, 86, 74],
      ['#bfdbfe', 142, 28, 104, 84],
      ['#fbcfe8', 274, 36, 92, 72],
      ['#bbf7d0', 388, 30, 88, 80],
      ['#fde68a', 60, 134, 110, 82],
      ['#e9d5ff', 200, 130, 120, 88],
      ['#fed7aa', 348, 136, 118, 80],
    ];
    cards.forEach(([c, x, y, w, h]) => {
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(x + 4, y + 4, w, h);
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#64748b';
      for (let ly = y + 22; ly < y + h - 12; ly += 12) {
        ctx.fillRect(x + 12, ly, w - 24, 4);
      }
      ctx.fillStyle = '#e11d48';
      ctx.beginPath(); ctx.arc(x + w / 2, y + 7, 5, 0, Math.PI * 2); ctx.fill();
    });
  }),

  // Green chalkboard (FRONT wall only — teacher side!)
  chalkBoard: makeCanvasTex(512, 256, (ctx) => {
    ctx.fillStyle = '#2d5a47';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#9c6c42';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 494, 238);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '700 28px system-ui';
    ctx.fillText('Today: Ch. 4 Review', 46, 72);
    ctx.font = '600 22px system-ui';
    ctx.fillStyle = 'rgba(255,245,200,0.78)';
    ctx.fillText('1. Read pages 42 – 50', 46, 122);
    ctx.fillText('2. Practice worksheet', 46, 160);
    ctx.fillText('3. Quiz on Friday!', 46, 198);
    // Cute chalk doodle star
    ctx.strokeStyle = 'rgba(255,200,220,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(415, 130, 34, 0, Math.PI * 2); ctx.stroke();
  }),

  // Pastel bedroom star decals wall (Ref #1)
  bedroomStarWall: makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cdbde6';
    ctx.fillRect(0, 0, w, h);
    const stars = [
      [58, 44, 14], [148, 30, 12], [242, 48, 10], [344, 34, 14], [438, 52, 11],
      [96, 106, 10], [408, 112, 13],
    ];
    stars.forEach(([sx, sy, sr]) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? sr : sr * 0.48;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = '#fff9d6';
      ctx.fill();
      ctx.strokeStyle = '#73c2b9';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    });
  }),

  // Rainbow bedroom rug (Ref #1)
  rainbowRug: makeCanvasTex(256, 192, (ctx) => {
    ctx.clearRect(0, 0, 256, 192);
    const cols = ['#f4a7c0', '#f9d89c', '#a9dfbf', '#a3c9f1', '#cbb2e8'];
    cols.forEach((c, i) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(128, 152, 110 - i * 17, Math.PI, 0);
      ctx.stroke();
    });
    ctx.fillStyle = '#eef2f6';
    [34, 222].forEach((cx) => {
      ctx.beginPath(); ctx.arc(cx, 152, 26, 0, Math.PI * 2); ctx.fill();
    });
  }),

  // Bedroom pegboard (Ref #1)
  pegboard: makeCanvasTex(256, 200, (ctx) => {
    ctx.fillStyle = '#edd5de';
    ctx.fillRect(0, 0, 256, 200);
    ctx.fillStyle = '#caa8b5';
    for (let y = 18; y < 190; y += 22) {
      for (let x = 18; x < 244; x += 22) {
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Pinned music sheet & mini drawing
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(104, 22, 68, 86);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    for (let ly = 36; ly < 96; ly += 10) {
      ctx.beginPath(); ctx.moveTo(112, ly); ctx.lineTo(164, ly); ctx.stroke();
    }
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(184, 96, 56, 48);
    ctx.strokeStyle = '#d97706';
    ctx.strokeRect(184, 96, 56, 48);
  }),

  // Window sky + distant soft trees view
  sunnyWindow: makeCanvasTex(256, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#7cc4f5');
    g.addColorStop(0.65, '#c7e6fb');
    g.addColorStop(1, '#fff0d4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Soft clouds
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath(); ctx.arc(72, 76, 30, 0, Math.PI * 2); ctx.arc(108, 70, 36, 0, Math.PI * 2); ctx.arc(146, 78, 24, 0, Math.PI * 2); ctx.fill();
    // Soft distant city + rounded trees
    ctx.fillStyle = '#b4c9e0';
    ctx.fillRect(28, 128, 44, 128);
    ctx.fillRect(156, 112, 52, 144);
    ctx.fillStyle = '#89bf8e';
    [[44, 210, 48], [108, 224, 54], [186, 214, 52], [238, 228, 42]].forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });
    // White window frame
    ctx.strokeStyle = '#f2edf0';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 238, 238);
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(128, 0); ctx.lineTo(128, 256); ctx.moveTo(0, 128); ctx.lineTo(256, 128); ctx.stroke();
  }),

  // Blue gingham + pink bow pajama fabric (Ref #15)
  ginghamBowPjs: makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#eef5fb';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(155, 198, 235, 0.52)';
    for (let i = 0; i < 256; i += 32) {
      ctx.fillRect(i, 0, 16, 256);
      ctx.fillRect(0, i, 256, 16);
    }
    // Tiny cute pink bows
    for (let y = 24; y < 256; y += 64) {
      for (let x = 24; x < 256; x += 64) {
        const ox = (y / 64) % 2 === 0 ? x : (x + 32) % 256;
        ctx.fillStyle = '#ea8eb0';
        ctx.beginPath();
        ctx.ellipse(ox - 6, y, 6, 3.8, -0.35, 0, Math.PI * 2);
        ctx.ellipse(ox + 6, y, 6, 3.8, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d4618d';
        ctx.beginPath(); ctx.arc(ox, y, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }, 2, 2),

  // Pink plaid skater skirt (Day 3 Momo)
  pinkPlaid: makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#e7a0ba';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(152, 74, 108, 0.45)';
    for (let i = 0; i < 128; i += 32) {
      ctx.fillRect(i, 0, 10, 128);
      ctx.fillRect(0, i, 128, 10);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 16; i < 128; i += 32) {
      ctx.fillRect(i, 0, 3, 128);
      ctx.fillRect(0, i, 128, 3);
    }
  }, 2, 1),

  // Framed "BE KIND" entryway art (Ref #6)
  beKindArt: makeCanvasTex(256, 320, (ctx) => {
    ctx.fillStyle = '#f5eff2';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#d4a6b8';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 238, 302);
    ctx.fillStyle = '#3b2833';
    ctx.font = '800 34px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('BE KIND', 128, 86);
    ctx.fillStyle = '#e89eb5';
    ctx.beginPath(); ctx.arc(128, 186, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b2833';
    ctx.beginPath(); ctx.arc(128, 174, 48, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f2c2a2';
    ctx.beginPath(); ctx.arc(128, 194, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b2833';
    ctx.beginPath(); ctx.arc(116, 192, 4, 0, Math.PI * 2); ctx.arc(140, 192, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3b2833';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(128, 200, 10, 0.2, Math.PI - 0.2); ctx.stroke();
  }),

  // Horizontal framed pastel sensory/landscape art below "BE KIND" (entryway video)
  entryBoardArt: makeCanvasTex(256, 180, (ctx) => {
    ctx.fillStyle = '#efd29b';
    ctx.fillRect(0, 0, 256, 180);
    ctx.strokeStyle = '#c89b6e';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 242, 166);
    // Cute pastel shapes echoing the video entryway wall art
    ctx.fillStyle = '#e795ad';
    ctx.fillRect(28, 30, 56, 48);
    ctx.fillStyle = '#7dbdb0';
    ctx.beginPath(); ctx.arc(128, 66, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5f0ea';
    ctx.fillRect(172, 32, 54, 44);
    ctx.fillStyle = '#78b06d';
    ctx.beginPath(); ctx.arc(199, 52, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5b07c';
    ctx.fillRect(28, 100, 198, 46);
    ctx.fillStyle = '#9aa8d8';
    ctx.fillRect(42, 112, 48, 22);
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath(); ctx.arc(126, 123, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e88aa8';
    ctx.fillRect(162, 112, 48, 22);
  }),

  // Cafeteria menu board (Ref #4)
  menuBoard: makeCanvasTex(512, 256, (ctx) => {
    ctx.fillStyle = '#477c58';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#e8edf2';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 242);
    ctx.fillStyle = '#fff9d6';
    ctx.font = '900 34px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('SCHOOL CAFETERIA', 256, 62);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    for (let y = 92; y <= 212; y += 40) {
      ctx.beginPath(); ctx.moveTo(46, y); ctx.lineTo(466, y); ctx.stroke();
    }
    ctx.font = '600 22px system-ui';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8f5e9';
    ctx.fillText('• Soup & Warm Roll', 58, 122);
    ctx.fillText('• Berry Yogurt Cup', 58, 162);
    ctx.fillText('• Fresh Apple & Milk', 58, 202);
  }),

  // Wall clock face
  clockFace: makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#faf5f0';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#435061';
    ctx.lineWidth = 16;
    ctx.beginPath(); ctx.arc(128, 128, 114, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.strokeStyle = '#435061';
      ctx.lineWidth = i % 3 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84);
      ctx.lineTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100);
      ctx.stroke();
    }
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128, 66); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(176, 146); ctx.stroke();
    ctx.fillStyle = '#e0577c';
    ctx.beginPath(); ctx.arc(128, 128, 9, 0, Math.PI * 2); ctx.fill();
  }),

  // World map / colorful school poster
  posterGeo: makeCanvasTex(256, 320, (ctx) => {
    ctx.fillStyle = '#f2e8f5';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#7c8db0';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 244, 308);
    ctx.fillStyle = '#6ec2b8';
    ctx.beginPath(); ctx.arc(128, 146, 74, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#97d484';
    ctx.beginPath(); ctx.ellipse(106, 130, 34, 24, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(158, 166, 26, 30, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.font = '800 28px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('EXPLORE', 128, 268);
  }),

  // Classroom door + glass window
  classroomDoor: makeCanvasTex(256, 512, (ctx) => {
    ctx.fillStyle = '#8b9eb7';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#d8e8f8';
    ctx.fillRect(58, 56, 140, 180);
    ctx.strokeStyle = '#53627a';
    ctx.lineWidth = 14;
    ctx.strokeRect(58, 56, 140, 180);
    ctx.fillStyle = '#5a6f8c';
    ctx.fillRect(24, 286, 208, 180);
    ctx.fillStyle = '#e5be5c';
    ctx.beginPath(); ctx.arc(214, 268, 13, 0, Math.PI * 2); ctx.fill();
  }),

  // Pink front door with 3x3 glass panes + brass mail slot (Ref #6 & video)
  pinkFrontDoor: makeCanvasTex(256, 512, (ctx) => {
    ctx.fillStyle = '#e58eae';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#c4698a';
    ctx.lineWidth = 10;
    ctx.strokeRect(16, 22, 224, 468);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = '#ecf5fb';
        ctx.fillRect(40 + c * 62, 56 + r * 66, 50, 52);
        ctx.strokeStyle = '#fdf8fa';
        ctx.lineWidth = 5;
        ctx.strokeRect(40 + c * 62, 56 + r * 66, 50, 52);
      }
    }
    // Lower panels + brass mail slot
    ctx.fillStyle = '#d4799b';
    ctx.fillRect(42, 314, 172, 144);
    ctx.strokeStyle = '#f2bccf';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 320, 160, 132);
    ctx.fillStyle = '#dfae45';
    ctx.fillRect(88, 276, 80, 18);
    ctx.fillStyle = '#7c5c1a';
    ctx.fillRect(96, 282, 64, 6);
  }),

  // Wooden height chart (Ref #6)
  heightChart: makeCanvasTex(128, 512, (ctx) => {
    ctx.fillStyle = '#c9936a';
    ctx.fillRect(0, 0, 128, 512);
    const g = ctx.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, '#5a6da6');
    g.addColorStop(1, '#c9936a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 160);
    ctx.fillStyle = '#fff9d6';
    ctx.beginPath(); ctx.arc(44, 52, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a3228';
    ctx.lineWidth = 3;
    for (let y = 32; y < 490; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(y % 48 === 0 ? 34 : 20, y);
      ctx.stroke();
    }
  }),

  // Entryway lavender vertical striped wallpaper (user request)
  tealStripeWall: makeCanvasTex(256, 256, (ctx, w, h) => {
    const sw = 32;
    for (let x = 0; x < w; x += sw) {
      ctx.fillStyle = (x / sw) % 2 === 0 ? '#937bc4' : '#aa94d8';
      ctx.fillRect(x, 0, sw, h);
    }
  }, 6, 1),

  // New entryway warm golden honey floor
  honeyFloor: makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f2c78c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? '#f4ca8f' : '#edc184';
      ctx.fillRect(0, y, w, 62);
      ctx.fillStyle = 'rgba(205, 148, 86, 0.28)';
      ctx.fillRect(0, y + 62, w, 2);
    }
  }, 2, 2),

  // Warm caramel wood front door with mahogany recessed panels & light tan casing
  woodFrontDoor: makeCanvasTex(256, 512, (ctx) => {
    // Outer light tan door casing
    ctx.fillStyle = '#d9b58e';
    ctx.fillRect(0, 0, 256, 512);
    // Inner warm caramel wood door slab
    ctx.fillStyle = '#b47c54';
    ctx.fillRect(20, 22, 216, 490);
    // Outer mahogany groove outline
    ctx.strokeStyle = '#7e483c';
    ctx.lineWidth = 5;
    ctx.strokeRect(22, 24, 212, 486);
    // Three recessed decorative mahogany panels
    ctx.fillStyle = '#8b4c46';
    // Top panel
    ctx.fillRect(54, 62, 148, 96);
    // Middle panel with cute scalloped/notched waist matching ref
    ctx.fillRect(54, 198, 148, 114);
    ctx.fillRect(96, 182, 64, 146);
    ctx.fillStyle = '#b47c54';
    ctx.beginPath(); ctx.arc(54, 255, 22, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(202, 255, 22, 0, Math.PI * 2); ctx.fill();
    // Bottom panel
    ctx.fillStyle = '#8b4c46';
    ctx.fillRect(54, 358, 148, 108);
    // Subtle inner highlights on panels
    ctx.fillStyle = 'rgba(255,215,180,0.12)';
    ctx.fillRect(54, 62, 148, 8);
    ctx.fillRect(54, 358, 148, 8);
  }),

  // Wide rectangular entryway mirror with crisp sky-blue diagonal reflection
  entryMirror: makeCanvasTex(320, 240, (ctx, w, h) => {
    // Rich brown wood frame
    ctx.fillStyle = '#8c5340';
    ctx.fillRect(0, 0, w, h);
    // Bright sky-blue reflective glass
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c2e8fc');
    g.addColorStop(0.5, '#e8f7ff');
    g.addColorStop(1, '#a9dcf7');
    ctx.fillStyle = g;
    ctx.fillRect(14, 14, w - 28, h - 28);
    // Diagonal bright sheen stripes
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.moveTo(64, 14); ctx.lineTo(132, 14); ctx.lineTo(14, 152); ctx.lineTo(14, 72);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(192, 14); ctx.lineTo(222, 14); ctx.lineTo(80, h - 14); ctx.lineTo(48, h - 14);
    ctx.closePath(); ctx.fill();
    // Subtle inner shadow bevel
    ctx.strokeStyle = 'rgba(60, 34, 24, 0.25)';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, w - 32, h - 32);
  }),

  // Small upper abstract geometric painting (coral, cream, navy)
  smallArtGeo: makeCanvasTex(160, 160, (ctx, w, h) => {
    ctx.fillStyle = '#9b5a3c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f8f0e4';
    ctx.fillRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#e06c4b';
    ctx.beginPath();
    ctx.moveTo(12, 12); ctx.lineTo(118, 12); ctx.lineTo(118, 72); ctx.lineTo(12, 128);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e5a388';
    ctx.fillRect(72, 68, 76, 80);
    ctx.fillStyle = '#2d4e73';
    ctx.beginPath();
    ctx.moveTo(32, 42); ctx.lineTo(94, 42); ctx.lineTo(64, 118);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f8f0e4';
    ctx.beginPath(); ctx.arc(106, 46, 22, 0, Math.PI * 2); ctx.fill();
  }),

  // Small lower minimalist horizon painting (teal, cream, navy)
  smallArtHorizon: makeCanvasTex(160, 140, (ctx, w, h) => {
    ctx.fillStyle = '#6f4030';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2ede6';
    ctx.fillRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#256c8f';
    ctx.fillRect(24, 24, w - 48, 36);
    ctx.fillStyle = '#5bb0ba';
    ctx.fillRect(24, 60, w - 48, 28);
    ctx.fillStyle = '#f5f0e8';
    ctx.fillRect(24, 88, w - 48, 28);
  }),

  // ── ENTRYWAY: Pink Bow Arch (Ref 7af04e6b) ─────────────────────────────────
  starRunnerRug: makeCanvasTex(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#d9e3eb';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c0ceda';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#d94858';
    for (let y = 26; y < h; y += 46) {
      for (let x = 24; x < w; x += 48) {
        const ox = ((y - 26) / 46) % 2 === 0 ? x : x + 22;
        ctx.beginPath();
        ctx.arc(ox, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(ox - 7, y - 1.5, 14, 3);
        ctx.fillRect(ox - 1.5, y - 7, 3, 14);
      }
    }
  }),

  pinkDoorCalendar: makeCanvasTex(160, 220, (ctx, w, h) => {
    ctx.fillStyle = '#fffaf4';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a9c0e6';
    ctx.fillRect(0, 0, w, 108);
    ctx.fillStyle = '#f2e8dc';
    ctx.fillRect(14, 16, w - 28, 76);
    ctx.fillStyle = '#475569';
    ctx.font = '800 40px system-ui';
    ctx.fillText('3', 102, 74);
    ctx.fillStyle = '#8faed9';
    ctx.fillRect(26, 34, 48, 38);
    ctx.fillStyle = '#7395cc';
    ctx.fillRect(0, 118, w, 98);
    ctx.fillStyle = '#f5e0a8';
    ctx.beginPath(); ctx.ellipse(80, 168, 52, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#475569';
    for (let y = 152; y <= 186; y += 12) {
      for (let x = 44; x <= 116; x += 18) {
        ctx.fillRect(x, y, 4, 4);
      }
    }
  }),

  animalChart: makeCanvasTex(96, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f7ede2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c89b6e';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    const cols = ['#f5b8c9', '#d4b89c', '#b4d8f2', '#a8b0c4'];
    cols.forEach((c, i) => {
      const cy = 44 + i * 74;
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(w / 2, cy, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff8f4';
      ctx.beginPath(); ctx.arc(w / 2, cy + 4, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#341c28';
      ctx.beginPath(); ctx.arc(w / 2 - 5, cy + 2, 2.5, 0, Math.PI * 2); ctx.arc(w / 2 + 5, cy + 2, 2.5, 0, Math.PI * 2); ctx.fill();
    });
  }),

  redStripeShade: makeCanvasTex(256, 128, (ctx, w, h) => {
    for (let x = 0; x < w; x += 24) {
      ctx.fillStyle = (x / 24) % 2 === 0 ? '#d92830' : '#fff8f4';
      ctx.fillRect(x, 0, 24, h);
    }
  }),

  whiteLouverDoor: makeCanvasTex(192, 384, (ctx, w, h) => {
    ctx.fillStyle = '#faf5ef';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e0d6cc';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#e5dcd2';
    for (let y = 38; y < h - 38; y += 16) {
      ctx.fillRect(28, y, w - 56, 5);
    }
  }),

};

// Software-WebGL guard matching Three.js skill standards
export function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}
