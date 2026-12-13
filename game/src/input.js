// Keyboard + mouse, translated into game actions. Space and the mouse button
// are the same "primary" control (charge / strike / reel); B opens the shop,
// S sells, 1-3 buy, A/D trim the cast, M mutes.
import { H, W } from './config.js';
import { isMuted, setMuted } from './audio.js';
import { keyAction, openShop, primaryDown, primaryUp, sellAll, buyUpgrade, closeShop } from './world.js';

export function attachInput(canvas, st, statusEl) {
  const toGame = (ev) => {
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / W, r.height / H);
    const ox = (r.width - W * scale) / 2; const oy = (r.height - H * scale) / 2;
    return { x: (ev.clientX - r.left - ox) / scale, y: (ev.clientY - r.top - oy) / scale };
  };
  const announce = () => { if (statusEl) statusEl.textContent = st.message || st.phase; };

  canvas.addEventListener('pointermove', (ev) => { st.mouse = toGame(ev); });
  canvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault(); canvas.focus();
    const p = toGame(ev); st.mouse = p;
    // clicks on chrome first: shop button, then shop rows
    if (st.phase !== 'shop' && st.phase !== 'title' && p.x > 770 && p.x < 908 && p.y > 16 && p.y < 60) {
      openShop(st); announce(); return;
    }
    if (st.phase === 'shop') {
      if (p.x > 104 && p.x < 824 && p.y > 188 && p.y < 272) sellAll(st);
      for (let i = 0; i < 3; i++) {
        const cy = 296 + i * 118;
        if (p.x > 104 && p.x < 824 && p.y > cy && p.y < cy + 102) buyUpgrade(st, i);
      }
      announce(); return;
    }
    primaryDown(st); announce();
  });
  window.addEventListener('pointerup', () => { primaryUp(st); announce(); });

  let spaceHeld = false;
  window.addEventListener('keydown', (ev) => {
    const k = ev.key;
    if (k === ' ' || k === 'Spacebar') {
      ev.preventDefault();
      if (!spaceHeld && !ev.repeat) { spaceHeld = true; primaryDown(st); announce(); }
      return;
    }
    if (k.toLowerCase() === 'm') { setMuted(!isMuted()); st.message = isMuted() ? 'Sound off.' : 'Sound on.'; st.msgT = 1.6; return; }
    if (k === 'Enter' && ['title', 'caught', 'dayend'].includes(st.phase)) { primaryDown(st); announce(); return; }
    keyAction(st, k); announce();
  });
  window.addEventListener('keyup', (ev) => {
    if (ev.key === ' ' || ev.key === 'Spacebar') { spaceHeld = false; primaryUp(st); announce(); }
  });
  return { closeShop };
}
