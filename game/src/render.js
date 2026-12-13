// Duskwater Ledger — all drawing. One canvas, no images: gradient sky and
// water, light rays, a lantern dock, eight hand-drawn fish species, and the
// parchment ledger panel that counts every catch.
import { DAY_SECONDS, H, PANEL_X, ROD_TIP, SCENE_W, SURFACE_Y, UPGRADES, W } from './config.js';
import { clockLabel, dayWorth, speciesById, unsoldValue } from './world.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, -apple-system, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
const lerp = (a, b, t) => a + (b - a) * t;
function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1); const b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}

// ---- fish -----------------------------------------------------------------
// One parametric fish painter: species differ by silhouette (length, height,
// tail, snout), palette and pattern, so a pike never reads as a koi.
export function drawFish(ctx, sp, x, y, size, dir, t, alpha = 1) {
  const L = size * sp.shape.len; const Hh = size * sp.shape.h;
  const wag = Math.sin(t * 7 + x * 0.02) * 0.16;
  ctx.save();
  ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = alpha;

  // tail fin
  ctx.fillStyle = sp.colors.fin;
  ctx.beginPath();
  const tx = -L * 0.46; const sway = wag * L * 0.35;
  if (sp.shape.tail === 'fork') {
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - L * 0.24, -Hh * 0.95 + sway, tx - L * 0.3, -Hh * 1.05 + sway);
    ctx.quadraticCurveTo(tx - L * 0.16, -Hh * 0.2, tx - L * 0.13, sway * 0.4);
    ctx.quadraticCurveTo(tx - L * 0.16, Hh * 0.2, tx - L * 0.3, Hh * 1.05 + sway);
    ctx.quadraticCurveTo(tx - L * 0.24, Hh * 0.95 + sway, tx, 0);
  } else if (sp.shape.tail === 'shark') {
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - L * 0.3, -Hh * 1.5 + sway, tx - L * 0.34, -Hh * 1.55 + sway);
    ctx.quadraticCurveTo(tx - L * 0.18, -Hh * 0.3, tx - L * 0.12, sway * 0.4);
    ctx.quadraticCurveTo(tx - L * 0.2, Hh * 0.7, tx - L * 0.26, Hh * 0.85 + sway);
    ctx.quadraticCurveTo(tx - L * 0.14, Hh * 0.5, tx, 0);
  } else { // fan / round
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - L * 0.34, -Hh * 0.9 + sway, tx - L * 0.36, sway);
    ctx.quadraticCurveTo(tx - L * 0.34, Hh * 0.9 + sway, tx, 0);
  }
  ctx.closePath(); ctx.fill();
  // tail rays
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = Math.max(1, size * 0.012);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(tx, 0);
    ctx.lineTo(tx - L * 0.3, i * Hh * 0.36 + sway); ctx.stroke();
  }

  // dorsal + anal fins
  ctx.fillStyle = sp.colors.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -Hh * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 1.05, L * 0.22, -Hh * 0.4);
  ctx.quadraticCurveTo(0, -Hh * 0.55, -L * 0.18, -Hh * 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, Hh * 0.4);
  ctx.quadraticCurveTo(-L * 0.02, Hh * 0.85, L * 0.14, Hh * 0.42);
  ctx.quadraticCurveTo(-L * 0.04, Hh * 0.52, -L * 0.22, Hh * 0.4);
  ctx.fill();

  // body
  const body = new Path2D();
  const noseX = L * (0.34 + sp.shape.snout * 0.18);
  body.moveTo(noseX, 0);
  body.bezierCurveTo(L * 0.28, -Hh * 0.62, -L * 0.05, -Hh * 0.58, tx, -Hh * 0.1);
  body.quadraticCurveTo(tx - L * 0.03, 0, tx, Hh * 0.1);
  body.bezierCurveTo(-L * 0.05, Hh * 0.58, L * 0.28, Hh * 0.62, noseX, 0);
  const g = ctx.createLinearGradient(0, -Hh, 0, Hh);
  g.addColorStop(0, sp.colors.top); g.addColorStop(0.48, sp.colors.mid); g.addColorStop(1, sp.colors.belly);
  ctx.fillStyle = g; ctx.fill(body);

  // pattern, clipped to the body
  ctx.save(); ctx.clip(body);
  const pat = sp.shape.pattern;
  if (pat === 'bands') {
    ctx.fillStyle = sp.colors.accent; ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 5; i++) {
      const bx = L * 0.24 - i * L * 0.15;
      ctx.beginPath(); ctx.ellipse(bx, 0, L * 0.035, Hh * 0.62, 0.25, 0, 6.29); ctx.fill();
    }
  } else if (pat === 'spots') {
    ctx.fillStyle = sp.colors.accent; ctx.globalAlpha = alpha * 0.6;
    for (let i = 0; i < 26; i++) {
      const px = -L * 0.42 + ((i * 37) % 80) / 80 * L * 0.78;
      const py = -Hh * 0.42 + ((i * 53) % 70) / 70 * Hh * 0.8;
      ctx.beginPath(); ctx.arc(px, py, size * 0.028, 0, 6.29); ctx.fill();
    }
  } else if (pat === 'patches') {
    ctx.fillStyle = sp.colors.accent; ctx.globalAlpha = alpha * 0.85;
    const blobs = [[0.18, -0.18, 0.16], [-0.12, 0.1, 0.2], [-0.34, -0.14, 0.13], [0.02, -0.34, 0.1]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath(); ctx.ellipse(bx * L, by * Hh * 2, br * L, br * Hh * 1.5, 0.4, 0, 6.29); ctx.fill();
    }
  } else if (pat === 'ridges') {
    ctx.fillStyle = sp.colors.accent;
    for (let i = 0; i < 7; i++) {
      const bx = L * 0.26 - i * L * 0.11;
      ctx.beginPath();
      ctx.moveTo(bx, -Hh * 0.34); ctx.lineTo(bx + L * 0.035, 0); ctx.lineTo(bx, Hh * 0.34); ctx.lineTo(bx - L * 0.035, 0);
      ctx.closePath(); ctx.globalAlpha = alpha * 0.8; ctx.fill();
    }
  } else if (pat === 'glow') {
    ctx.fillStyle = sp.colors.accent;
    for (let i = 0; i < 6; i++) {
      const px = L * 0.28 - i * L * 0.13;
      ctx.globalAlpha = alpha * (0.55 + 0.35 * Math.sin(t * 3 + i));
      ctx.beginPath(); ctx.arc(px, Hh * 0.18, size * 0.035, 0, 6.29); ctx.fill();
    }
  }
  // scale sheen arcs
  ctx.globalAlpha = alpha * 0.16; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
  for (let rI = 0; rI < 4; rI++) for (let cI = 0; cI < 7; cI++) {
    ctx.beginPath();
    ctx.arc(L * 0.26 - cI * L * 0.1, -Hh * 0.3 + rI * Hh * 0.22, size * 0.055, 0.3, 2.6);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = alpha;

  // pectoral fin, gill, eye, mouth
  ctx.fillStyle = sp.colors.fin; ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(L * 0.14, Hh * 0.16);
  ctx.quadraticCurveTo(L * 0.02, Hh * 0.72, -L * 0.1, Hh * 0.66);
  ctx.quadraticCurveTo(L * 0.02, Hh * 0.3, L * 0.14, Hh * 0.16);
  ctx.fill(); ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(20,20,30,0.35)'; ctx.lineWidth = Math.max(1, size * 0.016);
  ctx.beginPath(); ctx.arc(L * 0.2, 0, Hh * 0.44, -1.15, 1.15); ctx.stroke();
  const eyeX = noseX - L * 0.13; const eyeY = -Hh * 0.16;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(eyeX, eyeY, size * 0.034, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#14161f'; ctx.beginPath(); ctx.arc(eyeX + size * 0.01, eyeY, size * 0.019, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(eyeX + size * 0.02, eyeY - size * 0.012, size * 0.01, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(20,20,30,0.5)';
  ctx.beginPath(); ctx.arc(noseX - L * 0.015, Hh * 0.08, size * 0.04, 0.4, 2.2); ctx.stroke();

  if (sp.shape.whiskers) {
    ctx.strokeStyle = sp.colors.belly; ctx.lineWidth = Math.max(1, size * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(noseX - L * 0.04, s * Hh * 0.12);
      ctx.quadraticCurveTo(noseX + L * 0.14, s * Hh * 0.34, noseX + L * 0.2, s * Hh * 0.16 + Math.sin(t * 5) * 2);
      ctx.stroke();
    }
  }
  if (sp.shape.lure) {
    const lx = noseX + L * 0.16; const ly = -Hh * 0.85;
    ctx.strokeStyle = sp.colors.mid; ctx.lineWidth = Math.max(1, size * 0.016);
    ctx.beginPath(); ctx.moveTo(noseX - L * 0.1, -Hh * 0.4);
    ctx.quadraticCurveTo(noseX + L * 0.08, -Hh * 1.0, lx, ly); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, size * 0.34);
    glow.addColorStop(0, 'rgba(143,245,226,0.95)'); glow.addColorStop(1, 'rgba(143,245,226,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, size * 0.34, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d9fff6'; ctx.beginPath(); ctx.arc(lx, ly, size * 0.045, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

// ---- scenery --------------------------------------------------------------
function drawSky(ctx, st) {
  const frac = 1 - st.dayLeft / DAY_SECONDS; // dawn -> dusk
  const dusk = Math.max(0, (frac - 0.55) / 0.45);
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  g.addColorStop(0, mix('#33507e', '#1c2447', dusk));
  g.addColorStop(0.45, mix('#7d7fb0', '#5d4470', dusk));
  g.addColorStop(0.78, mix('#e59a7a', '#c95f5e', dusk));
  g.addColorStop(1, mix('#f7c873', '#e8875a', dusk));
  ctx.fillStyle = g; ctx.fillRect(0, 0, SCENE_W, SURFACE_Y + 2);

  // sun riding its arc, swelling as it sets
  const sunX = lerp(180, 800, frac); const sunY = 250 - Math.sin(frac * Math.PI) * 150 + dusk * 60;
  const sunR = lerp(30, 44, dusk);
  const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 4.2);
  halo.addColorStop(0, 'rgba(255,214,140,0.75)'); halo.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - sunR * 4.2, sunY - sunR * 4.2, sunR * 8.4, sunR * 8.4);
  ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,214,0.9)'; ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 0.78, 0, 6.29); ctx.fill();
  st._sunX = sunX;

  // clouds, warm undersides
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 173 + st.t * (3 + i)) % (SCENE_W + 240)) - 120;
    const cy = 42 + (i * 37) % 120; const s = 0.7 + (i % 3) * 0.35;
    ctx.fillStyle = `rgba(255,226,200,${0.34 - dusk * 0.12})`;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.52, 0, 0, 6.29); ctx.fill();
    }
  }
  // birds heading home
  ctx.strokeStyle = 'rgba(30,34,58,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 211 + st.t * 14) % (SCENE_W + 120)) - 60;
    const by = 66 + (i * 29) % 74 + Math.sin(st.t * 2 + i) * 4;
    const flap = Math.sin(st.t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
  // mountain ridges, far to near
  const ridge = (base, amp, color, seedOff) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, SURFACE_Y);
    for (let x = 0; x <= SCENE_W; x += 16) {
      const y = base - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp - Math.sin(x * 0.013 + seedOff * 2) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(SCENE_W, SURFACE_Y); ctx.closePath(); ctx.fill();
  };
  ridge(SURFACE_Y - 66, 92, mix('#6d6fa3', '#3d3a63', dusk), 1.3);
  ridge(SURFACE_Y - 30, 64, mix('#46587a', '#2b3350', dusk), 4.1);
  // pine shore
  ctx.fillStyle = mix('#2c463f', '#1a2c33', dusk);
  ctx.beginPath(); ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= SCENE_W; x += 14) ctx.lineTo(x, SURFACE_Y - 16 - Math.sin(x * 0.02) * 5 - ((x * 7) % 11));
  ctx.lineTo(SCENE_W, SURFACE_Y); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 34; i++) {
    const px = (i * 61) % SCENE_W; const ph = 22 + (i * 13) % 26;
    if (px < 250) continue;
    ctx.beginPath();
    ctx.moveTo(px, SURFACE_Y - 12 - ph); ctx.lineTo(px - 7, SURFACE_Y - 10); ctx.lineTo(px + 7, SURFACE_Y - 10);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, st) {
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  g.addColorStop(0, '#2e7d8c'); g.addColorStop(0.22, '#1c5d76');
  g.addColorStop(0.55, '#11445f'); g.addColorStop(1, '#072638');
  ctx.fillStyle = g; ctx.fillRect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y);

  // sun glitter path
  const sx = st._sunX ?? 640;
  for (let i = 0; i < 46; i++) {
    const y = SURFACE_Y + 6 + i * 9;
    const spread = 26 + i * 3.4;
    const x = sx + Math.sin(i * 47.3 + Math.floor(st.t * 2.2) * 3.7) * spread + Math.sin(i * 9.1) * 30;
    const len = 10 + ((i * 53) % 44) * (1 - i / 60);
    ctx.strokeStyle = `rgba(255,205,130,${0.5 * (1 - i / 48)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  // god rays
  ctx.save(); ctx.beginPath(); ctx.rect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y); ctx.clip();
  for (let i = 0; i < 6; i++) {
    const rx = 300 + i * 118 + Math.sin(st.t * 0.24 + i * 1.4) * 16;
    const rg = ctx.createLinearGradient(rx, SURFACE_Y, rx - 130, H);
    rg.addColorStop(0, 'rgba(190,240,230,0.20)'); rg.addColorStop(1, 'rgba(190,240,230,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y); ctx.lineTo(rx + 54, SURFACE_Y);
    ctx.lineTo(rx - 60, H); ctx.lineTo(rx - 150, H);
    ctx.closePath(); ctx.fill();
  }
  // drifting plankton motes
  ctx.fillStyle = 'rgba(200,240,235,0.35)';
  for (let i = 0; i < 40; i++) {
    const x = 260 + ((i * 167 + st.t * (4 + (i % 5))) % 660);
    const y = SURFACE_Y + 30 + ((i * 89) % 430) + Math.sin(st.t + i) * 5;
    ctx.beginPath(); ctx.arc(x, y, 1.3, 0, 6.29); ctx.fill();
  }
  ctx.restore();

  // surface wavelets
  ctx.strokeStyle = 'rgba(220,248,244,0.5)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const x = 250 + ((i * 97 + st.t * 18) % 680);
    const y = SURFACE_Y + 2 + (i % 4) * 4;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 12, y - 2.6, x + 26, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,236,200,0.85)';
  ctx.fillRect(0, SURFACE_Y - 1, SCENE_W, 2.4);

  // lake bed: sand shelf, rocks, weed
  const bed = ctx.createLinearGradient(0, H - 92, 0, H);
  bed.addColorStop(0, 'rgba(94,110,84,0)'); bed.addColorStop(1, '#24382f');
  ctx.fillStyle = bed; ctx.fillRect(0, H - 92, SCENE_W, 92);
  ctx.fillStyle = '#31473c';
  ctx.beginPath(); ctx.moveTo(240, H);
  for (let x = 240; x <= SCENE_W; x += 22) ctx.lineTo(x, H - 26 - Math.sin(x * 0.016) * 13 - ((x * 11) % 9));
  ctx.lineTo(SCENE_W, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const rx = 330 + i * 72; const ry = H - 30 - ((i * 17) % 18);
    ctx.fillStyle = i % 2 ? '#3d5548' : '#2e4438';
    ctx.beginPath(); ctx.ellipse(rx, ry, 30 + (i % 3) * 12, 15 + (i % 2) * 6, 0, Math.PI, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(190,230,200,0.18)';
    ctx.beginPath(); ctx.ellipse(rx - 8, ry - 7, 16, 5, -0.3, 0, 6.29); ctx.fill();
  }
  // swaying weed beds
  for (let i = 0; i < 22; i++) {
    const bx = 300 + i * 30 + ((i * 13) % 14);
    const bh = 54 + ((i * 29) % 78);
    const sway = Math.sin(st.t * 1.1 + i * 0.8) * 10;
    ctx.strokeStyle = i % 3 ? 'rgba(64,150,104,0.75)' : 'rgba(96,180,120,0.8)';
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, H - 22);
    ctx.quadraticCurveTo(bx + sway * 0.4, H - 22 - bh * 0.6, bx + sway, H - 22 - bh);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(bx + 6, H - 20);
    ctx.quadraticCurveTo(bx + 6 - sway * 0.3, H - 20 - bh * 0.4, bx + 6 - sway * 0.7, H - 20 - bh * 0.72);
    ctx.stroke();
  }
  // bubbles
  for (const b of st.bubbles) {
    ctx.strokeStyle = 'rgba(215,245,250,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(b.x + Math.sin(b.wob) * 3, b.y, b.r, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(b.x + Math.sin(b.wob) * 3 - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.28, 0, 6.29); ctx.fill();
  }
}

function drawReeds(ctx, st) {
  // reed fringe on the right bank + lily pads
  for (let i = 0; i < 15; i++) {
    const bx = 838 + i * 6.4; const bh = 96 + ((i * 23) % 64);
    const sway = Math.sin(st.t * 0.9 + i) * 5;
    ctx.strokeStyle = i % 2 ? '#3f6b4a' : '#527f57'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, SURFACE_Y + 26);
    ctx.quadraticCurveTo(bx + sway * 0.5, SURFACE_Y + 26 - bh * 0.6, bx + sway, SURFACE_Y + 26 - bh);
    ctx.stroke();
    if (i % 3 === 0) { // cattail head
      ctx.fillStyle = '#6b4426';
      ctx.beginPath(); ctx.ellipse(bx + sway, SURFACE_Y + 22 - bh, 4, 13, sway * 0.02, 0, 6.29); ctx.fill();
    }
  }
  for (let i = 0; i < 6; i++) {
    const lx = 742 + i * 30; const ly = SURFACE_Y + 12 + (i % 3) * 9 + Math.sin(st.t * 1.6 + i) * 1.6;
    ctx.fillStyle = i % 2 ? '#3e7d55' : '#4c9163';
    ctx.beginPath(); ctx.ellipse(lx, ly, 21, 6.5, 0, 0.35, 6.29 - 0.35); ctx.lineTo(lx, ly); ctx.closePath(); ctx.fill();
    if (i === 2) {
      ctx.fillStyle = '#f2a7c3';
      for (let p = 0; p < 5; p++) {
        ctx.beginPath(); ctx.ellipse(lx + Math.cos(p * 1.26) * 5, ly - 5 + Math.sin(p * 1.26) * 2.4, 5.5, 3.4, p * 1.26, 0, 6.29); ctx.fill();
      }
      ctx.fillStyle = '#ffd971'; ctx.beginPath(); ctx.arc(lx, ly - 5, 3, 0, 6.29); ctx.fill();
    }
  }
}

// ---- dock, angler, rod and line -------------------------------------------
function rodTipNow(st) {
  // The tip dips while charging and bows toward the fish under tension.
  return { x: ROD_TIP.x + st.rodBend * 26, y: ROD_TIP.y + st.rodBend * 34 };
}

function drawDock(ctx, st) {
  // posts into the water
  ctx.fillStyle = '#3a2a1c';
  for (const px of [36, 128, 224]) ctx.fillRect(px, SURFACE_Y - 6, 15, 210);
  ctx.fillStyle = 'rgba(20,40,50,0.35)';
  for (const px of [36, 128, 224]) ctx.fillRect(px, SURFACE_Y + 4, 15, 200);
  // planks
  for (let i = 0; i < 7; i++) {
    const x = 8 + i * 38;
    ctx.fillStyle = i % 2 ? '#6d4c2e' : '#7a5636';
    rr(ctx, x, SURFACE_Y - 16, 35, 15, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(40,24,12,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 4, SURFACE_Y - 9); ctx.lineTo(x + 31, SURFACE_Y - 9 + (i % 3) - 1); ctx.stroke();
  }
  ctx.fillStyle = '#54391f'; ctx.fillRect(4, SURFACE_Y - 2, 262, 7);
  // lantern post with warm glow
  const lx = 52; const ly = SURFACE_Y - 128;
  ctx.fillStyle = '#33241a'; ctx.fillRect(lx - 3, ly, 6, 112);
  ctx.fillRect(lx - 3, ly - 4, 34, 5);
  const flicker = 0.9 + Math.sin(st.t * 9) * 0.05 + Math.sin(st.t * 23) * 0.04;
  const glow = ctx.createRadialGradient(lx + 24, ly + 20, 0, lx + 24, ly + 20, 96 * flicker);
  glow.addColorStop(0, 'rgba(255,190,100,0.55)'); glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow; ctx.fillRect(lx - 80, ly - 80, 210, 210);
  ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lx + 24, ly); ctx.lineTo(lx + 24, ly + 9); ctx.stroke();
  ctx.fillStyle = '#ffd98c'; rr(ctx, lx + 15, ly + 9, 18, 24, 4); ctx.fill();
  ctx.strokeStyle = '#3a2817'; ctx.lineWidth = 2.4; rr(ctx, lx + 15, ly + 9, 18, 24, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx + 24, ly + 9); ctx.lineTo(lx + 24, ly + 33); ctx.stroke();
  ctx.fillStyle = '#3a2817'; ctx.beginPath();
  ctx.moveTo(lx + 12, ly + 10); ctx.lineTo(lx + 24, ly + 1); ctx.lineTo(lx + 36, ly + 10); ctx.closePath(); ctx.fill();
  // creel basket + bucket on the planks
  ctx.fillStyle = '#8a6a3e';
  ctx.beginPath(); ctx.moveTo(88, SURFACE_Y - 16); ctx.lineTo(94, SURFACE_Y - 44); ctx.lineTo(128, SURFACE_Y - 44); ctx.lineTo(134, SURFACE_Y - 16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,48,20,0.65)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(91 + i * 2, SURFACE_Y - 24 - i * 8); ctx.lineTo(131 - i * 2, SURFACE_Y - 24 - i * 8); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(111, SURFACE_Y - 44, 17, Math.PI, 6.29); ctx.stroke();
  const unsold = st.log.filter((e) => !e.sold).length;
  if (unsold > 0) { // tails poking out of the creel, one per unsold fish (max 3 drawn)
    for (let i = 0; i < Math.min(3, unsold); i++) {
      const sp = speciesById(st.log.filter((e) => !e.sold)[i].speciesId);
      drawFish(ctx, sp, 104 + i * 9, SURFACE_Y - 50 - (i % 2) * 5, 34, i % 2 ? -1 : 1, st.t + i, 1);
    }
  }
  ctx.fillStyle = '#5d6b74';
  ctx.beginPath(); ctx.moveTo(142, SURFACE_Y - 16); ctx.lineTo(146, SURFACE_Y - 40); ctx.lineTo(166, SURFACE_Y - 40); ctx.lineTo(170, SURFACE_Y - 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7e8f99'; ctx.fillRect(145, SURFACE_Y - 43, 22, 5);
  // little rowboat tied alongside
  const bob = Math.sin(st.t * 1.3) * 2.4;
  ctx.save(); ctx.translate(120, SURFACE_Y + 44 + bob); ctx.rotate(Math.sin(st.t * 0.9) * 0.02);
  ctx.fillStyle = '#5e3d24';
  ctx.beginPath(); ctx.moveTo(-86, 0); ctx.quadraticCurveTo(-70, 30, -30, 34); ctx.lineTo(58, 34);
  ctx.quadraticCurveTo(88, 28, 96, -4); ctx.lineTo(78, -8); ctx.quadraticCurveTo(0, 4, -70, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a5636'; ctx.fillRect(-72, -10, 158, 7);
  ctx.fillStyle = '#8a6a45'; ctx.fillRect(-26, -6, 12, 22); ctx.fillRect(34, -6, 12, 22);
  ctx.strokeStyle = '#4c331e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(52, -4); ctx.lineTo(104, 26); ctx.stroke();
  ctx.restore();
}

function drawAngler(ctx, st) {
  const baseY = SURFACE_Y - 16;
  const lean = st.rodBend * 7;
  const hipX = 196 + lean * 0.4; const hipY = baseY - 62;
  const shoX = 204 + lean; const shoY = baseY - 118;
  const ink = '#23202e'; const coat = '#31435c'; const coatDark = '#25344a';
  // legs + boots
  ctx.strokeStyle = ink; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(hipX - 12, baseY - 26); ctx.lineTo(hipX - 14, baseY - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX + 6, hipY); ctx.lineTo(hipX + 20, baseY - 30); ctx.lineTo(hipX + 26, baseY - 2); ctx.stroke();
  ctx.fillStyle = '#17141f';
  rr(ctx, hipX - 26, baseY - 8, 24, 8, 3); ctx.fill();
  rr(ctx, hipX + 16, baseY - 8, 26, 8, 3); ctx.fill();
  // long coat with warm rim light from the lantern side
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(shoX - 17, shoY); ctx.quadraticCurveTo(shoX + 20, shoY + 4, shoX + 17, hipY + 6);
  ctx.lineTo(hipX + 20, baseY - 34); ctx.quadraticCurveTo(hipX, baseY - 26, hipX - 24, baseY - 36);
  ctx.lineTo(shoX - 19, hipY); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,0.55)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(shoX - 17, shoY + 2); ctx.quadraticCurveTo(shoX - 20, hipY, hipX - 23, baseY - 37); ctx.stroke();
  // scarf
  ctx.fillStyle = '#b4552d';
  rr(ctx, shoX - 12, shoY - 6, 26, 10, 5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(shoX - 10, shoY + 3);
  ctx.quadraticCurveTo(shoX - 26 - Math.sin(st.t * 2.2) * 3, shoY + 26, shoX - 16, shoY + 44);
  ctx.lineTo(shoX - 4, shoY + 40); ctx.quadraticCurveTo(shoX - 8, shoY + 18, shoX - 2, shoY + 4);
  ctx.closePath(); ctx.fill();
  // head + wide hat
  const headX = shoX + 4; const headY = shoY - 22;
  ctx.fillStyle = '#d9a37e'; ctx.beginPath(); ctx.arc(headX, headY, 14, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#4a3626'; // beard
  ctx.beginPath(); ctx.arc(headX + 5, headY + 8, 10, 0.1, 2.6); ctx.quadraticCurveTo(headX + 2, headY + 20, headX - 4, headY + 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4630';
  ctx.beginPath(); ctx.ellipse(headX, headY - 9, 27, 6, -0.08, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(headX - 15, headY - 9);
  ctx.quadraticCurveTo(headX - 13, headY - 30, headX + 1, headY - 31);
  ctx.quadraticCurveTo(headX + 15, headY - 29, headX + 15, headY - 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b4552d'; ctx.fillRect(headX - 15, headY - 14, 30, 5);

  // rod: butt in both hands, blank bowing with rodBend
  const handX = shoX + 30; const handY = shoY + 34;
  const tip = rodTipNow(st);
  const buttX = handX - 26; const buttY = handY + 16;
  ctx.strokeStyle = coatDark; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(shoX + 8, shoY + 12); ctx.quadraticCurveTo(shoX + 26, shoY + 30, handX, handY); ctx.stroke();
  ctx.strokeStyle = coat; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(shoX + 2, shoY + 16); ctx.quadraticCurveTo(shoX + 16, shoY + 44, handX - 12, handY + 9); ctx.stroke();
  ctx.fillStyle = '#d9a37e';
  ctx.beginPath(); ctx.arc(handX, handY, 6.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(handX - 12, handY + 9, 6, 0, 6.29); ctx.fill();
  // reel
  ctx.fillStyle = '#8a8f99'; ctx.beginPath(); ctx.arc(handX - 4, handY + 13, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#565b66'; ctx.beginPath(); ctx.arc(handX - 4, handY + 13, 4.4, 0, 6.29); ctx.fill();
  if (st.phase === 'fight' && st.reeling) {
    const a = st.t * 14;
    ctx.strokeStyle = '#c9ced8'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(handX - 4, handY + 13); ctx.lineTo(handX - 4 + Math.cos(a) * 11, handY + 13 + Math.sin(a) * 11); ctx.stroke();
  }
  const ctrlX = (buttX + tip.x) / 2 + 14; const ctrlY = (buttY + tip.y) / 2 - 30 + st.rodBend * 46;
  ctx.strokeStyle = '#3d2c1c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(buttX, buttY); ctx.quadraticCurveTo(ctrlX, ctrlY, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#7a5c38'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(buttX, buttY - 1.6); ctx.quadraticCurveTo(ctrlX, ctrlY - 1.6, tip.x, tip.y); ctx.stroke();
  // line guides
  ctx.fillStyle = '#c9ced8';
  for (const f of [0.45, 0.68, 0.87, 1]) {
    const qx = (1 - f) * (1 - f) * buttX + 2 * (1 - f) * f * ctrlX + f * f * tip.x;
    const qy = (1 - f) * (1 - f) * buttY + 2 * (1 - f) * f * ctrlY + f * f * tip.y;
    ctx.beginPath(); ctx.arc(qx, qy + 3, 2.6, 0, 6.29); ctx.fill();
  }
  return tip;
}

function drawLineAndBobber(ctx, st, tip) {
  const showLine = ['charge', 'cast', 'wait', 'bite', 'fight', 'aim', 'title'].includes(st.phase);
  if (!showLine) return;
  let endX; let endY; let sag = 0;
  if (st.phase === 'fight' && st.fish) { const f = st.fish; const sz = 150 + f.skew * 90; endX = f.x - sz * f.sp.shape.len * (0.34 + f.sp.shape.snout * 0.18); endY = f.y - 2; }
  else if (st.phase === 'cast') { endX = st.bobber.x; endY = st.bobber.y; sag = 26; }
  else if (st.phase === 'wait' || st.phase === 'bite') { endX = st.bobber.x; endY = st.bobber.y; sag = 12; }
  else { endX = tip.x + 4; endY = tip.y + 52 + Math.sin(st.t * 1.8) * 3; sag = 4; } // lure dangling
  ctx.strokeStyle = st.phase === 'fight' && st.tension > 82 ? 'rgba(255,120,100,0.95)' : 'rgba(240,248,255,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + endX) / 2, (tip.y + endY) / 2 + sag, endX, endY);
  ctx.stroke();
  if (st.phase === 'aim' || st.phase === 'charge' || st.phase === 'title') {
    // firefly lure glinting at the line's end
    const gl = 0.6 + Math.sin(st.t * 4) * 0.4;
    ctx.fillStyle = `rgba(255,224,130,${gl})`;
    ctx.beginPath(); ctx.arc(endX, endY, 4.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(endX, endY, 2, 0, 6.29); ctx.fill();
  }
  if (['cast', 'wait', 'bite'].includes(st.phase)) {
    const bx = st.bobber.x; const by = st.bobber.y;
    ctx.fillStyle = '#d63c2e'; ctx.beginPath(); ctx.arc(bx, by, 7, Math.PI, 6.29); ctx.fill();
    ctx.fillStyle = '#f6f1e4'; ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(30,30,40,0.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = '#2a2a33'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx, by - 7); ctx.lineTo(bx, by - 15); ctx.stroke();
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(bx, by - 16, 3, 0, 6.29); ctx.fill();
  }
  if (st.phase === 'bite') {
    const bx = st.bobber.x; const by = SURFACE_Y - 54 + Math.sin(st.t * 18) * 3;
    ctx.fillStyle = '#ffd23e'; ctx.strokeStyle = '#8a5a10'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, 17, 0, 6.29); ctx.fill(); ctx.stroke();
    text(ctx, '!', bx, by + 8, `bold 26px ${SANS}`, '#7a3c10', 'center');
  }
}

function drawParticles(ctx, st) {
  for (const r of st.ripples) {
    ctx.strokeStyle = `rgba(220,248,244,${0.55 * (1 - r.t / 1.4)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.22, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.14, 0, 0, 6.29); ctx.stroke();
  }
  for (const p of st.particles) {
    const a = 1 - p.t / p.life;
    ctx.fillStyle = p.kind === 'spark' ? `rgba(255,214,110,${a})` : `rgba(225,248,252,${a * 0.9})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
}

// ---- HUD ------------------------------------------------------------------
function pill(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,22,36,0.72)'; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 1.2; rr(ctx, x, y, w, h, h / 2); ctx.stroke();
}

function drawHud(ctx, st) {
  if (st.phase === 'title') return;
  // day + clock dial
  pill(ctx, 18, 16, 212, 44);
  const frac = 1 - st.dayLeft / DAY_SECONDS;
  ctx.strokeStyle = 'rgba(255,220,170,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(44, 44, 15, Math.PI, 6.29); ctx.stroke();
  const a = Math.PI + frac * Math.PI;
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath(); ctx.arc(44 + Math.cos(a) * 15, 44 + Math.sin(a) * 15, 5.5, 0, 6.29); ctx.fill();
  text(ctx, `DAY ${st.day}`, 70, 36, `bold 15px ${SANS}`, '#ffe9c4');
  text(ctx, `${clockLabel(st)} · dusk 20:00`, 70, 54, `13px ${SANS}`, '#cfe0ea');
  // purse
  pill(ctx, 242, 16, 168, 44);
  ctx.fillStyle = '#f4c542'; ctx.beginPath(); ctx.arc(268, 38, 11, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#a87818'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(268, 38, 11, 0, 6.29); ctx.stroke();
  text(ctx, 'c', 268, 43, `bold 13px ${SERIF}`, '#7a5410', 'center');
  text(ctx, `${st.coins}`, 288, 37, `bold 19px ${SANS}`, '#fff3d6');
  text(ctx, `creel ${unsoldValue(st)}c unsold`, 288, 54, `12px ${SANS}`, '#cfe0ea');
  // shop button
  const hov = st.mouse.x > 770 && st.mouse.x < 908 && st.mouse.y > 16 && st.mouse.y < 60;
  ctx.fillStyle = hov ? 'rgba(122,84,40,0.95)' : 'rgba(16,22,36,0.72)';
  rr(ctx, 770, 16, 138, 44, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,170,0.5)'; rr(ctx, 770, 16, 138, 44, 22); ctx.stroke();
  text(ctx, '⚖  SHOP  (B)', 839, 44, `bold 15px ${SANS}`, '#ffe9c4', 'center');

  if (st.message && st.msgT > 0 && !['caught', 'shop', 'dayend'].includes(st.phase)) {
    ctx.font = `600 17px ${SANS}`;
    const w = ctx.measureText(st.message).width + 44;
    pill(ctx, SCENE_W / 2 - w / 2, 74, w, 40);
    text(ctx, st.message, SCENE_W / 2, 100, `600 17px ${SANS}`, '#fff3d6', 'center');
  }

  // cast power meter with depth zones
  if (st.phase === 'aim' || st.phase === 'charge') {
    const x = 264; const y = H - 64; const w = 560;
    ctx.fillStyle = 'rgba(16,22,36,0.78)'; rr(ctx, x - 18, y - 34, w + 36, 82, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,170,0.3)'; rr(ctx, x - 18, y - 34, w + 36, 82, 14); ctx.stroke();
    const zones = [[0, 0.38, '#3fa7b8', 'SHALLOWS'], [0.38, 0.72, '#2a7d96', 'REEDBED'], [0.72, 1, '#173f63', 'COLD DEEP']];
    for (const [a, b, c, label] of zones) {
      ctx.fillStyle = c; rr(ctx, x + a * w + 1, y, (b - a) * w - 2, 18, 5); ctx.fill();
      text(ctx, label, x + ((a + b) / 2) * w, y + 36, `bold 11px ${SANS}`, '#cfe0ea', 'center');
    }
    if (st.phase === 'charge') {
      const px = x + st.power * w;
      ctx.fillStyle = '#ffd23e'; rr(ctx, x, y, st.power * w, 18, 5); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath();
      ctx.moveTo(px, y - 8); ctx.lineTo(px - 7, y - 18); ctx.lineTo(px + 7, y - 18); ctx.closePath(); ctx.fill();
      // projected landing ring on the water
      const landX = Math.min(896, Math.max(322, 336 + Math.pow(Math.max(0.06, st.power), 0.92) * 548 + st.trim * 46));
      ctx.strokeStyle = 'rgba(255,210,62,0.9)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(landX, SURFACE_Y + 5, 26 + Math.sin(st.t * 6) * 4, 6.5, 0, 0, 6.29); ctx.stroke();
      text(ctx, 'RELEASE TO CAST', x + w / 2, y - 12, `bold 14px ${SANS}`, '#ffd98c', 'center');
    } else {
      text(ctx, 'HOLD  SPACE / MOUSE  TO CHARGE THE CAST', x + w / 2, y - 12, `bold 14px ${SANS}`, '#ffe9c4', 'center');
    }
  }

  // fight: tension + distance + stamina
  if (st.phase === 'fight' && st.fish) {
    const f = st.fish; const x = 244; const y = H - 78; const w = 560;
    ctx.fillStyle = 'rgba(16,22,36,0.82)'; rr(ctx, x - 18, y - 46, w + 36, 112, 14); ctx.fill();
    ctx.strokeStyle = st.tension > 82 ? 'rgba(255,110,90,0.8)' : 'rgba(255,220,170,0.3)';
    ctx.lineWidth = st.tension > 82 ? 2.4 : 1.2; rr(ctx, x - 18, y - 46, w + 36, 112, 14); ctx.stroke();
    text(ctx, `ON THE LINE — ${f.sp.name.toUpperCase()}${f.tired ? '  ·  TIRING' : ''}`, x, y - 24, `bold 15px ${SANS}`, '#ffe9c4');
    text(ctx, `${f.dist.toFixed(1)} m to the dock`, x + w, y - 24, `bold 15px ${SANS}`, '#cfe0ea', 'right');
    // tension track: green work zone, amber, red snap zone
    const segs = [[0, 0.32, '#3f9e63'], [0.32, 0.68, '#7fb069'], [0.68, 0.85, '#e0a83e'], [0.85, 1, '#d64533']];
    for (const [a, b, c] of segs) { ctx.fillStyle = c; rr(ctx, x + a * w + 1, y - 12, (b - a) * w - 2, 20, 5); ctx.fill(); }
    const tx = x + Math.min(1, st.tension / 100) * w;
    ctx.fillStyle = '#fff'; rr(ctx, tx - 3.4, y - 19, 6.8, 34, 3); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1; rr(ctx, tx - 3.4, y - 19, 6.8, 34, 3); ctx.stroke();
    text(ctx, 'LINE TENSION', x, y + 26, `bold 11px ${SANS}`, '#9fb6c4');
    text(ctx, st.tension > 85 ? 'EASE OFF — IT WILL SNAP!' : st.reeling ? 'REELING…' : 'HOLD TO REEL', x + w, y + 26,
      `bold 12px ${SANS}`, st.tension > 85 ? '#ff9a86' : '#ffd98c', 'right');
    // stamina
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(ctx, x, y + 34, w, 9, 4); ctx.fill();
    ctx.fillStyle = f.tired ? '#e0a83e' : '#5ec8d8'; rr(ctx, x, y + 34, w * Math.max(0, f.stamina), 9, 4); ctx.fill();
    text(ctx, 'FISH STAMINA', x, y + 58, `bold 11px ${SANS}`, '#9fb6c4');
  }

  if (st.phase === 'wait') {
    text(ctx, 'wait for the dive…  strike with SPACE / CLICK', SCENE_W / 2, H - 26, `600 15px ${SANS}`, 'rgba(230,244,248,0.9)', 'center');
  }
  if (st.phase === 'bite') {
    text(ctx, 'STRIKE NOW!', SCENE_W / 2, H - 26, `bold 22px ${SANS}`, '#ffd23e', 'center');
  }
}

// ---- the ledger panel -----------------------------------------------------
function drawLedger(ctx, st) {
  const x = PANEL_X;
  const wood = ctx.createLinearGradient(x, 0, W, 0);
  wood.addColorStop(0, '#2e2015'); wood.addColorStop(0.5, '#3d2b1a'); wood.addColorStop(1, '#2a1d12');
  ctx.fillStyle = wood; ctx.fillRect(x, 0, W - x, H);
  ctx.fillStyle = 'rgba(255,210,150,0.16)'; ctx.fillRect(x, 0, 2.4, H);
  // parchment page
  const px = x + 22; const pw = W - x - 44;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, px + 4, 26, pw, H - 44, 8); ctx.fill();
  const paper = ctx.createLinearGradient(px, 20, px, H - 20);
  paper.addColorStop(0, '#f7ecd2'); paper.addColorStop(1, '#eedcB4');
  ctx.fillStyle = paper; rr(ctx, px, 20, pw, H - 40, 8); ctx.fill();
  ctx.strokeStyle = '#b99a62'; ctx.lineWidth = 1.6; rr(ctx, px, 20, pw, H - 40, 8); ctx.stroke();
  // ruled lines
  ctx.strokeStyle = 'rgba(160,130,90,0.22)'; ctx.lineWidth = 1;
  for (let y = 196; y < H - 150; y += 41) { ctx.beginPath(); ctx.moveTo(px + 14, y); ctx.lineTo(px + pw - 14, y); ctx.stroke(); }

  text(ctx, 'THE LEDGER', px + pw / 2, 62, `bold 27px ${SERIF}`, '#4a3418', 'center');
  text(ctx, `— day ${st.day} · ${clockLabel(st)} —`, px + pw / 2, 86, `italic 15px ${SERIF}`, '#8a6a3e', 'center');
  ctx.strokeStyle = '#b99a62'; ctx.beginPath(); ctx.moveTo(px + 34, 100); ctx.lineTo(px + pw - 34, 100); ctx.stroke();

  // purse / creel / worth, the day's account at a glance
  const rows = [
    ['Purse', `${st.coins} c`],
    ['In the creel', `${unsoldValue(st)} c`],
    ["Day's worth", `${dayWorth(st)} c`],
  ];
  rows.forEach(([label, val], i) => {
    const y = 128 + i * 24;
    const hot = i === 2;
    if (hot) { ctx.fillStyle = 'rgba(180,130,50,0.18)'; rr(ctx, px + 12, y - 17, pw - 24, 23, 5); ctx.fill(); }
    text(ctx, label, px + 20, y, `${hot ? 'bold ' : ''}15px ${SERIF}`, '#5d4423');
    text(ctx, val, px + pw - 20, y, `bold 16px ${SERIF}`, hot ? '#8a5410' : '#4a3418', 'right');
  });

  text(ctx, `CATCHES  ·  ${st.log.length} counted`, px + 20, 222, `bold 13px ${SANS}`, '#8a6a3e');
  const listY = 234; const rowH = 41; const maxRows = 9;
  const shown = st.log.slice(-maxRows);
  if (st.log.length === 0) {
    text(ctx, 'No fish yet today.', px + pw / 2, listY + 44, `italic 16px ${SERIF}`, '#a08155', 'center');
    text(ctx, 'The first cast writes', px + pw / 2, listY + 68, `italic 14px ${SERIF}`, '#b39468', 'center');
    text(ctx, 'the first line.', px + pw / 2, listY + 88, `italic 14px ${SERIF}`, '#b39468', 'center');
  }
  shown.forEach((e, i) => {
    const y = listY + i * rowH;
    const fresh = st.phase === 'caught' && st.lastCatch && e.n === st.lastCatch.n;
    if (fresh) { ctx.fillStyle = 'rgba(255,205,90,0.4)'; rr(ctx, px + 8, y + 2, pw - 16, rowH - 4, 6); ctx.fill(); }
    text(ctx, `${e.n}.`, px + 16, y + 26, `bold 13px ${SERIF}`, '#8a6a3e');
    const isp = speciesById(e.speciesId); drawFish(ctx, isp, px + 64, y + 20, Math.min(48, 64 / isp.shape.len), 1, st.t * 0.6 + i, e.sold ? 0.45 : 1);
    text(ctx, e.name, px + 96, y + 19, `bold 14.5px ${SERIF}`, e.sold ? '#9a8464' : '#41300f');
    text(ctx, `${e.kg.toFixed(2)} kg${' ★'.repeat(e.rarity)}`, px + 96, y + 36, `12px ${SANS}`, '#8a6a3e');
    text(ctx, `${e.value} c`, px + pw - 18, y + 26, `bold 15px ${SERIF}`, e.sold ? '#9a8464' : '#8a5410', 'right');
    if (e.sold) {
      ctx.save(); ctx.translate(px + pw - 92, y + 20); ctx.rotate(-0.16);
      ctx.strokeStyle = 'rgba(160,60,40,0.75)'; ctx.lineWidth = 1.6; rr(ctx, -24, -10, 48, 19, 3); ctx.stroke();
      text(ctx, 'SOLD', 0, 4, `bold 11px ${SANS}`, 'rgba(160,60,40,0.85)', 'center');
      ctx.restore();
    }
  });
  if (st.log.length > maxRows) {
    text(ctx, `…and ${st.log.length - maxRows} earlier lines`, px + pw / 2, listY + maxRows * rowH + 16, `italic 12.5px ${SERIF}`, '#a08155', 'center');
  }

  // tackle + footer hints
  const fy = H - 128;
  ctx.strokeStyle = '#b99a62'; ctx.beginPath(); ctx.moveTo(px + 14, fy - 14); ctx.lineTo(px + pw - 14, fy - 14); ctx.stroke();
  text(ctx, 'TACKLE', px + 20, fy + 4, `bold 12px ${SANS}`, '#8a6a3e');
  UPGRADES.forEach((up, i) => {
    const y = fy + 24 + i * 20;
    text(ctx, up.name, px + 20, y, `13px ${SERIF}`, '#5d4423');
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < st.upgrades[up.id] ? '#c9862e' : 'rgba(150,120,80,0.3)';
      ctx.beginPath(); ctx.arc(px + pw - 66 + p * 20, y - 4, 6, 0, 6.29); ctx.fill();
    }
  });
  text(ctx, 'B shop · M mute · A/D trim cast', px + pw / 2, H - 34, `12px ${SANS}`, '#a08155', 'center');
}

// ---- overlays -------------------------------------------------------------
function dimScene(ctx, a = 0.45) {
  ctx.fillStyle = `rgba(10,16,30,${a})`; ctx.fillRect(0, 0, SCENE_W, H);
}
function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, x + 6, y + 8, w, h, 16); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f9f0d8'); g.addColorStop(1, '#f0dfba');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#b99a62'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(160,130,90,0.5)'; ctx.lineWidth = 1; rr(ctx, x + 9, y + 9, w - 18, h - 18, 12); ctx.stroke();
}

function drawTitle(ctx, st) {
  const g = ctx.createLinearGradient(0, 0, 640, 0);
  g.addColorStop(0, 'rgba(12,18,36,0.58)'); g.addColorStop(1, 'rgba(12,18,36,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 660, H);
  text(ctx, 'DUSKWATER', 56, 138, `bold 76px ${SERIF}`, '#ffe9c4');
  text(ctx, 'L E D G E R', 60, 196, `bold 44px ${SERIF}`, '#f4b95e');
  ctx.strokeStyle = 'rgba(244,185,94,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(60, 216); ctx.lineTo(430, 216); ctx.stroke();
  text(ctx, 'One lake, one lantern, one day to make it pay.', 60, 248, `italic 19px ${SERIF}`, '#e8ddc4');
  text(ctx, 'Cast into the shallows or the cold deep, fight each fish', 60, 282, `16px ${SANS}`, '#cfe0ea');
  text(ctx, 'against the tension meter, and write every catch in the', 60, 304, `16px ${SANS}`, '#cfe0ea');
  text(ctx, 'ledger. Sell at the dock shop before the dusk bell.', 60, 326, `16px ${SANS}`, '#cfe0ea');
  const how = [
    ['HOLD + RELEASE', 'charge & cast — longer reaches deeper, richer water'],
    ['SPACE / CLICK', 'strike the instant the bobber dives'],
    ['HOLD / EASE OFF', 'reel in the green, never linger in the red'],
    ['B', 'dock shop — sell the creel, upgrade your tackle'],
  ];
  how.forEach(([k, v], i) => {
    const y = 376 + i * 40;
    ctx.fillStyle = 'rgba(255,233,196,0.14)'; rr(ctx, 60, y - 24, 168, 32, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,170,0.4)'; rr(ctx, 60, y - 24, 168, 32, 8); ctx.stroke();
    text(ctx, k, 144, y - 3, `bold 13px ${SANS}`, '#ffd98c', 'center');
    text(ctx, v, 244, y - 3, `15px ${SANS}`, '#e8f0f4');
  });
  const pulse = 0.75 + Math.sin(st.t * 3.2) * 0.25;
  ctx.fillStyle = `rgba(244,185,94,${pulse})`; rr(ctx, 60, 566, 400, 56, 28); ctx.fill();
  text(ctx, 'OPEN THE LEDGER  —  SPACE / CLICK', 260, 601, `bold 17px ${SANS}`, '#3a2810', 'center');
  text(ctx, 'Eight species · seeded days · synthesized sound (M to mute)', 60, 656, `13px ${SANS}`, 'rgba(207,224,234,0.8)');
}

function drawCaught(ctx, st) {
  dimScene(ctx, 0.38);
  const c = st.lastCatch; if (!c) return;
  const x = 224; const y = 148; const w = 500; const h = 452;
  const pop = Math.min(1, st.catchT * 3.2);
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(0.92 + pop * 0.08, 0.92 + pop * 0.08); ctx.translate(-(x + w / 2), -(y + h / 2));
  card(ctx, x, y, w, h);
  text(ctx, `CATCH No. ${c.n} — COUNTED IN THE LEDGER`, x + w / 2, y + 48, `bold 14px ${SANS}`, '#8a6a3e', 'center');
  // fish portrait over a water disc
  const disc = ctx.createRadialGradient(x + w / 2, y + 168, 10, x + w / 2, y + 168, 150);
  disc.addColorStop(0, '#3d8b9c'); disc.addColorStop(1, '#14455f');
  ctx.fillStyle = disc; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 168, 196, 96, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,170,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 168, 196, 96, 0, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,240,240,0.35)'; ctx.lineWidth = 2;
  for (const [rx, ry, rw] of [[-110, 52, 44], [70, -58, 56], [120, 40, 34]]) { ctx.beginPath(); ctx.ellipse(x + w / 2 + rx, y + 168 + ry, rw, 7, 0, 0, 6.29); ctx.stroke(); }
  drawFish(ctx, c.sp, x + w / 2, y + 168, Math.min(240, 298 / c.sp.shape.len), 1, st.t * 1.4, 1);
  text(ctx, c.name, x + w / 2, y + 312, `bold 36px ${SERIF}`, '#41300f', 'center');
  text(ctx, c.sp.latin, x + w / 2, y + 338, `italic 16px ${SERIF}`, '#8a6a3e', 'center');
  const stats = [[`${c.kg.toFixed(2)} kg`, 'WEIGHT'], [`${c.value} c`, 'WORTH'], ['★'.repeat(c.rarity) || '—', 'RARITY']];
  stats.forEach(([v, label], i) => {
    const cx = x + w / 2 + (i - 1) * 148;
    ctx.fillStyle = 'rgba(180,130,50,0.16)'; rr(ctx, cx - 64, y + 356, 128, 58, 10); ctx.fill();
    text(ctx, v, cx, y + 388, `bold 22px ${SERIF}`, '#6b4a14', 'center');
    text(ctx, label, cx, y + 406, `bold 10.5px ${SANS}`, '#8a6a3e', 'center');
  });
  text(ctx, `Creel now holds ${unsoldValue(st)} c unsold · SPACE / CLICK to cast again · B to sell`, x + w / 2, y + h - 18, `13.5px ${SANS}`, '#7a5c30', 'center');
  ctx.restore();
}

function upgradeIcon(ctx, id, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#6b4a14'; ctx.fillStyle = '#6b4a14'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (id === 'rod') {
    ctx.beginPath(); ctx.moveTo(-s * 0.7, s * 0.7); ctx.quadraticCurveTo(s * 0.1, -s * 0.5, s * 0.85, -s * 0.75); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(s * 0.85, -s * 0.75); ctx.lineTo(s * 0.85, s * 0.25); ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.85, s * 0.36, 4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(-s * 0.35, s * 0.42, 7, 0, 6.29); ctx.stroke();
  } else if (id === 'lure') {
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.62, s * 0.3, -0.4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.18); ctx.lineTo(-s * 0.9, s * 0.55); ctx.lineTo(-s * 0.28, s * 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f9f0d8'; ctx.beginPath(); ctx.arc(s * 0.34, -s * 0.16, 4, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#6b4a14'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(s * 0.1, s * 0.42, 9, 0.2, 2.8); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.58, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, s * 0.34, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s * 0.4, -s * 0.42); ctx.quadraticCurveTo(s * 1.0, -s * 0.8, s * 1.05, -s * 0.1); ctx.stroke();
  }
  ctx.restore();
}

function drawShop(ctx, st) {
  dimScene(ctx, 0.42);
  const x = 64; const y = 76; const w = 800; const h = 640;
  card(ctx, x, y, w, h);
  text(ctx, "MARTA'S DOCK SHOP", x + 40, y + 58, `bold 34px ${SERIF}`, '#41300f');
  text(ctx, 'She buys every fish in the creel and sells the finest tackle on the lake.', x + 40, y + 86, `italic 15.5px ${SERIF}`, '#8a6a3e');
  // purse chip
  ctx.fillStyle = 'rgba(180,130,50,0.2)'; rr(ctx, x + w - 212, y + 28, 172, 46, 23); ctx.fill();
  ctx.fillStyle = '#f4c542'; ctx.beginPath(); ctx.arc(x + w - 182, y + 51, 12, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#a87818'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + w - 182, y + 51, 12, 0, 6.29); ctx.stroke();
  text(ctx, `${st.coins} coins`, x + w - 160, y + 58, `bold 19px ${SANS}`, '#6b4a14');

  // sell row
  const due = unsoldValue(st); const n = st.log.filter((e) => !e.sold).length;
  const sy = y + 112;
  ctx.fillStyle = due > 0 ? '#2e6b4f' : 'rgba(120,110,90,0.35)'; rr(ctx, x + 40, sy, w - 80, 84, 14); ctx.fill();
  text(ctx, `SELL THE CREEL  —  ${n} fish`, x + 68, sy + 38, `bold 21px ${SANS}`, '#f2f7ee');
  text(ctx, due > 0 ? `Marta weighs them, nods once, and pays in full.` : 'The creel is empty. The lake is waiting.', x + 68, sy + 64, `14.5px ${SANS}`, 'rgba(240,248,240,0.85)');
  text(ctx, due > 0 ? `+ ${due} c` : '0 c', x + w - 150, sy + 52, `bold 30px ${SERIF}`, '#ffe9a8', 'center');
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6; rr(ctx, x + w - 92, sy + 30, 32, 32, 7); ctx.stroke();
  text(ctx, 'S', x + w - 76, sy + 53, `bold 17px ${SANS}`, 'rgba(255,255,255,0.92)', 'center');

  UPGRADES.forEach((up, i) => {
    const cy = sy + 108 + i * 118; const lvl = st.upgrades[up.id];
    const maxed = lvl >= up.costs.length; const cost = maxed ? null : up.costs[lvl];
    const afford = !maxed && st.coins >= cost;
    ctx.fillStyle = 'rgba(255,252,240,0.65)'; rr(ctx, x + 40, cy, w - 80, 102, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(160,130,90,0.55)'; ctx.lineWidth = 1.4; rr(ctx, x + 40, cy, w - 80, 102, 14); ctx.stroke();
    ctx.fillStyle = 'rgba(180,130,50,0.18)'; ctx.beginPath(); ctx.arc(x + 104, cy + 51, 36, 0, 6.29); ctx.fill();
    upgradeIcon(ctx, up.id, x + 104, cy + 51, 30);
    text(ctx, up.name, x + 162, cy + 38, `bold 21px ${SERIF}`, '#41300f');
    text(ctx, up.blurb, x + 162, cy + 64, `14.5px ${SANS}`, '#7a5c30');
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < lvl ? '#c9862e' : 'rgba(150,120,80,0.3)';
      ctx.beginPath(); ctx.arc(x + 172 + p * 26, cy + 84, 8, 0, 6.29); ctx.fill();
      text(ctx, '★', x + 172 + p * 26, cy + 88.5, `10px ${SANS}`, p < lvl ? '#fff3d6' : 'rgba(120,95,60,0.5)', 'center');
    }
    text(ctx, `level ${lvl} / 3`, x + 258, cy + 89, `13px ${SANS}`, '#8a6a3e');
    ctx.fillStyle = maxed ? 'rgba(120,110,90,0.4)' : afford ? '#c9862e' : 'rgba(160,90,60,0.55)';
    rr(ctx, x + w - 216, cy + 24, 150, 54, 12); ctx.fill();
    text(ctx, maxed ? 'FINEST MADE' : `${cost} c`, x + w - 141, cy + 50, `bold ${maxed ? 15 : 21}px ${SANS}`, '#fff8e8', 'center');
    text(ctx, maxed ? '★ ★ ★' : `press ${i + 1}`, x + w - 141, cy + 70, `12.5px ${SANS}`, 'rgba(255,248,232,0.9)', 'center');
  });

  if (st.shopNote) text(ctx, st.shopNote, x + w / 2, y + h - 52, `600 16px ${SANS}`, '#2e6b4f', 'center');
  text(ctx, `Day's worth so far: ${dayWorth(st)} c  ·  S sell · 1–3 buy · B / ESC back to the dock`, x + w / 2, y + h - 22, `14px ${SANS}`, '#8a6a3e', 'center');
}

function drawDayEnd(ctx, st) {
  dimScene(ctx, 0.5);
  const x = 214; const y = 120; const w = 520; const h = 540;
  card(ctx, x, y, w, h);
  text(ctx, 'THE DUSK BELL', x + w / 2, y + 62, `bold 38px ${SERIF}`, '#41300f', 'center');
  text(ctx, `Day ${st.day} is written and closed.`, x + w / 2, y + 92, `italic 16px ${SERIF}`, '#8a6a3e', 'center');
  const sold = st.log.filter((e) => e.sold).length;
  const best = st.log.reduce((a, e) => (e.kg > (a?.kg ?? 0) ? e : a), null);
  const lines = [
    ['Fish counted in the ledger', `${st.log.length}`],
    ['Sold to Marta', `${sold}`],
    ['Still in the creel', `${st.log.length - sold}  (${unsoldValue(st)} c)`],
    ['Heaviest catch', best ? `${best.name}, ${best.kg.toFixed(2)} kg` : '—'],
    ['Purse', `${st.coins} c`],
  ];
  lines.forEach(([label, val], i) => {
    const ly = y + 150 + i * 42;
    text(ctx, label, x + 52, ly, `16px ${SERIF}`, '#5d4423');
    text(ctx, val, x + w - 52, ly, `bold 16.5px ${SERIF}`, '#41300f', 'right');
    ctx.strokeStyle = 'rgba(160,130,90,0.3)';
    ctx.beginPath(); ctx.moveTo(x + 52, ly + 12); ctx.lineTo(x + w - 52, ly + 12); ctx.stroke();
  });
  ctx.fillStyle = 'rgba(180,130,50,0.22)'; rr(ctx, x + 52, y + 372, w - 104, 74, 14); ctx.fill();
  text(ctx, "THE DAY WAS WORTH", x + w / 2, y + 400, `bold 13px ${SANS}`, '#8a6a3e', 'center');
  text(ctx, `${dayWorth(st)} coins`, x + w / 2, y + 434, `bold 36px ${SERIF}`, '#8a5410', 'center');
  const pulse = 0.8 + Math.sin(st.t * 3.2) * 0.2;
  ctx.fillStyle = `rgba(46,107,79,${pulse})`; rr(ctx, x + 110, y + h - 72, w - 220, 50, 25); ctx.fill();
  text(ctx, `BEGIN DAY ${st.day + 1}  —  SPACE`, x + w / 2, y + h - 40, `bold 16px ${SANS}`, '#f2f7ee', 'center');
}

// ---- frame ----------------------------------------------------------------
export function draw(ctx, st) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, st);
  drawWater(ctx, st);
  // ambient fish, deeper ones dimmer
  for (const f of st.ambient) {
    drawFish(ctx, f.sp, f.x, f.y + Math.sin(f.phase) * 6, 92 * f.scale, f.dir, st.t + f.phase, 0.34 + f.depth * 0.5);
  }
  drawReeds(ctx, st);
  // the fish nosing toward the bobber while you wait
  if ((st.phase === 'wait' || st.phase === 'bite') && st.pending) {
    const p = st.pending;
    const fromX = st.bobber.x + 190; const toX = st.bobber.x + 26;
    const fx = lerp(fromX, toX, Math.pow(st.approach, 1.4));
    const fy = SURFACE_Y + 58 + p.zone * 70 - st.approach * 22 + Math.sin(st.t * 3) * 5;
    drawFish(ctx, p.sp, fx, fy, 120 + p.skew * 60, -1, st.t * 1.6, 0.55 + st.approach * 0.45);
  }
  // the hooked fish, thrashing on the line
  if (st.phase === 'fight' && st.fish) {
    const f = st.fish;
    const thrash = Math.sin(st.t * (f.surging > 0 ? 16 : 9)) * 0.14;
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(thrash); ctx.translate(-f.x, -f.y);
    drawFish(ctx, f.sp, f.x, f.y, 150 + f.skew * 90, -1, st.t * 2.2, 1);
    ctx.restore();
    if (f.surging > 0 && Math.random() < 0.5) {
      ctx.strokeStyle = 'rgba(220,248,244,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(f.x, SURFACE_Y + 4, 34 + Math.random() * 22, 7, 0, 0, 6.29); ctx.stroke();
    }
  }
  drawDock(ctx, st);
  const tip = drawAngler(ctx, st);
  drawLineAndBobber(ctx, st, tip);
  drawParticles(ctx, st);
  // soft vignette over the scene
  const vg = ctx.createRadialGradient(SCENE_W / 2, H / 2, H * 0.42, SCENE_W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(8,12,26,0)'); vg.addColorStop(1, 'rgba(8,12,26,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, SCENE_W, H);

  drawHud(ctx, st);
  drawLedger(ctx, st);
  if (st.phase === 'title') drawTitle(ctx, st);
  if (st.phase === 'caught') drawCaught(ctx, st);
  if (st.phase === 'shop') drawShop(ctx, st);
  if (st.phase === 'dayend') drawDayEnd(ctx, st);
}
