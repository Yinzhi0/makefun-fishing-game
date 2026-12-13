// Duskwater Ledger — species, state and the rules of the day.
//
// You keep the ledger at a lantern-lit lake dock. Cast short for the sunlit
// shallows or long for the cold deep, strike when the bobber dives, then work
// the reel against the tension meter: hold to gain line, ease off before the
// strain snaps it. Every catch is written into the ledger with its weight and
// worth; sell the day's fish at the dock shop and spend the coins on tackle
// before the dusk bell ends the day.
import { BITE_WINDOW, DAY_SECONDS, ROD_TIP, SCENE_W, SURFACE_Y, UPGRADES, ZONES } from './config.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

// Eight species, each with its own silhouette, palette and temperament.
// zone: how likely it is in [shallows, reedbed, deep]. strength drives the
// fight; value is coins per kilogram before the size bonus.
export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', latin: 'Vitrum parvus', zone: [10, 4, 0], kg: [0.08, 0.4], value: 16, strength: 0.12, rarity: 0,
    shape: { len: 0.62, h: 0.3, tail: 'fork', pattern: 'plain', snout: 0.5 },
    colors: { top: '#7fb6c9', mid: '#cfe9ef', belly: '#f4fbfa', fin: '#a8d4de', accent: '#3d7d94' } },
  { id: 'perch', name: 'Sunperch', latin: 'Solcauda aurata', zone: [9, 6, 1], kg: [0.3, 1.6], value: 22, strength: 0.3, rarity: 0,
    shape: { len: 0.85, h: 0.52, tail: 'fan', pattern: 'bands', snout: 0.55 },
    colors: { top: '#c96a1e', mid: '#f0a832', belly: '#ffe3a1', fin: '#d97c26', accent: '#7a3c10' } },
  { id: 'trout', name: 'Ember Trout', latin: 'Salmo favilla', zone: [4, 9, 3], kg: [0.6, 3.2], value: 34, strength: 0.48, rarity: 1,
    shape: { len: 1.05, h: 0.4, tail: 'fork', pattern: 'spots', snout: 0.7 },
    colors: { top: '#4c5e46', mid: '#8a9a6b', belly: '#f2d8b0', fin: '#b4552d', accent: '#33241a' } },
  { id: 'koi', name: 'Moon Koi', latin: 'Cyprinus lunae', zone: [2, 7, 4], kg: [0.8, 4.5], value: 48, strength: 0.44, rarity: 2,
    shape: { len: 1.0, h: 0.46, tail: 'fan', pattern: 'patches', snout: 0.45 },
    colors: { top: '#e8e2d4', mid: '#f6f1e4', belly: '#fffaf0', fin: '#e5d9c2', accent: '#c73e2e' } },
  { id: 'pike', name: 'Bramble Pike', latin: 'Esox vepres', zone: [1, 7, 6], kg: [1.2, 6.5], value: 44, strength: 0.72, rarity: 2,
    shape: { len: 1.45, h: 0.3, tail: 'fork', pattern: 'spots', snout: 1.0 },
    colors: { top: '#2e4a34', mid: '#55794f', belly: '#d9e2b8', fin: '#3c5c40', accent: '#e8e4b0' } },
  { id: 'catfish', name: 'Velvet Catfish', latin: 'Silurus velutinus', zone: [0, 4, 8], kg: [1.5, 9.0], value: 38, strength: 0.82, rarity: 2,
    shape: { len: 1.25, h: 0.42, tail: 'round', pattern: 'plain', snout: 0.4, whiskers: true },
    colors: { top: '#33304d', mid: '#5a5578', belly: '#b9b3cf', fin: '#454168', accent: '#221f38' } },
  { id: 'sturgeon', name: 'Gilded Sturgeon', latin: 'Acipenser aureus', zone: [0, 1, 7], kg: [3.0, 14.0], value: 62, strength: 0.95, rarity: 3,
    shape: { len: 1.6, h: 0.34, tail: 'shark', pattern: 'ridges', snout: 0.9 },
    colors: { top: '#6b5a2e', mid: '#a98c46', belly: '#e6d49a', fin: '#7d6836', accent: '#f4e2a0' } },
  { id: 'lantern', name: 'Abyss Lanternfish', latin: 'Photichthys abyssi', zone: [0, 0, 5], kg: [0.4, 2.4], value: 140, strength: 0.62, rarity: 4,
    shape: { len: 0.8, h: 0.5, tail: 'fan', pattern: 'glow', snout: 0.35, lure: true },
    colors: { top: '#141c3d', mid: '#27356b', belly: '#5d74b8', fin: '#1d2952', accent: '#8ff5e2' } },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

