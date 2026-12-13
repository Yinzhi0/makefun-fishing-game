// Duskwater Ledger — layout and tuning constants. The whole game is drawn on one
// 1280x800 logical canvas, letterboxed to the window; all coordinates below live
// in that space so mouse hits and screenshots are identical at any window size.
export const W = 1280;
export const H = 800;

// The lake scene occupies the left of the canvas; the ledger (catch log, purse,
// shop hints) is a permanent panel on the right, so a catch is always visibly
// counted the moment it lands.
export const SCENE_W = 928;
export const PANEL_X = 928;
export const SURFACE_Y = 318; // waterline
export const DOCK_X = 168; // where the angler stands
export const ROD_TIP = { x: 322, y: 176 }; // resting rod tip, line starts here

export const DAY_SECONDS = 210; // one fishing day, dawn bell to dusk bell
export const BITE_WINDOW = 0.85; // seconds to strike once the bobber dives

// Depth zones by cast distance: a short cast fishes the sunlit shallows, a full
// cast reaches the cold deep where the valuable, stubborn fish live.
export const ZONES = [
  { id: 'shallows', name: 'Sunlit Shallows', maxDist: 0.38 },
  { id: 'reedbed', name: 'Reedbed Shelf', maxDist: 0.72 },
  { id: 'deep', name: 'The Cold Deep', maxDist: 1.01 },
];

export const UPGRADES = [
  {
    id: 'rod', name: 'Split-Cane Rod', icon: 'rod',
    blurb: 'A forgiving blank: the line tolerates far more strain.',
    costs: [90, 220, 420],
  },
  {
    id: 'lure', name: 'Firefly Lure', icon: 'lure',
    blurb: 'Fish find it sooner, and rarer fish come to look.',
    costs: [80, 190, 380],
  },
  {
    id: 'line', name: 'Braided Line', icon: 'line',
    blurb: 'Reel faster against a running fish.',
    costs: [70, 170, 340],
  },
];
