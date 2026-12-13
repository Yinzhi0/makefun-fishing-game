// Screenshot scenes (?shot=cover|play|catch|shop&seed=7). Each one puts the
// real game into a genuine mid-day state — a ledger with counted catches, a
// fish on the line, the shop open — then freezes the clock so the frame is
// deterministic. Nothing here is a mock-up: the same state could be reached
// by playing, it is simply dealt from the seed.
import { DAY_SECONDS } from './config.js';
import { speciesById } from './world.js';

function entry(st, id, kg, value, sold) {
  const sp = speciesById(id);
  st.log.push({ speciesId: id, name: sp.name, kg, value, sold, n: st.log.length + 1, rarity: sp.rarity });
  st.totalCaught += 1;
}

function seedLedger(st) {
  entry(st, 'perch', 1.12, 44, true);
  entry(st, 'trout', 1.86, 112, true);
  entry(st, 'minnow', 0.24, 7, true);
  entry(st, 'koi', 2.64, 228, false);
  entry(st, 'pike', 3.41, 262, false);
  entry(st, 'trout', 2.37, 158, false);
  st.coins = 188;
  st.upgrades = { rod: 1, lure: 1, line: 0 };
  st.bestKg = 3.41;
}

export function applyShot(st, name) {
  st.frozen = true;
  st.t = 12.4; // a fixed, flattering moment for sun, water and fish
  if (name === 'cover') {
    st.phase = 'title';
    st.dayLeft = DAY_SECONDS * 0.72;
    seedLedger(st);
    // a Moon Koi leaping clear of the water beside the dock
    st.ambient[3].x = 560; st.ambient[3].y = 302; st.ambient[3].dir = -1; st.ambient[3].scale = 1.25;
    return true;
  }
  if (name === 'play') {
    seedLedger(st);
    st.phase = 'fight';
    st.dayLeft = DAY_SECONDS * 0.46;
    const sp = speciesById('pike');
    st.fish = {
      sp, kg: 4.6, value: 372, zone: 2, skew: 0.62, dist: 11.4, maxDist: 24,
      stamina: 0.58, surgeT: 2, surging: 0.8, x: 596, y: 512, phase: 1.2, dir: -1, tired: false,
    };
    st.tension = 71; st.reeling = true; st.rodBend = 0.9;
    st.bobber.x = 596; st.message = 'It surges for the deep — hold your nerve!'; st.msgT = 9;
    return true;
  }
  if (name === 'catch') {
    seedLedger(st);
    const sp = speciesById('sturgeon');
    entry(st, 'sturgeon', 7.84, 941, false);
    st.lastCatch = { speciesId: 'sturgeon', name: sp.name, kg: 7.84, value: 941, sold: false, n: st.log.length, rarity: sp.rarity, sp, skew: 0.44 };
    st.phase = 'caught'; st.catchT = 1; st.dayLeft = DAY_SECONDS * 0.34;
    return true;
  }
  if (name === 'shop') {
    seedLedger(st);
    entry(st, 'catfish', 5.92, 402, false);
    st.coins = 264;
    st.phase = 'shop'; st.returnPhase = 'aim';
    st.dayLeft = DAY_SECONDS * 0.28;
    st.shopNote = 'Marta is eyeing that catfish…';
    return true;
  }
  return false;
}