export function zoneFor(dist01) {
  return ZONES.findIndex((z) => dist01 <= z.maxDist);
}

function makeAmbient(rng) {
  const fish = [];
  const pool = ['minnow', 'perch', 'trout', 'koi', 'pike', 'catfish', 'lantern', 'minnow', 'perch', 'trout'];
  for (let i = 0; i < 11; i++) {
    const sp = speciesById(pool[i % pool.length]);
    const deep = sp.zone[2] > sp.zone[0];
    fish.push({
      sp, x: rng.range(300, 900), y: deep ? rng.range(560, 720) : rng.range(370, 560),
      dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(9, 26), phase: rng.range(0, 6.28),
      scale: rng.range(0.55, 1.0), depth: rng.range(0.35, 1),
    });
  }
  return fish;
}

export function newGame(seed) {
  const rng = makeRng(seed);
  const st = {
    seed, rng, t: 0, phase: 'title', returnPhase: 'aim',
    day: 1, dayLeft: DAY_SECONDS, coins: 25, log: [], totalCaught: 0, bestKg: 0,
    upgrades: { rod: 0, lure: 0, line: 0 },
    power: 0, charging: false, trim: 0, mouse: { x: 640, y: 300 },
    bobber: { x: ROD_TIP.x, y: ROD_TIP.y + 26, vx: 0, vy: 0, landX: 640, dist01: 0.5 },
    castT: 0, waitT: 0, biteAt: 3, biteT: 0, pending: null, approach: 0,
    fish: null, tension: 0, strainT: 0, reeling: false, reelClickT: 0,
    message: '', msgT: 0, lastCatch: null, catchT: 0, shopSel: 0, shopNote: '',
    particles: [], ripples: [], bubbles: [], ambient: makeAmbient(rng),
    frozen: false, pendingDayEnd: false, rodBend: 0, splashT: 0, soldFlash: 0,
  };
  for (let i = 0; i < 46; i++) {
    st.bubbles.push({ x: rng.range(250, 920), y: rng.range(SURFACE_Y + 20, 790), r: rng.range(1, 3.4), s: rng.range(7, 22), wob: rng.range(0, 6.28) });
  }
  return st;
}

export function unsoldValue(st) {
  return st.log.filter((e) => !e.sold).reduce((a, e) => a + e.value, 0);
}
export function dayWorth(st) { return st.coins + unsoldValue(st); }
export function clockLabel(st) {
  const frac = 1 - st.dayLeft / DAY_SECONDS; // 06:00 -> 20:00
  const mins = 360 + frac * 840;
  const h = Math.floor(mins / 60); const m = Math.floor(mins % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function say(st, text, secs = 2.6) { st.message = text; st.msgT = secs; }

export function splash(st, x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    const a = st.rng.range(-2.4, -0.7); const v = st.rng.range(40, 150) * power;
    st.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 340, life: st.rng.range(0.35, 0.8), t: 0, r: st.rng.range(1.2, 3), kind: 'drop' });
  }
  st.ripples.push({ x, y: SURFACE_Y + 3, r: 6, max: 46 * power + 20, t: 0 });
}

function sparkle(st, x, y, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = st.rng.range(0, 6.28); const v = st.rng.range(20, 120);
    st.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 60, life: st.rng.range(0.5, 1.1), t: 0, r: st.rng.range(1.4, 3.2), kind: 'spark' });
  }
}

function rollFish(st, dist01) {
  const zone = zoneFor(dist01);
  const lure = st.upgrades.lure;
  let total = 0;
  const weights = SPECIES.map((sp) => {
    let w = sp.zone[zone];
    if (w > 0) w *= 1 + lure * 0.55 * sp.rarity; // firefly lure tempts rare fish
    total += w; return w;
  });
  let roll = st.rng.next() * total; let sp = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) { sp = SPECIES[i]; break; } }
  // Weight skews small; the rare lunker is what the ledger brags about.
  const skew = Math.pow(st.rng.next(), 1.6);
  const kg = sp.kg[0] + skew * (sp.kg[1] - sp.kg[0]);
  const sizeBonus = 1 + skew * 0.9;
  const value = Math.max(2, Math.round(kg * sp.value * sizeBonus));
  return { sp, kg, value, zone, skew };
}

