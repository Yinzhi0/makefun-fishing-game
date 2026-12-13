// Duskwater Ledger — entry point. Sizes the canvas (letterboxed, device-pixel
// aware), deals a seeded day, wires input, and runs the frame loop. A
// ?shot=cover|play|catch|shop query freezes a dealt scene for screenshots.
import { H, W } from './config.js';
import { seedFromUrl } from './random.js';
import { newGame, update } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const st = newGame(seedFromUrl());
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(st, shot);
attachInput(canvas, st, statusEl);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!st.frozen) update(st, dt);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#10182b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  draw(ctx, st);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