export function startDay(st, keepTackle = true) {
  st.dayLeft = DAY_SECONDS; st.log = []; st.pendingDayEnd = false;
  st.fish = null; st.pending = null; st.tension = 0; st.power = 0;
  if (!keepTackle) { st.coins = 25; st.upgrades = { rod: 0, lure: 0, line: 0 }; st.totalCaught = 0; st.bestKg = 0; st.day = 1; }
  st.phase = 'aim';
  say(st, `Day ${st.day} — the ledger opens. Cast when ready.`, 3.2);
}

// ---- player actions -------------------------------------------------------

export function primaryDown(st) {
  if (st.frozen) return;
  switch (st.phase) {
    case 'title': startDay(st, false); break;
    case 'aim': st.phase = 'charge'; st.charging = true; st.power = 0; break;
    case 'wait': // struck too soon: haul the empty hook back in
      say(st, 'Too soon — nothing but ripples.'); st.phase = 'aim'; st.pending = null;
      splash(st, st.bobber.x, SURFACE_Y, 8, 0.6); break;
    case 'bite': hookFish(st); break;
    case 'fight': st.reeling = true; break;
    case 'caught': dismissCatch(st); break;
    case 'dayend': st.day += 1; startDay(st, true); break;
    default: break;
  }
}

export function primaryUp(st) {
  if (st.frozen) return;
  if (st.phase === 'charge') releaseCast(st);
  if (st.phase === 'fight') st.reeling = false;
}

function releaseCast(st) {
  const p = Math.max(0.06, st.power);
  const landX = 336 + Math.pow(p, 0.92) * 548 + st.trim * 46;
  st.bobber.landX = Math.min(896, Math.max(322, landX));
  st.bobber.dist01 = (st.bobber.landX - 336) / 548;
  st.bobber.x = ROD_TIP.x; st.bobber.y = ROD_TIP.y;
  const flight = 0.85 + p * 0.55;
  st.bobber.vx = (st.bobber.landX - ROD_TIP.x) / flight;
  st.bobber.vy = (SURFACE_Y - ROD_TIP.y - 0.5 * 620 * flight * flight) / flight;
  st.castT = flight; st.phase = 'cast'; st.charging = false;
  sfx.cast();
}

function landBobber(st) {
  st.bobber.x = st.bobber.landX; st.bobber.y = SURFACE_Y + 2;
  st.pending = rollFish(st, st.bobber.dist01);
  const lure = st.upgrades.lure;
  st.biteAt = st.rng.range(2.2, 5.2) * (1 - lure * 0.16);
  st.waitT = 0; st.approach = 0; st.phase = 'wait';
  splash(st, st.bobber.x, SURFACE_Y, 18, 0.9); sfx.splash();
  say(st, `${ZONES[st.pending.zone].name} — watch the bobber…`, 2.2);
}

function hookFish(st) {
  const p = st.pending; if (!p) { st.phase = 'aim'; return; }
  const dist = 7 + st.bobber.dist01 * 20;
  st.fish = {
    ...p, dist, maxDist: dist, stamina: 1, surgeT: st.rng.range(1.2, 2.6), surging: 0,
    x: st.bobber.x, y: SURFACE_Y + 90 + p.zone * 90, phase: st.rng.range(0, 6.28),
    dir: -1, tired: false,
  };
  st.pending = null; st.tension = 30; st.strainT = 0; st.phase = 'fight';
  splash(st, st.bobber.x, SURFACE_Y, 30, 1.4); sfx.hook(); sfx.splash(true);
  say(st, 'Hooked! Hold to reel — ease off in the red!', 2.4);
}

function landCatch(st) {
  const f = st.fish;
  const entry = {
    speciesId: f.sp.id, name: f.sp.name, kg: f.kg, value: f.value,
    sold: false, n: st.totalCaught + 1, rarity: f.sp.rarity,
  };
  st.log.push(entry); st.totalCaught += 1;
  st.bestKg = Math.max(st.bestKg, f.kg);
  st.lastCatch = { ...entry, sp: f.sp, skew: f.skew };
  st.fish = null; st.tension = 0; st.catchT = 0; st.phase = 'caught';
  splash(st, 300, SURFACE_Y, 34, 1.5); sparkle(st, 330, 250, 26);
  sfx.splash(true); sfx.caught();
}

function dismissCatch(st) {
  if (st.pendingDayEnd || st.dayLeft <= 0) { endDay(st); return; }
  st.phase = 'aim'; st.power = 0;
  say(st, 'Written in the ledger. Cast again, or B for the shop.', 2.4);
}

function endDay(st) {
  st.phase = 'dayend'; st.fish = null; st.pending = null; sfx.bell();
}

export function openShop(st) {
  if (!['aim', 'caught', 'dayend'].includes(st.phase)) return;
  st.returnPhase = st.phase === 'caught' ? 'aim' : st.phase;
  st.phase = 'shop'; st.shopNote = '';
}
export function closeShop(st) {
  st.phase = st.pendingDayEnd ? 'dayend' : st.returnPhase;
  if (st.phase === 'dayend') endDay(st);
}

export function sellAll(st) {
  const due = unsoldValue(st);
  if (due <= 0) { st.shopNote = 'Nothing unsold in the creel.'; sfx.denied(); return 0; }
  for (const e of st.log) e.sold = true;
  st.coins += due; st.soldFlash = 1.2;
  st.shopNote = `Sold the creel for ${due} coins.`;
  sfx.coin(); sparkle(st, 760, 300, 18);
  return due;
}

export function buyUpgrade(st, i) {
  const up = UPGRADES[i]; const lvl = st.upgrades[up.id];
  if (lvl >= up.costs.length) { st.shopNote = `${up.name} is already the finest made.`; sfx.denied(); return false; }
  const cost = up.costs[lvl];
  if (st.coins < cost) { st.shopNote = `Need ${cost} coins — sell fish first (S).`; sfx.denied(); return false; }
  st.coins -= cost; st.upgrades[up.id] += 1;
  st.shopNote = `${up.name} improved to level ${lvl + 1}.`;
  sfx.buy(); return true;
}

export function keyAction(st, key) {
  if (st.frozen) return;
  const k = key.toLowerCase();
  if (k === 'b' && st.phase !== 'shop') openShop(st);
  else if ((k === 'b' || k === 'escape') && st.phase === 'shop') closeShop(st);
  else if (k === 's' && st.phase === 'shop') sellAll(st);
  else if (['1', '2', '3'].includes(k) && st.phase === 'shop') buyUpgrade(st, Number(k) - 1);
  else if (k === 'arrowleft' || k === 'a') st.trim = Math.max(-1, st.trim - 0.2);
  else if (k === 'arrowright' || k === 'd') st.trim = Math.min(1, st.trim + 0.2);
  else if (k === 'r' && (st.phase === 'dayend' || st.phase === 'title')) { st.day += st.phase === 'dayend' ? 1 : 0; startDay(st, st.phase === 'dayend'); }
}

// ---- simulation -----------------------------------------------------------

export function update(st, dt) {
  st.t += dt;
  if (st.msgT > 0) st.msgT -= dt;
  if (st.soldFlash > 0) st.soldFlash -= dt;

  // Ambient life always swims, even behind the title and shop.
  for (const f of st.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > SCENE_W - 30) f.dir = -1;
    if (f.x < 270) f.dir = 1;
    f.phase += dt * (2 + f.speed * 0.06);
  }
  for (const b of st.bubbles) {
    b.y -= b.s * dt; b.wob += dt * 2;
    if (b.y < SURFACE_Y + 8) { b.y = 792; b.x = 250 + ((b.x * 37) % 670); }
  }
  st.particles = st.particles.filter((p) => (p.t += dt) < p.life);
  for (const p of st.particles) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  st.ripples = st.ripples.filter((r) => (r.t += dt) < 1.4);
  for (const r of st.ripples) r.r += (r.max - r.r) * dt * 2.2;

  const rodTarget = st.phase === 'fight' ? 0.35 + st.tension / 130
    : st.phase === 'charge' ? -0.25 - st.power * 0.3
    : st.phase === 'bite' ? 0.55 : 0.06;
  st.rodBend += (rodTarget - st.rodBend) * Math.min(1, dt * 7);

  const clockRuns = ['aim', 'charge', 'cast', 'wait', 'bite', 'fight'].includes(st.phase);
  if (clockRuns && st.dayLeft > 0) {
    st.dayLeft = Math.max(0, st.dayLeft - dt);
    if (st.dayLeft === 0) {
      if (['fight', 'bite'].includes(st.phase)) { st.pendingDayEnd = true; say(st, 'The dusk bell — land this one!', 3); }
      else endDay(st);
    }
  }

  switch (st.phase) {
    case 'charge':
      st.power = Math.min(1, st.power + dt / 1.15);
      break;
    case 'cast': {
      st.bobber.vy += 620 * dt;
      st.bobber.x += st.bobber.vx * dt; st.bobber.y += st.bobber.vy * dt;
      st.castT -= dt;
      if (st.castT <= 0 || st.bobber.y >= SURFACE_Y) landBobber(st);
      break;
    }
    case 'wait': {
      st.waitT += dt;
      st.approach = Math.min(1, st.waitT / st.biteAt);
      st.bobber.y = SURFACE_Y + 2 + Math.sin(st.t * 2.4) * 2.2;
      if (st.waitT >= st.biteAt) {
        st.phase = 'bite'; st.biteT = BITE_WINDOW;
        splash(st, st.bobber.x, SURFACE_Y, 12, 0.8); sfx.bite();
      }
      break;
    }
    case 'bite': {
      st.biteT -= dt;
      st.bobber.y = SURFACE_Y + 16 + Math.sin(st.t * 26) * 3;
      if (st.biteT <= 0) {
        say(st, 'It slipped the hook… cast again.');
        st.pending = null; st.phase = st.pendingDayEnd ? 'dayend' : 'aim';
        if (st.phase === 'dayend') endDay(st);
        splash(st, st.bobber.x, SURFACE_Y, 10, 0.7);
      }
      break;
    }
    case 'fight': updateFight(st, dt); break;
    case 'caught': st.catchT += dt; break;
    default: break;
  }
}

function updateFight(st, dt) {
  const f = st.fish; if (!f) { st.phase = 'aim'; return; }
  f.phase += dt * (f.surging > 0 ? 13 : 8);
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    f.surging = st.rng.range(0.7, 1.5);
    f.surgeT = st.rng.range(1.6, 3.4) * (f.tired ? 1.7 : 1);
    splash(st, f.x, SURFACE_Y, 8, 0.7);
  }
  if (f.surging > 0) f.surging -= dt;
  const strength = f.sp.strength * (0.55 + f.skew * 0.7) * (f.tired ? 0.45 : 1);
  const surge = f.surging > 0 ? 1 : 0;

  if (st.reeling) {
    const reelRate = (3.9 + st.upgrades.line * 1.1) * (1 - strength * 0.3);
    f.dist -= reelRate * dt;
    const strainRate = (13 + strength * 30 + surge * 30) / (1 + st.upgrades.rod * 0.5);
    st.tension += strainRate * dt;
    if (st.tension > 32 && st.tension < 92) f.stamina -= dt * (0.11 + strength * 0.05);
    st.reelClickT -= dt;
    if (st.reelClickT <= 0) { sfx.reel(); st.reelClickT = 0.09; }
  } else {
    st.tension -= 36 * dt;
    f.dist += (0.45 + strength * 1.5 + surge * 2.6) * dt;
  }
  if (f.stamina <= 0 && !f.tired) { f.tired = true; say(st, 'It is tiring — bring it in!', 2); }
  st.tension = Math.max(0, Math.min(112, st.tension));

  if (st.tension >= 100) {
    st.strainT += dt;
    if (Math.random() < dt * 6) sfx.strain();
    if (st.strainT > 0.55) {
      say(st, 'The line snapped! Ease off in the red next time.', 3);
      sfx.snap(); splash(st, f.x, SURFACE_Y, 26, 1.3);
      st.fish = null; st.tension = 0; st.reeling = false;
      st.phase = st.pendingDayEnd ? 'dayend' : 'aim';
      if (st.phase === 'dayend') endDay(st);
      return;
    }
  } else st.strainT = Math.max(0, st.strainT - dt * 2);

  if (f.dist > 40) {
    say(st, 'It ran to the deep and was gone.', 3);
    st.fish = null; st.tension = 0; st.reeling = false; st.phase = 'aim';
    return;
  }
  // The fish's place in the scene follows its remaining distance.
  const frac = Math.max(0, Math.min(1, f.dist / 30));
  f.x = 318 + frac * 540;
  const depthY = SURFACE_Y + 96 + f.zone * 96;
  f.y = depthY + Math.sin(st.t * 1.7 + f.phase * 0.3) * 26 - (1 - frac) * 40;
  if (f.y < SURFACE_Y + 46) f.y = SURFACE_Y + 46;

  if (f.dist <= 1.1) { st.reeling = false; landCatch(st); }
}
