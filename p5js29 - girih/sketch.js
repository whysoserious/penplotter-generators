////////////////////////////////////////////////////////////////////////////////////////
// Girih — star patterns laid by Hankin's method on tilings, periodic and aperiodic
//
// Every tile of a tiling sends two rays inwards from the middle of each of its edges, at
// one angle to the edge — the angle of contact. Where two rays meet they stop, and the
// lines they make, edge to edge and tile to tile, join into the stars, rosettes and kites
// of an Islamic geometric pattern (E. H. Hankin, 1925; the general form after C. S. Kaplan).
// Laid on the classic tilings — squares, hexagons, octagons and squares, dodecagons — the
// method gives the patterns of the Alhambra and of Isfahan. Laid on the rhombs of a
// quasicrystal (de Bruijn's multigrid: five families of lines give Penrose's tiling, seven,
// nine or eleven give tilings no craftsman ever drew) it gives girih that never repeats,
// with rosettes of fourteen, eighteen, twenty-two points.
//
// The lines are followed through the whole tiling as straps. Where two straps cross, one
// goes over and the next under, all along each strap, as in carved and inlaid work. A
// strap is one line or a band of several, the crossing leaves a gap round the strap that
// goes over, and what lies between the straps — the stars in the tiles, the rosettes round
// their corners, the kites and darts between — is filled with the pen: solid, hatched,
// echoed inwards, or cut as a low relief lit from one side.
//
// The angle of contact (and the gap between a pair of rays) may change across the sheet,
// so stars open into rosettes from one side to the other; and the whole plane may be bent —
// round a ball, through a lens, in a swirl, or wound into a spiral that falls for ever
// into its middle, the way Escher's Print Gallery does.
//
// Polygons are put together and cut by Clipper (Angus Johnson, Boost licence), in
// micrometres.
////////////////////////////////////////////////////////////////////////////////////////

const PAPER_SIZES = {
  'A0': [841, 1189], 'A1': [594, 841], 'A2': [420, 594],
  'A3': [297, 420],  'A4': [210, 297], 'A5': [148, 210], 'A6': [105, 148],
  'B0': [1000, 1414],'B1': [707, 1000],'B2': [500, 707],
  'B3': [353, 500],  'B4': [250, 353], 'B5': [176, 250], 'B6': [125, 176],
};
const PAPERS = Object.keys(PAPER_SIZES).concat('custom');
const UNITS = { 'mm': 1, 'cm': 10 };

const PAPER_TONES = {
  'white': '#fbfaf5', 'cream': '#f1e8d6', 'grey': '#8e9196', 'black': '#151517',
};
const TONES = Object.keys(PAPER_TONES).concat('custom');

// The drawer: rapidographs, black and red so far and the colours that may join them.
const PEN_KINDS = {
  'black':         { col: '#1b1b1b', w: 0.35 },
  'red':           { col: '#c8261d', w: 0.35 },
  'blue':          { col: '#1f4fa8', w: 0.35 },
  'green':         { col: '#1c7a46', w: 0.35 },
  'orange':        { col: '#e0701a', w: 0.35 },
  'violet':        { col: '#6a3b9c', w: 0.35 },
  'yellow':        { col: '#e3b505', w: 0.35 },
  'turquoise':     { col: '#12939a', w: 0.35 },
  'pink':          { col: '#d9488b', w: 0.35 },
  'brown':         { col: '#7a4a2a', w: 0.35 },
  'grey':          { col: '#7c7f85', w: 0.35 },
  'white':         { col: '#f7f6f1', w: 0.35 },
  'gold':          { col: '#b8902f', w: 0.35 },
  'red marker':    { col: '#d9342a', w: 3 },
  'silver marker': { col: '#adb1b7', w: 3 },
  'white marker':  { col: '#f7f6f1', w: 3 },
  'other':         { col: '#2a5bd7', w: 0.35 },
};
const KINDS = Object.keys(PEN_KINDS);
const SLOTS = 6;
const NIBS = [0.25, 0.35, 0.5, 1];

const QUASI = 'quasicrystal';
const MORPHS = ['none', 'across', 'from the middle', 'rings', 'waves', 'noise'];
const WEAVES = ['over and under', 'none'];
const STRAP_FILLS = ['none', 'solid', 'hatched'];
const FACE_FILLS = ['none', 'solid', 'hatched', 'cross-hatched', 'echo', 'relief'];
const STAR_OF = ['every tile', 'the largest tiles', 'the smallest tiles'];
const TILING_LINES = ['none', 'between the straps', 'over everything'];
const WARPS = ['none', 'ball', 'lens', 'swirl', 'waves', 'spiral'];
const CENTRES = ['solid disc', 'ring', 'empty'];
const OFFSETS = ['centred', 'random'];
const BORDERS = ['none', 'line', 'double'];
const FRAMES = ['rectangle', 'rounded', 'disc', 'ellipse', 'hexagon', 'octagon', 'diamond', 'arch'];
const MARK_AT = ['sheet', 'picture'];

// What goes on the sheet.
const LAYERS = [
  { id: 'straps', label: 'strap edges' },
  { id: 'middles', label: 'strap middles' },
  { id: 'strapfill', label: 'strap fill' },
  { id: 'stars', label: 'stars' },
  { id: 'rosettes', label: 'rosettes' },
  { id: 'kites', label: 'kites and darts' },
  { id: 'tiling', label: 'the tiling' },
  { id: 'border', label: 'border' },
  { id: 'guides', label: 'cut guides' },
];
const L_STRAP = 0, L_MID = 1, L_SFILL = 2, L_STARS = 3, L_ROS = 4, L_KITES = 5, L_TILING = 6, L_BORDER = 7, L_GUIDES = 8;

const CS             = 1000;       // Clipper units to the millimetre: micrometres
const MAX_STROKES    = 400_000;
const BUSY_STROKES   = 60_000;
const MAX_TILES      = 40_000;
const SIMPLIFY       = 0.008;      // mm — how far a stroke may be straightened
const ARC_STEP       = 9;          // ° — the most a curve turns at one point (plotly slows past 20)
const EPS            = 0.01;       // mm — the stub that stands in for a dot
const PREVIEW_MAX_PX = 1500;
const PEN_CYCLE_S    = 0.3;
const DRAW_SPEED     = 60;
const TRAVEL_SPEED   = 150;
const WHEEL_ZOOM     = 0.0015;
const MIN_VIEW       = 5;          // %
const MAX_VIEW       = 5000;
const VIEW_SHIFT     = 20000;      // mm

const settings = {
  // paper
  paper: 'A3',
  orientation: 'portrait',
  customUnit: 'mm',        // how the custom size is typed; it is kept in mm
  customW: 500,            // mm
  customH: 500,
  margin: 20,
  paperTone: 'white',
  paperColor: '#fbfaf5',   // the preview only — the files have no background
  border: 'line',
  cropMarks: true,         // cut guides — dots to lay the guillotine's blade through
  cropMarkAt: 'sheet',
  cropMarkGap: 400,        // mm — the most that is ever left between two dots
  frame: 'rectangle',      // the shape the picture is cut to

  // the pens: what is in the drawer — black and red, four nibs each
  pen1Kind: 'black', pen1W: 0.35, pen1Col: '#1b1b1b',
  pen2Kind: 'red',   pen2W: 0.35, pen2Col: '#c8261d',
  pen3Kind: 'black', pen3W: 1,    pen3Col: '#1b1b1b',
  pen4Kind: 'red',   pen4W: 1,    pen4Col: '#c8261d',
  pen5Kind: 'black', pen5W: 0.25, pen5Col: '#1b1b1b',
  pen6Kind: 'red',   pen6W: 0.25, pen6Col: '#c8261d',
  strapPen: 1,
  midPen: 6,
  strapFillPen: 2,
  starPen: 6,
  rosettePen: 3,
  kitePen: 5,
  tilingPen: 6,
  borderPen: 1,
  inkMix: true,            // the preview shows inks through one another

  seed: 7,

  // the tiling
  tiling: QUASI,
  folds: 7,                // families of lines in the quasicrystal: 5 is Penrose's
  offsets: 'centred',
  shift: 50,               // % of a line apart — where the families of lines stand
  tile: 24,                // mm — the edge of a tile
  patAngle: 0,             // ° — the tiling turned
  patX: 0,                 // mm — and moved under the picture
  patY: 0,

  // the stars
  theta: 45,               // ° — the angle of contact
  delta: 0,                // % of half an edge — the two rays of an edge set apart
  morph: 'none',           // how the angle changes across the sheet
  theta2: 40,              // ° — where the change is complete
  delta2: 0,
  morphAngle: 90,          // ° — the way it changes, across
  morphWave: 140,          // mm — the length of a ring, a wave, a lump of noise
  morphX: 0,               // % of half the picture — the middle of the change
  morphY: 0,

  // the straps
  strapLines: 2,           // lines in a strap: 1 — a single line
  strapW: 1.8,             // mm — the width of a strap
  weave: 'over and under',
  crossGap: 0.7,           // mm — kept clear round a strap where it goes over
  strapFill: 'none',

  // between the straps
  faceGap: 0.6,            // mm — the fills kept off the straps
  starFill: 'echo',
  starOf: 'every tile',
  rosetteFill: 'solid',
  kiteFill: 'none',
  fillShare: 100,          // % of the shapes filled
  echoGap: 1.3,            // mm
  echoMax: 0,              // rings at most; 0 — all the way in
  hatchGap: 1.0,           // mm
  fillAngle: 45,           // °
  crossAngle: 90,          // °
  fillPct: 85,             // % of the nib from one pass to the next
  outlineToo: false,
  reliefSlope: 35,         // ° — the faces of a carved star; below 0 cut into the plane
  lightAz: -135,           // ° — where the light comes from, round the sheet
  lightEl: 35,             // ° — and how high it stands
  reliefPitch: 0.7,        // mm — the lines of the darkest face
  reliefRidges: true,
  tilingLines: 'none',

  // the plane bent
  warp: 'none',
  warpAmount: 60,          // %
  warpSize: 90,            // % of half the picture's short side
  spiralAround: 12,        // tiles once round the spiral
  spiralTwist: 1,          // and so many rows of them it climbs in a turn
  spiralMin: 1.2,          // mm — a tile smaller than this is not drawn
  spiralCentre: 'solid disc',

  zoom: 100,               // %
  moveX: 0,                // mm
  moveY: 0,

  // output
  penDown: 0,              // % of the nib — a hop shorter than this is drawn, not lifted over
  minPiece: 0.2,           // mm — a shorter stroke is dropped
  optimiseOrder: true,
  joinStrokes: true,       // strokes that meet end to end are drawn as one
  wetSafe: true,           // the order keeps the pen off ink still wet
  dryTime: 60,             // s — how long ink stays wet
  liveUpdate: true,
  showGuides: false,
  pngDpi: 200,
};
// every link made before counts on these: the meaning of a key never changes
const DEFAULTS = { ...settings };

// ---------------------------------------------------------------------------------------
// A scene is the whole picture, but the sheet and the pens stay as they are.

const SCENES = [
  { label: '— select a scene —' },
  { label: 'Seven-fold girih: a rosette of fourteen', s: {} },
  { label: 'Penrose girih', s: { folds: 5 } },
  { label: 'Penrose, carved in relief', s: { folds: 5, tile: 30, starFill: 'relief', starPen: 5, rosetteFill: 'relief', rosettePen: 5, kiteFill: 'relief', kitePen: 6 } },
  { label: 'Eight-fold quasicrystal (Ammann–Beenker)', s: { folds: 4, theta: 67.5, starFill: 'solid', starPen: 3, rosetteFill: 'echo', rosettePen: 6 } },
  { label: 'Nine-fold: rosettes of eighteen', s: { folds: 9, tile: 20 } },
  { label: 'Eleven-fold lace, single lines', s: { folds: 11, tile: 18, strapLines: 1, crossGap: 0.9, starFill: 'none', rosetteFill: 'echo', rosettePen: 6 } },
  { label: 'Twelve-fold quasicrystal', s: { folds: 6, tile: 20, starFill: 'solid', starPen: 4, rosetteFill: 'relief', rosettePen: 5 } },
  { label: 'Penrose without a middle (random offsets)', s: { folds: 5, offsets: 'random' } },
  { label: 'Octagons and squares: eight-pointed stars', s: { tiling: 'octagons 4.8.8', theta: 67.5, tile: 22, starOf: 'the largest tiles', starFill: 'solid', starPen: 3, rosetteFill: 'echo', rosettePen: 6 } },
  { label: 'Hexagons: six-pointed stars', s: { tiling: 'hexagons 6.6.6', theta: 60, tile: 20, starFill: 'echo', starPen: 5, rosetteFill: 'solid', rosettePen: 4 } },
  { label: 'Dodecagons and triangles: twelve points', s: { tiling: 'dodecagons 3.12.12', theta: 70, tile: 16, starOf: 'the largest tiles', starFill: 'solid', starPen: 3, rosetteFill: 'echo', rosettePen: 6 } },
  { label: 'Dodecagons, hexagons, squares', s: { tiling: 'dodecagons 4.6.12', theta: 60, tile: 14, starOf: 'the largest tiles', starFill: 'echo', starPen: 6, rosetteFill: 'solid', rosettePen: 3 } },
  { label: 'Hexagons and squares, carved', s: { tiling: 'hexagons and squares 3.4.6.4', theta: 60, tile: 18, starFill: 'relief', starPen: 5, rosetteFill: 'relief', rosettePen: 5, kiteFill: 'relief', kitePen: 6 } },
  { label: 'Kagome: hexagons and triangles', s: { tiling: 'hexagons and triangles 3.6.3.6', theta: 55, tile: 20, starFill: 'cross-hatched', starPen: 5, rosetteFill: 'solid', rosettePen: 3 } },
  { label: 'Squares', s: { tiling: 'squares 4.4.4.4', theta: 67.5, tile: 24, starFill: 'solid', starPen: 3, rosetteFill: 'echo', rosettePen: 6 } },
  { label: 'Across the sheet: stars open into rosettes', s: { tiling: 'octagons 4.8.8', tile: 16, morph: 'across', theta: 30, theta2: 80, starFill: 'none', rosetteFill: 'echo', rosettePen: 6 } },
  { label: 'From the middle out', s: { morph: 'from the middle', theta: 72, theta2: 36, tile: 18 } },
  { label: 'Rings of contact angles', s: { folds: 5, morph: 'rings', theta: 40, theta2: 70, morphWave: 120, tile: 16, starFill: 'solid', starPen: 3, rosetteFill: 'none' } },
  { label: 'Noise in the angle', s: { morph: 'noise', theta: 36, theta2: 66, morphWave: 140, tile: 16, starFill: 'none', rosetteFill: 'echo', rosettePen: 6 } },
  { label: 'Pairs of rays set apart', s: { tiling: 'hexagons 6.6.6', theta: 60, delta: 30, morph: 'across', delta2: 0, tile: 20 } },
  { label: 'Spiral: falling into the middle', s: { tiling: 'octagons 4.8.8', warp: 'spiral', theta: 67.5, spiralAround: 10, spiralTwist: 1, starOf: 'the largest tiles', starFill: 'solid', starPen: 3, rosetteFill: 'echo', rosettePen: 6, frame: 'disc', border: 'double' } },
  { label: 'Spiral of hexagons, twisted twice', s: { tiling: 'hexagons 6.6.6', warp: 'spiral', theta: 60, spiralAround: 14, spiralTwist: 2, starFill: 'echo', starPen: 6, rosetteFill: 'solid', rosettePen: 3 } },
  { label: 'A ball of seven-fold girih', s: { warp: 'ball', warpSize: 92, tile: 14, frame: 'disc', border: 'none' } },
  { label: 'Through a lens', s: { tiling: 'dodecagons 3.12.12', warp: 'lens', warpAmount: 120, warpSize: 85, theta: 66, tile: 12, starOf: 'the largest tiles', starFill: 'solid', starPen: 3, rosetteFill: 'echo', rosettePen: 6 } },
  { label: 'Swirl', s: { warp: 'swirl', warpAmount: 60, warpSize: 100, tile: 16 } },
  { label: 'Red straps, filled', s: { strapFill: 'solid', strapW: 2.6, crossGap: 0.9, starFill: 'none', rosetteFill: 'echo', rosettePen: 5 } },
  { label: 'Single lines, broken where they pass under', s: { strapLines: 1, crossGap: 1.1, starFill: 'none', rosetteFill: 'none', tile: 16 } },
  { label: 'Three lines a strap, red down the middle', s: { strapLines: 3, strapW: 2.8, starFill: 'none', rosetteFill: 'none' } },
  { label: 'The tiling shown under the pattern', s: { tilingLines: 'between the straps', starFill: 'none', rosetteFill: 'none', strapLines: 1, crossGap: 0.9 } },
  { label: 'Carved relief, light from the left', s: { tile: 30, starFill: 'relief', starPen: 5, rosetteFill: 'relief', rosettePen: 5, kiteFill: 'relief', kitePen: 6, lightAz: 180 } },
];

const SCENE_KEEPS = ['paper', 'orientation', 'customUnit', 'customW', 'customH', 'margin', 'paperTone', 'paperColor', 'cropMarks', 'cropMarkAt',
  'cropMarkGap', 'inkMix', 'optimiseOrder', 'joinStrokes', 'wetSafe', 'dryTime', 'liveUpdate', 'showGuides', 'pngDpi', 'seed',
  'strapPen', 'midPen', 'strapFillPen', 'tilingPen', 'borderPen'];
for (let i = 1; i <= SLOTS; i++) SCENE_KEEPS.push(`pen${i}Kind`, `pen${i}W`, `pen${i}Col`);

function applyScene(sc) {
  const kept = {};
  for (const k of SCENE_KEEPS) kept[k] = settings[k];
  Object.assign(settings, DEFAULTS, sc.s || {}, kept);
  // a scene may choose the pen of a fill; one it does not name is the default
  for (const k of ['starPen', 'rosettePen', 'kitePen']) if (!(sc.s && k in sc.s)) settings[k] = DEFAULTS[k];
  if (sc.s && 'frame' in sc.s) settings.frame = sc.s.frame;
  if (sc.s && 'border' in sc.s) settings.border = sc.s.border;
  lastScene = sc.label;
  refreshControls();
  resizeForPaper();
}

// A sheet rolled at random, within what keeps it a sheet of girih.
function surprise() {
  const s = settings, kept = {};
  for (const k of SCENE_KEEPS) kept[k] = s[k];
  const R = Math.random, pick = l => l[Math.floor(R() * l.length)], between = (a, b) => a + (b - a) * R();
  Object.assign(s, DEFAULTS, kept);
  s.seed = Math.floor(R() * 100000);
  s.tiling = R() < 0.5 ? QUASI : pick(Object.keys(PERIODIC));
  s.folds = pick([4, 5, 5, 6, 7, 7, 8, 9, 11]);
  s.offsets = R() < 0.25 ? 'random' : 'centred';
  s.tile = Math.round(between(8, 20));
  s.theta = Math.round(between(45, 76));
  s.delta = R() < 0.2 ? Math.round(between(5, 35)) : 0;
  s.morph = R() < 0.4 ? pick(MORPHS.slice(1)) : 'none';
  s.theta2 = Math.round(between(30, 80));
  s.morphAngle = Math.round(between(0, 180));
  s.strapLines = pick([1, 2, 2, 2, 3]);
  s.strapW = +between(1.4, 3).toFixed(1);
  s.crossGap = +between(0.4, 1).toFixed(1);
  s.strapFill = R() < 0.15 ? 'solid' : 'none';
  s.starFill = pick(FACE_FILLS);
  s.rosetteFill = pick(FACE_FILLS);
  s.kiteFill = R() < 0.6 ? 'none' : pick(FACE_FILLS);
  s.fillShare = R() < 0.25 ? Math.round(between(30, 80)) : 100;
  s.warp = R() < 0.25 ? pick(WARPS.slice(1)) : 'none';
  if (s.warp === 'spiral' && s.tiling === QUASI) s.tiling = pick(Object.keys(PERIODIC));
  s.spiralAround = Math.round(between(8, 18));
  s.spiralTwist = pick([0, 1, 1, 2]);
  lastScene = '';
  refreshControls();
  update();
}

const setters   = {};
const fieldDivs = {};
let statsDiv, linkDiv, penListDiv, layerButtons = {}, penSelects = [], slotSwatches = [];

let area    = null;          // the margin box, in mm — the picture
let shapes  = null;          // { pts, off, ink, lay } — polylines in mm
let strokes = 0;
let plan    = null;          // { order, flip, ink, travel, downs }
let perPen  = null;
let perLayer = null;
let lastMs  = 0;
let drag    = null;
let busy    = false;         // a slider or the wheel in motion
let NOTES   = {};
function bind(key, fn) {
  const had = setters[key];
  setters[key] = had ? v => { had(v); fn(v); } : fn;
}

////////////////////////////////////////////////////////////////////////////////////////
// Small change

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function parseNum(str) {
  const v = Number(String(str).replace(',', '.').trim());
  return Number.isFinite(v) ? v : null;
}

function groupNum(n) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function rad(deg) { return deg * Math.PI / 180; }

function mix(a, b, t) { return a + (b - a) * t; }

function sstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function timestamp() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
    `${p(d.getHours())}.${p(d.getMinutes())}.${p(d.getSeconds())}`;
}

function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '—';
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  if (h && m) return `${h} h ${m} min`;
  if (h) return `${h} h`;
  if (m) return `${m} min`;
  return `${Math.round(sec)} s`;
}

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function rng(salt) {
  return mulberry32(Math.imul((settings.seed | 0) + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca77));
}

// A number in [0, 1) for a pair of integers and a salt — what a place decides about itself,
// the same whatever order the places are visited in.
let SEED_MIX = 0;

function hash01(i, j, salt) {
  let h = Math.imul(i | 0, 0x27d4eb2d) ^ Math.imul((j | 0) + 0x3c6ef372, 0x165667b1) ^
          Math.imul((salt | 0) + SEED_MIX, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca77);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae3d);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function hexRgb(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex || '');
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [0, 0, 0];
}

function luma(hex) {
  const [r, g, b] = hexRgb(hex).map(v => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const la = luma(a), lb = luma(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

////////////////////////////////////////////////////////////////////////////////////////
// The URL is the document
//
// Every setting that differs from its default is written into the hash, debounced, with
// replaceState so the back button stays usable.

let urlTimer = null;
let urlWritten = '';

function encodeState() {
  const parts = [];
  for (const k of Object.keys(DEFAULTS)) {
    const v = settings[k], d = DEFAULTS[k];
    if (v === d) continue;
    const raw = typeof d === 'boolean' ? (v ? '1' : '0') : String(v);
    parts.push(`${k}=${encodeURIComponent(raw)}`);
  }
  return parts.join('&');
}

function applyState(str) {
  const q = new URLSearchParams(str);
  for (const [k, raw] of q) {
    if (!Object.prototype.hasOwnProperty.call(DEFAULTS, k)) continue;
    const d = DEFAULTS[k];
    let v;
    if (typeof d === 'number') {
      v = parseNum(raw);
      if (v === null) continue;
    } else if (typeof d === 'boolean') {
      v = raw === '1' || raw === 'true';
    } else {
      v = raw;
    }
    settings[k] = v;
  }
}

function syncUrl() {
  if (urlTimer) clearTimeout(urlTimer);
  urlTimer = setTimeout(() => {
    urlTimer = null;
    urlWritten = encodeState();
    const b = location.pathname + location.search;
    history.replaceState(null, '', urlWritten ? b + '#' + urlWritten : b);
    if (linkDiv) linkDiv.html(location.href);
  }, 250);
}

function refreshControls() {
  for (const k in setters) if (k in settings) setters[k](settings[k]);
  refreshPenSelects();
  syncVisibility();
}

function onHashChange() {
  const h = location.hash.replace(/^#/, '');
  if (h === urlWritten) return;
  Object.assign(settings, DEFAULTS);
  applyState(h);
  urlWritten = h;
  refreshControls();
  resizeForPaper();
}

function penW(i) { return clamp(Number(settings[`pen${i + 1}W`]) || 0.35, 0.05, 30); }
function penCol(i) { return settings[`pen${i + 1}Col`] || '#000000'; }
function penKind(i) { return settings[`pen${i + 1}Kind`] || 'black'; }
function penIdx(v) { return clamp(Math.round(Number(v) || 1), 1, SLOTS) - 1; }

function penLabel(i) {
  const w = penW(i);
  return `${i + 1} · ${penKind(i)} ${w < 1 ? w.toFixed(2) : +w.toFixed(1)} mm`;
}

// What a pen may draw inside: the margin box, less half its own nib all round.
function penArea(i) {
  const m = penW(i) / 2;
  return { x0: area.x0 + m, y0: area.y0 + m, x1: area.x1 - m, y1: area.y1 - m,
           w: area.w - 2 * m, h: area.h - 2 * m };
}

// The passes go down in the order of the pens.
function penOrder() { return Array.from({ length: SLOTS }, (_, i) => i); }

function previewScale() {
  const [w, h] = paperDims();
  return Math.min(PREVIEW_MAX_PX / w, PREVIEW_MAX_PX / h);
}

function canvasEl() {
  return document.querySelector('#sheet canvas.p5Canvas');
}

////////////////////////////////////////////////////////////////////////////////////////
// The sheet and the pens

// A sheet of a standard size, turned either way, or of any size typed in mm or in cm —
// always kept in mm.
function paperDims() {
  if (settings.paper === 'custom') {
    return [clamp(Number(settings.customW) || 200, 20, 5000), clamp(Number(settings.customH) || 200, 20, 5000)];
  }
  const [a, b] = PAPER_SIZES[settings.paper] || PAPER_SIZES.A4;
  return settings.orientation === 'portrait' ? [a, b] : [b, a];
}

// The room inside the margin: the picture, and what the lines are cut to.
function drawArea() {
  const [W, H] = paperDims(), m = clamp(settings.margin, 0, Math.min(W, H) / 2 - 1);
  return { x0: m, y0: m, x1: W - m, y1: H - m, w: W - 2 * m, h: H - 2 * m };
}

function setup() {
  applyState(location.hash.replace(/^#/, ''));
  urlWritten = encodeState();
  window.addEventListener('hashchange', onHashChange);
  new ResizeObserver(applyCanvasDisplay).observe(document.getElementById('canvas-container'));

  const [w, h] = paperDims();
  const s = previewScale();
  pixelDensity(2);
  createCanvas(Math.round(w * s), Math.round(h * s)).parent('sheet');
  makeOverlay();
  makeToolbar();
  applyCanvasDisplay();
  buildControls();
  attachPointer();
  attachKeys();
  update();
  noLoop();
}

function makeToolbar() {
  TOOLBAR = createDiv('').id('toolbar').elt;
  document.getElementById('canvas-container').insertBefore(TOOLBAR, document.getElementById('sheet'));
  createSpan('<kbd>wheel</kbd> the angle of contact · <kbd>shift</kbd>+<kbd>wheel</kbd> the tile · <kbd>drag</kbd> slide the tiling · ' +
    '<kbd>shift</kbd>+<kbd>drag</kbd> turn it · <kbd>click</kbd> the middle of the change · <kbd>ctrl</kbd>+<kbd>wheel</kbd> zoom').parent(TOOLBAR).class('does');
}

////////////////////////////////////////////////////////////////////////////////////////
// Guides over the preview

function drawGuides(ctx) {
  if (!area) return;
  const s = settings, dark = luma(s.paperColor) < 0.25;
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = dark ? 'rgba(110, 200, 255, 0.85)' : 'rgba(26, 109, 209, 0.8)';
  ctx.lineWidth = 0.4;
  ctx.setLineDash([1.5, 1.5]);
  ctx.strokeRect(area.x0, area.y0, area.w, area.h);
  if (s.morph !== 'none') {
    const [cx, cy] = viewTo(...morphCentre());
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy); ctx.lineTo(cx + 6, cy);
    ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy + 6);
    ctx.stroke();
  }
  if (WARP && WARP.rings) {
    for (const r of WARP.rings) {
      ctx.beginPath();
      const [wx, wy] = viewTo(WARP.cx, WARP.cy);
      ctx.arc(wx, wy, r * VIEW.s, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  if (s.cropMarks) {
    for (const [x, y] of cropMarkPlaces()) {
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}

////////////////////////////////////////////////////////////////////////////////////////
// The mouse and the keys
//
// The wheel opens and closes the stars — the angle of contact; with shift it sizes the
// tiles, with alt it sets the rays of an edge apart. A drag slides the tiling under the
// picture, shift-drag turns it, a click puts the middle of the change where it falls;
// ctrl-drag and ctrl-wheel move and zoom the whole drawing.

function attachPointer() {
  const c = canvasEl();
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.button !== 1) return;
    const s = settings;
    drag = { pan: e.button === 1 || e.ctrlKey || e.metaKey, turn: e.shiftKey, x: e.clientX, y: e.clientY, p: paperPoint(e), moved: false,
      vx: s.moveX, vy: s.moveY, px: s.patX, py: s.patY, pa: s.patAngle };
    try { c.setPointerCapture(e.pointerId); } catch (err) { /* not a live pointer */ }
    c.classList.add('dragging');
    e.preventDefault();
  });
  c.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
  c.addEventListener('pointermove', e => {
    if (!drag) return;
    const s = settings, dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    const p = paperPoint(e);
    if (drag.pan) {
      s.moveX = +clamp(drag.vx + p[0] - drag.p[0], -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
      s.moveY = +clamp(drag.vy + p[1] - drag.p[1], -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
      showKeys(ZOOM_KEYS);
    } else if (drag.turn) {
      const cx = (area.x0 + area.x1) / 2, cy = (area.y0 + area.y1) / 2;
      const a0 = Math.atan2(drag.p[1] - cy, drag.p[0] - cx), a1 = Math.atan2(p[1] - cy, p[0] - cx);
      let a = drag.pa + (a1 - a0) * 180 / Math.PI;
      a = ((a + 180) % 360 + 360) % 360 - 180;
      s.patAngle = +a.toFixed(1);
      showKeys(['patAngle']);
    } else {
      const k = 1 / (s.zoom / 100);
      s.patX = +clamp(drag.px + (p[0] - drag.p[0]) * k, -2000, 2000).toFixed(2);
      s.patY = +clamp(drag.py + (p[1] - drag.p[1]) * k, -2000, 2000).toFixed(2);
      showKeys(['patX', 'patY']);
    }
    liveUpdate();
    e.preventDefault();
  });
  const end = e => {
    if (!drag) return;
    const d = drag;
    drag = null;
    c.classList.remove('dragging');
    try { c.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
    if (d.moved) { update(); return; }
    if (!d.pan && settings.morph !== 'none') {
      const hw = area.w / 2, hh = area.h / 2;
      settings.morphX = Math.round(clamp((d.p[0] - (area.x0 + hw)) / hw * 100, -300, 300));
      settings.morphY = Math.round(clamp((d.p[1] - (area.y0 + hh)) / hh * 100, -300, 300));
      showKeys(['morphX', 'morphY']);
      update();
    }
  };
  c.addEventListener('pointerup', end);
  c.addEventListener('pointercancel', end);
  c.addEventListener('wheel', e => {
    e.preventDefault();
    if (drag) return;
    const raw = e.deltaY || e.deltaX;
    const delta = raw * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    busy = true;
    const s = settings;
    if (e.ctrlKey || e.metaKey) {
      zoomViewAbout(Math.exp(-delta * WHEEL_ZOOM * (e.ctrlKey && Math.abs(raw) < 50 ? 4 : 1)), paperPoint(e));
    } else if (e.shiftKey) {
      s.tile = +clamp(s.tile * Math.exp(-delta * 0.0008), 2, 400).toFixed(2);
      showKeys(['tile']);
      liveUpdate();
    } else if (e.altKey) {
      s.delta = +clamp(s.delta - delta * 0.02, 0, 90).toFixed(1);
      showKeys(['delta']);
      liveUpdate();
    } else {
      s.theta = +clamp(s.theta - delta * 0.01, 8, 86).toFixed(1);
      showKeys(['theta']);
      liveUpdate();
    }
    settle();
  }, { passive: false });
}

function stepOf(key, list, dir) {
  const s = settings;
  s[key] = list[(list.indexOf(s[key]) + dir + list.length) % list.length];
  refreshControls();
  update();
}

function attachKeys() {
  window.addEventListener('keydown', e => {
    const t = e.target;
    if (t && (t.tagName === 'TEXTAREA' || t.isContentEditable ||
        (t.tagName === 'INPUT' && !['checkbox', 'button', 'color', 'range'].includes(t.type)))) return;
    if (t && t.tagName === 'SELECT' && e.key.length > 1) return;
    if (t && t.tagName === 'SELECT') t.blur();
    if (e.metaKey || e.ctrlKey || e.altKey || drag) return;
    const s = settings, dir = e.shiftKey ? -1 : 1;
    switch (e.key) {
      case 'r': case 'R': s.seed = Math.floor(Math.random() * 100000); refreshControls(); update(); break;
      case '[': s.seed = Math.max(0, Math.round(s.seed) - 1); refreshControls(); update(); break;
      case ']': s.seed = Math.round(s.seed) + 1; refreshControls(); update(); break;
      case 'd': case 'D': surprise(); break;
      case 't': case 'T': stepOf('tiling', TILINGS, dir); break;
      case 'n': s.folds = clamp(s.folds + 1, 3, 13); refreshControls(); update(); break;
      case 'N': s.folds = clamp(s.folds - 1, 3, 13); refreshControls(); update(); break;
      case 'f': case 'F': stepOf('starFill', FACE_FILLS, dir); break;
      case 'o': case 'O': stepOf('rosetteFill', FACE_FILLS, dir); break;
      case 'k': case 'K': stepOf('kiteFill', FACE_FILLS, dir); break;
      case 'm': case 'M': stepOf('morph', MORPHS, dir); break;
      case 'w': case 'W': stepOf('warp', WARPS, dir); break;
      case 'b': case 'B': s.strapLines = s.strapLines % 5 + 1; refreshControls(); update(); break;
      case 'i': case 'I': stepOf('weave', WEAVES, dir); break;
      case '+': case '=': s.theta = clamp(s.theta + 1, 8, 86); refreshControls(); update(); break;
      case '-': case '_': s.theta = clamp(s.theta - 1, 8, 86); refreshControls(); update(); break;
      case 's': case 'S': {
        const n = SCENES.length - 1, i = SCENES.findIndex(sc => sc.label === lastScene);
        const j = e.key === 'S' ? (i <= 1 ? n : i - 1) : (i < 1 || i >= n ? 1 : i + 1);
        applyScene(SCENES[j]);
        break;
      }
      case 'x': case 'X': s.cropMarks = !s.cropMarks; refreshControls(); update(); break;
      case 'z': zoomViewAbout(1.25, null); break;
      case 'Z': zoomViewAbout(1 / 1.25, null); break;
      case 'v': case 'V': resetZoom(); break;
      case 'g': case 'G': s.showGuides = !s.showGuides; refreshControls(); drawOverlay(); syncUrl(); break;
      default: return;
    }
    e.preventDefault();
  });
}

////////////////////////////////////////////////////////////////////////////////////////
// Controls

let lastScene = '';
const sizeShowers = [];

function syncVisibility() {
  const s = settings;
  const show = (keys, on) => { for (const k of keys) setVisible(k, on); };
  const custom = s.paper === 'custom';
  setVisible('orientation', !custom);
  show(['customW', 'customH', 'customUnit', 'customPresets'], custom);
  show(['cropMarkAt', 'cropMarkGap'], s.cropMarks);
  show(['wetSafe'], s.optimiseOrder);
  show(['dryTime'], s.optimiseOrder && s.wetSafe);
  setVisible('borderPen', s.border !== 'none');
  const quasi = s.tiling === QUASI, spiral = s.warp === 'spiral';
  show(['folds', 'offsets', 'shift', 'foldNote'], quasi);
  setVisible('tile', !spiral);
  setVisible('patAngle', !spiral);
  const m = s.morph !== 'none';
  show(['theta2', 'delta2'], m);
  setVisible('morphAngle', s.morph === 'across' || s.morph === 'waves');
  setVisible('morphWave', s.morph === 'rings' || s.morph === 'waves' || s.morph === 'noise');
  show(['morphX', 'morphY'], s.morph === 'from the middle' || s.morph === 'rings');
  setVisible('crossGap', s.weave !== 'none');
  setVisible('strapW', s.strapLines > 1 || s.strapFill !== 'none');
  setVisible('strapFill', s.strapLines > 1);
  setVisible('strapFillPen', s.strapLines > 1 && s.strapFill !== 'none');
  setVisible('midPen', s.strapLines > 2);
  const fills = [s.starFill, s.rosetteFill, s.kiteFill];
  const uses = f => fills.includes(f);
  setVisible('starPen', s.starFill !== 'none');
  setVisible('starOf', s.starFill !== 'none');
  setVisible('rosettePen', s.rosetteFill !== 'none');
  setVisible('kitePen', s.kiteFill !== 'none');
  setVisible('fillShare', fills.some(f => f !== 'none'));
  show(['echoGap', 'echoMax'], uses('echo'));
  setVisible('hatchGap', uses('hatched') || uses('cross-hatched') || s.strapFill === 'hatched');
  setVisible('fillAngle', uses('hatched') || uses('cross-hatched') || uses('solid') || s.strapFill !== 'none');
  setVisible('crossAngle', uses('cross-hatched'));
  setVisible('fillPct', uses('solid') || s.strapFill === 'solid');
  setVisible('outlineToo', uses('hatched') || uses('cross-hatched') || s.strapFill === 'hatched');
  show(['reliefSlope', 'lightAz', 'lightEl', 'reliefPitch', 'reliefRidges'], uses('relief'));
  setVisible('tilingPen', s.tilingLines !== 'none');
  const w = s.warp;
  setVisible('warpAmount', w === 'lens' || w === 'swirl' || w === 'waves');
  setVisible('warpSize', w === 'ball' || w === 'lens' || w === 'swirl' || w === 'waves');
  show(['spiralAround', 'spiralTwist', 'spiralMin', 'spiralCentre', 'spiralNote'], spiral);
  refreshPenList();
}

function addSeedField(parent) {
  const field = createDiv('').parent(parent).class('field');
  fieldDivs.seed = field;
  createSpan('Seed').parent(field).class('label');
  const row = createDiv('').parent(field).class('row');
  const num = createInput(String(settings.seed)).parent(row);
  num.attribute('type', 'text');
  num.attribute('inputmode', 'numeric');
  const btn = createButton('Roll').parent(row).class('inline-btn');
  createDiv('Which shapes are filled when not all of them are, the random offsets of a quasicrystal, the noise. ' +
    '<b>R</b> rolls a new one, <b>[</b> and <b>]</b> step through them.').parent(field).class('note');
  setters.seed = v => num.value(String(v));
  num.input(() => {
    const v = parseNum(num.value());
    if (v === null) return;
    settings.seed = clamp(Math.round(v), 0, 1e9);
    update();
  });
  btn.mousePressed(() => {
    settings.seed = Math.floor(Math.random() * 100000);
    num.value(String(settings.seed));
    update();
  });
}

// The custom size: typed in the unit chosen, or with a unit after the number. Kept in mm.
function addSizeFields(sec) {
  addSelect(sec, 'Custom size in', 'customUnit', Object.keys(UNITS), () => { for (const f of sizeShowers) f(); syncUrl(); });
  for (const [key, label] of [['customW', 'Width'], ['customH', 'Height']]) {
    const field = createDiv('').parent(sec).class('field');
    fieldDivs[key] = field;
    const lab = createSpan(label).parent(field).class('label');
    const inp = createInput('').parent(field);
    inp.attribute('type', 'text');
    inp.attribute('inputmode', 'decimal');
    const showIt = () => {
      const u = UNITS[settings.customUnit] || 1;
      lab.html(`${label} (${settings.customUnit})`);
      inp.value(String(+(settings[key] / u).toFixed(2)));
    };
    bind(key, showIt);
    sizeShowers.push(showIt);
    showIt();
    inp.changed(() => {
      const raw = inp.value().trim().toLowerCase().replace(',', '.');
      const m = /(mm|cm|m|in|")\s*$/.exec(raw);
      const u = m ? { mm: 1, cm: 10, m: 1000, in: 25.4, '"': 25.4 }[m[1]] : UNITS[settings.customUnit] || 1;
      const v = parseNum(m ? raw.slice(0, m.index) : raw);
      if (v === null || v <= 0) { showIt(); return; }
      settings[key] = clamp(+(v * u).toFixed(2), 20, 5000);
      showIt();
      resizeForPaper();
    });
  }
  const row = createDiv('').parent(sec).class('btn-row');
  fieldDivs.customPresets = row;
  for (const [name, w, h] of [['50×70 cm', 500, 700], ['50×50 cm', 500, 500], ['30×30 cm', 300, 300], ['10×15 cm', 100, 150], ['100×70 cm', 1000, 700]]) {
    createButton(name).parent(row).class('inline-btn').mousePressed(() => {
      settings.customW = w; settings.customH = h;
      for (const f of sizeShowers) f();
      resizeForPaper();
    });
  }
  addNote(sec, 'Type a number in the unit chosen, or put the unit after it: <b>58 cm</b>, <b>120 mm</b>, <b>24 in</b>.');
}

function buildControls() {
  const root = select('#controls');
  const resync = () => { syncVisibility(); update(); };
  const reorder = () => {
    if (shapes && plan) plan = orderShapes(shapes);
    syncVisibility(); wetSoon(); drawPreview(); updateStats(); syncUrl();
  };
  let sec;

  sec = addSection(root, 'Keys and mouse');
  createDiv('').parent(sec).class('note keys').html(
    '<div><kbd>wheel</kbd> the angle of contact · <kbd>shift</kbd>+<kbd>wheel</kbd> the tile · <kbd>alt</kbd>+<kbd>wheel</kbd> the rays apart · <kbd>+</kbd><kbd>−</kbd> the angle by a degree</div>' +
    '<div><kbd>drag</kbd> slide the tiling · <kbd>shift</kbd>+<kbd>drag</kbd> turn it · <kbd>click</kbd> the middle of the change</div>' +
    '<div><kbd>T</kbd> next tiling · <kbd>N</kbd> more families, <kbd>shift</kbd>+<kbd>N</kbd> fewer · <kbd>M</kbd> the change · <kbd>W</kbd> the bend</div>' +
    '<div><kbd>F</kbd> stars · <kbd>O</kbd> rosettes · <kbd>K</kbd> kites — the next fill (with <kbd>shift</kbd> back) · <kbd>B</kbd> lines in a strap · <kbd>I</kbd> over and under</div>' +
    '<div><kbd>ctrl</kbd>+<kbd>wheel</kbd> zoom the drawing · <kbd>ctrl</kbd>+<kbd>drag</kbd> or the middle button move it · <kbd>Z</kbd> in, <kbd>shift</kbd>+<kbd>Z</kbd> out · <kbd>V</kbd> all of it</div>' +
    '<div><kbd>S</kbd> next scene, <kbd>shift</kbd>+<kbd>S</kbd> back · <kbd>D</kbd> the dice · <kbd>R</kbd> new seed · <kbd>[</kbd> <kbd>]</kbd> step it · <kbd>X</kbd> cut guides · <kbd>G</kbd> guides</div>');

  sec = addSection(root, 'Scene');
  const sceneSel = createSelect().parent(createDiv('').parent(sec).class('field'));
  for (const sc of SCENES) sceneSel.option(sc.label);
  sceneSel.changed(() => {
    const sc = SCENES[sceneSel.elt.selectedIndex];
    if (sc && sc.s) applyScene(sc);
    sceneSel.elt.selectedIndex = 0;
    sceneSel.elt.blur();
  });
  addNote(sec, '<b>S</b> steps through them. The sheet, the pens of the straps and the seed stay as they are.');
  createButton('Roll the dice').parent(sec).mousePressed(surprise);
  addSeedField(sec);

  sec = addSection(root, 'Tiling');
  addSelect(sec, 'Tiling', 'tiling', TILINGS, resync,
    'The polygons the stars are laid on. <b>quasicrystal</b> — rhombs that never repeat; the rest repeat, and are named by ' +
    'the polygons that meet at a corner. <b>T</b> steps.');
  addSlider(sec, 'Families of lines', 'folds', 3, 13, 1,
    'De Bruijn\'s multigrid: so many families of parallel lines, a rhomb for every crossing. 5 — Penrose; 4 — eight-fold; ' +
    '6 — twelve-fold; 7, 9, 11 — rosettes no tradition has. <b>N</b>.');
  addSelect(sec, 'The families stand', 'offsets', OFFSETS, update,
    '<b>centred</b> — all alike, so the tiling turns about the middle of the picture; <b>random</b> — by the seed.');
  addSlider(sec, 'Lines moved by (% of a line apart)', 'shift', 0, 100, 1,
    '50 — symmetric about the middle. 20 or 40 with five families — Penrose\'s own tiling.');
  addSlider(sec, 'Tile edge (mm)', 'tile', 2, 400, 0.5, '<b>shift</b>+wheel over the sheet.');
  addSlider(sec, 'Turned (°)', 'patAngle', -180, 180, 0.5, '<b>shift</b>+drag over the sheet.');
  addSlider(sec, 'Moved across (mm)', 'patX', -2000, 2000, 0.5, 'A drag over the sheet slides the tiling.');
  addSlider(sec, 'Moved down (mm)', 'patY', -2000, 2000, 0.5);

  sec = addSection(root, 'Stars');
  addSlider(sec, 'Angle of contact (°)', 'theta', 8, 86, 0.5,
    'Between a ray and the edge it leaves. Small — thin stars, big — wide rosettes; 60 to 72 is where most of the classic ' +
    'patterns lie. The <b>wheel</b> over the sheet.');
  addSlider(sec, 'Rays of an edge apart (% of half an edge)', 'delta', 0, 90, 0.5,
    '0 — they cross on the edge; more — they leave it from two places and the straps double. <b>alt</b>+wheel.');
  addSelect(sec, 'Changing across the sheet', 'morph', MORPHS, resync,
    '<b>across</b> — from one side to the other; <b>from the middle</b> out; <b>rings</b> and <b>waves</b> — back and ' +
    'forth; <b>noise</b> — in lumps. A click on the sheet puts the middle. <b>M</b>.');
  addSlider(sec, 'Angle of contact, at the other end (°)', 'theta2', 8, 86, 0.5);
  addSlider(sec, 'Rays apart, at the other end (%)', 'delta2', 0, 90, 0.5);
  addSlider(sec, 'Changing toward (°)', 'morphAngle', -180, 180, 1, '0 — left to right; 90 — top to bottom.');
  addSlider(sec, 'A ring, a wave, a lump (mm)', 'morphWave', 10, 1000, 1);
  addSlider(sec, 'Middle, across (% of half the picture)', 'morphX', -300, 300, 1);
  addSlider(sec, 'Middle, down (%)', 'morphY', -300, 300, 1);

  sec = addSection(root, 'Straps');
  addSlider(sec, 'Lines in a strap', 'strapLines', 1, 7, 1,
    '1 — a single line; 2 — a band; 3 and more — lines down its middle, in their own pen. <b>B</b>.');
  addSlider(sec, 'Strap width (mm)', 'strapW', 0.3, 20, 0.05);
  addSelect(sec, 'Where straps cross', 'weave', WEAVES, resync,
    '<b>over and under</b> — each strap goes over one strap and under the next, all along; <b>none</b> — the lines simply ' +
    'cross. <b>I</b>.');
  addSlider(sec, 'Kept clear round a strap going over (mm)', 'crossGap', 0, 6, 0.05);
  addSelect(sec, 'The strap filled', 'strapFill', STRAP_FILLS, resync, 'Between its outer lines, in a pen of its own.');
  addPenSelect(sec, 'Strap edges', 'strapPen');
  addPenSelect(sec, 'Strap middles', 'midPen');
  addPenSelect(sec, 'Strap fill', 'strapFillPen');

  sec = addSection(root, 'Between the straps');
  addNote(sec, '<b>Stars</b> lie in the middle of a tile, <b>rosettes</b> round the corners where tiles meet, ' +
    '<b>kites and darts</b> are the rest.');
  addSlider(sec, 'Kept off the straps (mm)', 'faceGap', 0, 6, 0.05);
  addSelect(sec, 'Stars', 'starFill', FACE_FILLS, resync,
    '<b>solid</b> — filled with the pen; <b>hatched</b>, <b>cross-hatched</b>; <b>echo</b> — the outline again and again, ' +
    'inwards; <b>relief</b> — cut as a pyramid, its faces shaded by the light. <b>F</b>.');
  addSelect(sec, 'Stars of', 'starOf', STAR_OF, update, 'In a tiling of tiles of more than one size.');
  addPenSelect(sec, 'Star pen', 'starPen');
  addSelect(sec, 'Rosettes', 'rosetteFill', FACE_FILLS, resync, '<b>O</b>.');
  addPenSelect(sec, 'Rosette pen', 'rosettePen');
  addSelect(sec, 'Kites and darts', 'kiteFill', FACE_FILLS, resync, '<b>K</b>.');
  addPenSelect(sec, 'Kite pen', 'kitePen');
  addSlider(sec, 'Filled (% of the shapes)', 'fillShare', 0, 100, 1, 'The rest left white, chosen by the seed.');
  addSlider(sec, 'Echoes apart (mm)', 'echoGap', 0.2, 10, 0.05);
  addSlider(sec, 'Echoes, at most', 'echoMax', 0, 60, 1, '0 — all the way in.');
  addSlider(sec, 'Hatching apart (mm)', 'hatchGap', 0.2, 10, 0.05);
  addSlider(sec, 'Hatching at (°)', 'fillAngle', -90, 90, 1);
  addSlider(sec, 'Second hatching turned by (°)', 'crossAngle', 10, 90, 1);
  addSlider(sec, 'Passes apart (% of the nib)', 'fillPct', 40, 130, 1,
    'Solid: 100 — the passes touch; 85 — they overlap a little, and no hair of paper is left.');
  addCheckbox(sec, 'Hatchings outlined too', 'outlineToo');
  addSub(sec, 'Relief', 'subRelief');
  addSlider(sec, 'Faces rise at (°)', 'reliefSlope', -70, 70, 1, 'Below 0 the shape is cut into the plane, not raised from it.');
  addSlider(sec, 'Light from (°)', 'lightAz', -180, 180, 1, '0 — the right; 90 — below; −90 — above; ±180 — the left.');
  addSlider(sec, 'Light at (° above the sheet)', 'lightEl', 5, 85, 1);
  addSlider(sec, 'Darkest face, lines apart (mm)', 'reliefPitch', 0.3, 5, 0.05);
  addCheckbox(sec, 'Draw the ridges', 'reliefRidges');
  addSelect(sec, 'The tiling itself', 'tilingLines', TILING_LINES, resync,
    'The polygons the stars are made from — the construction, as an architect\'s drawing shows it.');
  addPenSelect(sec, 'Tiling pen', 'tilingPen');

  sec = addSection(root, 'The plane bent');
  addSelect(sec, 'Bent', 'warp', WARPS, resync,
    '<b>ball</b> — wrapped round a sphere seen from the front; <b>lens</b> — enlarged in the middle, or shrunk; ' +
    '<b>swirl</b>; <b>waves</b>; <b>spiral</b> — wound round a middle it falls into for ever (a tiling that repeats only). <b>W</b>.');
  addSlider(sec, 'How much (%)', 'warpAmount', -100, 300, 1);
  addSlider(sec, 'How far out (% of half the short side)', 'warpSize', 5, 300, 1);
  addSlider(sec, 'Tiles once round', 'spiralAround', 2, 60, 1,
    'The spiral: so many repeats of the tiling round the middle.');
  addSlider(sec, 'Climbs in a turn', 'spiralTwist', -8, 8, 1, '0 — rings; more — arms of a spiral.');
  addSlider(sec, 'Smallest tile drawn (mm)', 'spiralMin', 0.3, 20, 0.1);
  addSelect(sec, 'In the middle', 'spiralCentre', CENTRES, update);
  fieldDivs.spiralNote = addNote(sec, 'The size of the tiles is set by how many go round; the strap width and the gaps are ' +
    'as set halfway out and shrink toward the middle with everything else.');

  sec = addSection(root, 'Zoom');
  addSlider(sec, 'Zoom (%)', 'zoom', MIN_VIEW, 2000, 1,
    'The whole drawing enlarged, but not the pen. <b>ctrl</b>+wheel zooms about the cursor, <b>ctrl</b>+drag moves it.');
  addSlider(sec, 'Moved across (mm)', 'moveX', -2000, 2000, 0.5);
  addSlider(sec, 'Moved down (mm)', 'moveY', -2000, 2000, 0.5);
  createButton('The whole drawing').parent(sec).mousePressed(resetZoom);

  sec = addSection(root, 'Pens');
  addNote(sec, 'Six pens of the drawer — black and red, at the nibs there are. Changing the kind sets its colour and a ' +
    'usual width. A 1 mm nib fills the black in a third of the time.');
  addPenSelect(sec, 'Border', 'borderPen');
  addCheckbox(sec, 'Preview inks through one another', 'inkMix', () => { drawPreview(); syncUrl(); });
  for (let i = 0; i < SLOTS; i++) addPenSlot(sec, i);

  sec = addSection(root, 'Paper');
  addSelect(sec, 'Size', 'paper', PAPERS, () => { syncVisibility(); resizeForPaper(); });
  addSelect(sec, 'Orientation', 'orientation', ['portrait', 'landscape'], resizeForPaper);
  addSizeFields(sec);
  addSlider(sec, 'Margin (mm)', 'margin', 0, 150, 0.5, 'The picture is the sheet less the margin.');
  addSelect(sec, 'Picture cut to', 'frame', FRAMES, resync);
  addSelect(sec, 'Paper', 'paperTone', TONES, () => {
    if (PAPER_TONES[settings.paperTone]) {
      settings.paperColor = PAPER_TONES[settings.paperTone];
      setters.paperColor(settings.paperColor);
    }
    drawPreview(); updateStats(); syncUrl();
  }, 'The preview only — the files have no background.');
  addColor(sec, 'Paper colour', 'paperColor');
  addSelect(sec, 'Border round the picture', 'border', BORDERS, resync);
  addCheckbox(sec, 'Cut guide dots', 'cropMarks', resync);
  addSelect(sec, 'Dots round', 'cropMarkAt', MARK_AT, update,
    'The <b>sheet</b> — plot on a larger piece of paper and trim it back to size; the ' +
    '<b>picture</b> — cut the margin off and keep the picture to its very edge.');
  addSlider(sec, 'Most between two dots (mm)', 'cropMarkGap', 20, 600, 5,
    'A dot in every corner, and each side split evenly so no gap is wider than this — lay ' +
    'the blade through two dots and cut. <b>X</b> switches them.');

  sec = addSection(root, 'Output');
  addSlider(sec, 'Shortest stroke (mm)', 'minPiece', 0, 5, 0.05);
  addSlider(sec, 'Pen kept down over (% of the nib)', 'penDown', 0, 400, 5,
    'A hop to the next stroke shorter than this is drawn, not lifted over.', reorder);
  addCheckbox(sec, 'Order the strokes for the plotter', 'optimiseOrder', reorder);
  addCheckbox(sec, 'Join the strokes that meet', 'joinStrokes');
  addNote(sec, 'One stroke instead of two where they end in the same place.');
  addCheckbox(sec, 'Never over wet ink', 'wetSafe', reorder);
  addSlider(sec, 'Ink is wet for (s)', 'dryTime', 10, 1800, 10,
    'Strokes of one pen that cross or lie on one another are drawn at least this long apart, in coats, and the pen ' +
    'works elsewhere meanwhile. Another program that sorts the lines would undo it.', reorder);
  addCheckbox(sec, 'Follow the sliders live', 'liveUpdate', () => syncUrl());
  addCheckbox(sec, 'Show the margin, the middle of the change and the cut guides', 'showGuides', () => { drawOverlay(); syncUrl(); });
  createButton('Download SVG [everything]').parent(sec).class('primary')
    .mousePressed(() => exportSvg({ all: true }));
  createButton('Download SVG [one per pen]').parent(sec).mousePressed(() => exportSvg({ perPen: true }));
  const lb = createDiv('').parent(sec).class('layer-buttons');
  LAYERS.forEach((ly, li) => {
    layerButtons[li] = createButton('').parent(lb).mousePressed(() => exportSvg({ layer: li }));
  });
  addNote(sec, 'Everything is one file, a group per pen; a layer\'s file is that layer alone. The cut guides go with ' +
    'the first pen in use, so they are plotted once — but a file that would not reach the corners of the sheet repeats ' +
    'the dots there, so that plotly puts every file in the same place.');
  addSlider(sec, 'Picture (dpi)', 'pngDpi', 50, 600, 10, '', () => syncUrl());
  createButton('Download PNG').parent(sec).mousePressed(exportPng);
  const row = createDiv('').parent(sec).class('btn-row');
  createButton('Copy link').parent(row).mousePressed(function () { copyLink(this); });
  createButton('Reset').parent(row).mousePressed(resetAll);

  sec = addSection(root, 'The sheet');
  statsDiv = createDiv('').parent(sec).class('stats');
  penListDiv = createDiv('').parent(sec).class('stats');
  linkDiv = createDiv('').parent(sec).class('link');
  refreshPenSelects();
  syncVisibility();
}

function updateStats() {
  if (!statsDiv) return;
  const s = settings;
  if (!shapes && !strokes) {
    statsDiv.html(`<div class="warn">${NOTES.empty || 'The margin leaves nothing to draw on.'}</div>`);
    refreshPenList();
    return;
  }
  if (!plan || !shapes) {
    statsDiv.html(`<div class="warn">${groupNum(strokes)} strokes — past the ` +
      `${groupNum(MAX_STROKES)} limit, so nothing was ordered or drawn. Larger tiles, or fewer fills.</div>`);
    refreshPenList();
    return;
  }
  const seconds = plan.downs * PEN_CYCLE_S + plan.ink / DRAW_SPEED + plan.travel / TRAVEL_SPEED;
  let html =
    `<div class="big"><b>${groupNum(strokes)}</b> strokes, ` +
    `<b>${(plan.ink / 1000).toFixed(1)}</b> m of line</div>` +
    `<div>The pen goes down <b>${groupNum(plan.downs)}</b> times, ` +
    `${(plan.travel / 1000).toFixed(1)} m in the air</div>` +
    `<div>Roughly <b>${formatDuration(seconds)}</b> to plot · ${lastMs.toFixed(0)} ms to build</div>`;
  if (wetOn()) {
    html += plan.wet === undefined
      ? (wetJob ? '<div>The order that keeps off wet ink is being worked out…</div>' : '')
      : `<div>Drawn in <b>${plan.coats}</b> ${plan.coats === 1 ? 'coat' : 'coats'}, ` +
        (plan.wet ? `<b>${groupNum(plan.wet)}</b> strokes over ink under ${s.dryTime} s old` +
          ' — there was nothing dry left to draw</div>' : 'never over wet ink</div>');
  }
  const N = NOTES;
  html += `<div>${groupNum(N.tiles)} tiles, ${groupNum(N.straps)} straps (${groupNum(N.loops)} closed), ` +
    `${groupNum(N.crossings)} crossings</div>`;
  if (N.faces) html += `<div>${groupNum(N.stars)} stars, ${groupNum(N.rosettes)} rosettes, ${groupNum(N.kites)} kites and darts</div>`;
  if (s.cropMarks && perLayer && perLayer[L_GUIDES].strokes) {
    html += `<div>${perLayer[L_GUIDES].strokes} cut guide dots round the ${s.cropMarkAt}, in the first pen</div>`;
  }
  if (N.unpaired > 0) html += `<div class="warn">${groupNum(N.unpaired)} rays found no partner inside their tile — the angle is too wide or too narrow for some tiles; they are left out.</div>`;
  if (N.conflicts > 0) html += `<div class="warn">${groupNum(N.conflicts)} crossings could not keep to over-and-under.</div>`;
  if (N.capped) html += '<div class="warn">More tiles than can be laid — only the first ' + groupNum(MAX_TILES) + '. Larger tiles.</div>';
  if (N.noSpiral) html += '<div class="warn">A quasicrystal never repeats, so it cannot be wound into a spiral — left flat.</div>';
  if (N.lost > 0.5) html += `<div class="warn">${N.lost.toFixed(0)} mm² of fill narrower than the nib is left out.</div>`;
  if (s.strapLines > 1 && s.strapW < penW(penIdx(s.strapPen)) * 2.5) html += '<div class="warn">The strap is hardly wider than its two lines — the band closes up in ink.</div>';
  for (let i = 0; i < SLOTS; i++) {
    if (perPen && perPen[i].strokes && contrastRatio(penCol(i), s.paperColor) < 1.6) {
      html += `<div class="warn">Pen ${i + 1} (${penKind(i)}) will barely show on this paper.</div>`;
    }
  }
  if (strokes > BUSY_STROKES) {
    html += `<div class="warn">${groupNum(strokes)} strokes is a long sitting at the plotter.</div>`;
  }
  statsDiv.html(html);
  refreshPenList();
}

function metaComment() {
  const s = settings, pens = [];
  for (let i = 0; i < SLOTS; i++) if (perPen && perPen[i].strokes) pens.push(penLabel(i));
  const t = s.tiling === QUASI ? `quasicrystal-${s.folds}` : s.tiling;
  return `girih — tiling=${t} tile=${s.tile}mm theta=${s.theta}° ${s.morph !== 'none' ? `morph=${s.morph}->${s.theta2}° ` : ''}` +
    `${s.warp !== 'none' ? `warp=${s.warp} ` : ''}strap=${s.strapLines}x${s.strapW}mm weave=${s.weave} ` +
    `${s.cropMarks ? `cutguides=${s.cropMarkAt}<=${s.cropMarkGap}mm ` : ''}seed=${s.seed} ` +
    `pens=[${pens.join('; ')}] strokes=${strokes}`;
}

function fileStem() {
  const s = settings;
  const paper = s.paper === 'custom' ? `${s.customW}x${s.customH}mm` : `${s.paper}-${s.orientation}`;
  const t = s.tiling === QUASI ? `${s.folds}-fold` : s.tiling.split(' ').pop();
  return `girih ${t} ${s.theta}deg seed${s.seed} ${paper}`;
}

function applyCanvasDisplay() {
  const [pw, ph] = paperDims();
  const box = document.getElementById('canvas-container');
  const bar = TOOLBAR ? TOOLBAR.offsetHeight + 8 : 0;
  const aw = box ? box.clientWidth - 48 : 900;
  const ah = box ? box.clientHeight - 48 - bar : 700;
  const scale = Math.max(0.2, Math.min(aw / pw, ah / ph));
  const c = canvasEl();
  if (!c) return;
  c.style.width  = pw * scale + 'px';
  c.style.height = ph * scale + 'px';
  drawOverlay();
}

function resizeForPaper() {
  const [w, h] = paperDims();
  const s = previewScale();
  resizeCanvas(Math.round(w * s), Math.round(h * s));
  applyCanvasDisplay();
  update();
}

function update() {
  const t0 = performance.now();
  wetStop();
  strokes = 0;
  shapes = plan = perPen = perLayer = null;

  shapes = buildShapes();
  strokes = shapes ? shapes.off.length - 1 : 0;
  if (strokes > MAX_STROKES) shapes = null;
  else if (shapes) plan = orderShapes(shapes);

  lastMs = performance.now() - t0;
  drawPreview();
  syncVisibility();
  wetSoon();
  updateStats();
  syncUrl();
}

let liveQueued = false;

function liveUpdate() {
  if (liveQueued) return;
  liveQueued = true;
  requestAnimationFrame(() => {
    liveQueued = false;
    update();
  });
}

////////////////////////////////////////////////////////////////////////////////////////
// Polygons
//
// Everything black is a set of Clipper paths in micrometres, oriented as Clipper leaves
// them, joined and cut under the non-zero rule. A curve made by an offset turns by no more
// than ARC_STEP at a point.

const NZ = () => ClipperLib.PolyFillType.pftNonZero;

function P(x, y) { return { X: Math.round(x * CS), Y: Math.round(y * CS) }; }

function rectPath(x0, y0, x1, y1) { return [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]; }

function circlePath(cx, cy, r, ccw) {
  const n = Math.max(72, Math.ceil(Math.PI / Math.acos(Math.max(-1, 1 - 0.004 / Math.max(r, 0.01)))));
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (ccw ? -1 : 1) * 2 * Math.PI * i / n;
    out.push(P(cx + r * Math.cos(a), cy + r * Math.sin(a)));
  }
  return out;
}

function clip2(a, b, type) {
  const CL = ClipperLib, c = new CL.Clipper();
  if (a && a.length) c.AddPaths(a, CL.PolyType.ptSubject, true);
  if (b && b.length) c.AddPaths(b, CL.PolyType.ptClip, true);
  const out = new CL.Paths();
  c.Execute(type, out, NZ(), NZ());
  return out;
}
function union(a, b) { return clip2(a, b || [], ClipperLib.ClipType.ctUnion); }
function inter(a, b) { return a.length && b.length ? clip2(a, b, ClipperLib.ClipType.ctIntersection) : []; }
function diff(a, b) { return !a.length ? [] : !b || !b.length ? a : clip2(a, b, ClipperLib.ClipType.ctDifference); }

// Grown (d > 0) or shrunk by d mm. Open paths are given a width of 2·d.
function offset(paths, d, join, ends) {
  if (!paths.length || !d) return paths;
  const CL = ClipperLib;
  const jt = join === 'round' ? CL.JoinType.jtRound : join === 'square' ? CL.JoinType.jtSquare : CL.JoinType.jtMiter;
  const et = ends === 'round' ? CL.EndType.etOpenRound : ends === 'flat' ? CL.EndType.etOpenButt
           : ends === 'square' ? CL.EndType.etOpenSquare : CL.EndType.etClosedPolygon;
  const co = new CL.ClipperOffset(4, Math.max(0.5, Math.abs(d) * CS * (1 - Math.cos(rad(ARC_STEP / 2)))));
  co.AddPaths(paths, jt, et);
  const out = new CL.Paths();
  co.Execute(out, d * CS);
  return out;
}

function areaOf(paths) {
  let a = 0;
  for (const p of paths) a += ClipperLib.Clipper.Area(p);
  return Math.abs(a) / (CS * CS);
}

// Open polylines (lists of {X, Y}) kept inside the polygons, or outside them.
function clipLines(lines, polys, outside) {
  if (!lines.length) return [];
  const CL = ClipperLib, c = new CL.Clipper();
  c.AddPaths(lines, CL.PolyType.ptSubject, false);
  c.AddPaths(polys, CL.PolyType.ptClip, true);
  const tree = new CL.PolyTree();
  c.Execute(outside ? CL.ClipType.ctDifference : CL.ClipType.ctIntersection, tree, NZ(), NZ());
  return CL.Clipper.OpenPathsFromPolyTree(tree);
}

function mapPaths(paths, f) {
  return paths.map(p => p.map(q => { const r = f(q.X / CS, q.Y / CS); return P(r[0], r[1]); }));
}

function movePaths(paths, dx, dy) {
  const DX = Math.round(dx * CS), DY = Math.round(dy * CS);
  return paths.map(p => p.map(q => ({ X: q.X + DX, Y: q.Y + DY })));
}

// Every edge cut into pieces no longer than step mm, before a bending map.
function densify(paths, step, closed = true) {
  const out = [], S = step * CS;
  for (const p of paths) {
    const q = [], n = p.length, m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const a = p[i], b = p[(i + 1) % n], k = Math.max(1, Math.ceil(Math.hypot(b.X - a.X, b.Y - a.Y) / S));
      for (let j = 0; j < k; j++) q.push({ X: a.X + (b.X - a.X) * j / k, Y: a.Y + (b.Y - a.Y) * j / k });
    }
    if (!closed && n) q.push(p[n - 1]);
    out.push(q);
  }
  return out;
}

function normalise(path) {
  return ClipperLib.Clipper.Orientation(path) ? path : path.slice().reverse();
}
////////////////////////////////////////////////////////////////////////////////////////
// Tilings
//
// Every tiling is a list of convex polygons with edges one unit long, counter-clockwise
// (their signed area positive). The periodic ones are a cell of polygons repeated over a
// lattice a, b; the quasicrystal is de Bruijn's multigrid — n families of parallel lines,
// and for every crossing of two of them a rhomb whose corners are the sums of the unit
// vectors of the families, each counted by the strip of its family the crossing lies in.

const SQ2 = Math.SQRT2, SQ3 = Math.sqrt(3);

function ngon(cx, cy, n, R, a0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = rad(a0 + 360 * i / n);
    out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
  }
  return out;
}
const R_OF = n => 1 / (2 * Math.sin(Math.PI / n));     // circumradius of a regular n-gon of side 1
const r_OF = n => 1 / (2 * Math.tan(Math.PI / n));     // its inradius

const PERIODIC = {
  'squares 4.4.4.4': () => ({ a: [1, 0], b: [0, 1], cell: [ngon(0, 0, 4, R_OF(4), 45)] }),
  'hexagons 6.6.6': () => ({ a: [SQ3, 0], b: [SQ3 / 2, 1.5], cell: [ngon(0, 0, 6, 1, 30)] }),
  'triangles 3.3.3.3.3.3': () => ({ a: [1, 0], b: [0.5, SQ3 / 2],
    cell: [[[0, 0], [1, 0], [0.5, SQ3 / 2]], [[1, 0], [1.5, SQ3 / 2], [0.5, SQ3 / 2]]] }),
  'octagons 4.8.8': () => {
    const s = 1 + SQ2;
    return { a: [s, 0], b: [0, s], cell: [ngon(0, 0, 8, R_OF(8), 22.5), ngon(s / 2, s / 2, 4, R_OF(4), 0)] };
  },
  'dodecagons 3.12.12': () => {
    const r = r_OF(12), a = [2 * r, 0], b = [r, SQ3 * r], g = [(a[0] + b[0]) / 3, (a[1] + b[1]) / 3];
    return { a, b, cell: [ngon(0, 0, 12, R_OF(12), 15), ngon(g[0], g[1], 3, R_OF(3), 30), ngon(2 * g[0], 2 * g[1], 3, R_OF(3), 90)] };
  },
  'dodecagons 4.6.12': () => {
    const D = 3 + SQ3, a = [D, 0], b = [D / 2, D * SQ3 / 2], g = [(a[0] + b[0]) / 3, (a[1] + b[1]) / 3];
    return { a, b, cell: [
      ngon(0, 0, 12, R_OF(12), 15),
      ngon(a[0] / 2, a[1] / 2, 4, R_OF(4), 45), ngon(b[0] / 2, b[1] / 2, 4, R_OF(4), 15),
      ngon((b[0] - a[0]) / 2, (b[1] - a[1]) / 2, 4, R_OF(4), 75),
      ngon(g[0], g[1], 6, 1, 0), ngon(2 * g[0], 2 * g[1], 6, 1, 0)] };
  },
  'hexagons and triangles 3.6.3.6': () => ({ a: [SQ3, 1], b: [0, 2],
    cell: [ngon(0, 0, 6, 1, 30), ngon(2 / SQ3, 0, 3, R_OF(3), 0), ngon(1 / SQ3, 1, 3, R_OF(3), 60)] }),
  'hexagons and squares 3.4.6.4': () => {
    const h = SQ3 + 1, cell = [ngon(0, 0, 6, 1, 0)], t = 1 + R_OF(3);
    for (const d of [30, 90, 150]) cell.push(ngon(h / 2 * Math.cos(rad(d)), h / 2 * Math.sin(rad(d)), 4, R_OF(4), d + 45));
    cell.push(ngon(t, 0, 3, R_OF(3), 180), ngon(t * Math.cos(rad(60)), t * Math.sin(rad(60)), 3, R_OF(3), 240));
    return { a: [h * SQ3 / 2, h / 2], b: [0, h], cell };
  },
  'rhombs, three to a hexagon': () => {
    const v = ngon(0, 0, 6, 1, 30), o = [0, 0];
    return { a: [SQ3, 0], b: [SQ3 / 2, 1.5], cell: [[o, v[0], v[1], v[2]], [o, v[2], v[3], v[4]], [o, v[4], v[5], v[0]]] };
  },
};
const TILINGS = [QUASI].concat(Object.keys(PERIODIC));

function polyArea(v) {
  let a = 0;
  for (let i = 0, n = v.length; i < n; i++) {
    const p = v[i], q = v[(i + 1) % n];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

function polyMid(v) {
  let x = 0, y = 0;
  for (const p of v) { x += p[0]; y += p[1]; }
  return [x / v.length, y / v.length];
}

// The tiles of a periodic tiling whose middles lie in a box of the plane (in units).
function periodicTiles(T, box) {
  const [ax, ay] = T.a, [bx, by] = T.b, det = ax * by - ay * bx;
  let i0 = Infinity, i1 = -Infinity, j0 = Infinity, j1 = -Infinity;
  for (const [x, y] of [[box.x0, box.y0], [box.x1, box.y0], [box.x1, box.y1], [box.x0, box.y1]]) {
    const i = (x * by - y * bx) / det, j = (ax * y - ay * x) / det;
    i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
  }
  const mids = T.cell.map(polyMid), areas = T.cell.map(polyArea), out = [];
  for (let i = Math.floor(i0) - 1; i <= Math.ceil(i1) + 1; i++) {
    for (let j = Math.floor(j0) - 1; j <= Math.ceil(j1) + 1; j++) {
      const ox = i * ax + j * bx, oy = i * ay + j * by;
      for (let k = 0; k < T.cell.length; k++) {
        const cx = mids[k][0] + ox, cy = mids[k][1] + oy;
        if (cx < box.x0 || cx > box.x1 || cy < box.y0 || cy > box.y1) continue;
        out.push({ v: T.cell[k].map(p => [p[0] + ox, p[1] + oy]), c: [cx, cy], area: areas[k] });
        if (out.length >= MAX_TILES) { NOTES.capped = true; return out; }
      }
    }
  }
  return out;
}

// The families of the multigrid: n directions round half a turn (even n) or a whole one
// (odd n, as Penrose's five), and where each family stands.
function quasiFamilies() {
  const s = settings, n = clamp(Math.round(s.folds), 3, 13), odd = n % 2 === 1, E = [], G = [];
  const r = rng(911);
  for (let j = 0; j < n; j++) {
    const a = (odd ? 2 : 1) * Math.PI * j / n;
    E.push([Math.cos(a), Math.sin(a)]);
    // a hair of difference between families keeps three lines from meeting in one point
    G.push(s.offsets === 'random' ? r() : s.shift / 100 + (j + 1) * 1.37e-7);
  }
  return { n, E, G };
}

function quasiTiles(box) {
  const { n, E, G } = quasiFamilies(), out = [];
  let R = 0;
  for (const [x, y] of [[box.x0, box.y0], [box.x1, box.y0], [box.x1, box.y1], [box.x0, box.y1]]) R = Math.max(R, Math.hypot(x, y));
  // a corner of the tiling lies near n/2 · p, the crossing p it was made from
  const Rp = 2 * R / n + 2, Rp2 = Rp * Rp;
  for (let j = 0; j < n; j++) {
    for (let m = j + 1; m < n; m++) {
      const [ejx, ejy] = E[j], [emx, emy] = E[m], det = ejx * emy - ejy * emx;
      if (Math.abs(det) < 1e-9) continue;
      const k1a = Math.floor(-Rp - G[j]), k1b = Math.ceil(Rp - G[j]);
      const k2a = Math.floor(-Rp - G[m]), k2b = Math.ceil(Rp - G[m]);
      for (let k1 = k1a; k1 <= k1b; k1++) {
        for (let k2 = k2a; k2 <= k2b; k2++) {
          const c1 = k1 + G[j], c2 = k2 + G[m];
          const px = (c1 * emy - c2 * ejy) / det, py = (ejx * c2 - emx * c1) / det;
          if (px * px + py * py > Rp2) continue;
          let bx = k1 * ejx + k2 * emx, by = k1 * ejy + k2 * emy;
          for (let i = 0; i < n; i++) {
            if (i === j || i === m) continue;
            const K = Math.ceil(px * E[i][0] + py * E[i][1] - G[i]);
            bx += K * E[i][0]; by += K * E[i][1];
          }
          const cx = bx + (ejx + emx) / 2, cy = by + (ejy + emy) / 2;
          if (cx < box.x0 || cx > box.x1 || cy < box.y0 || cy > box.y1) continue;
          let v = [[bx, by], [bx + ejx, by + ejy], [bx + ejx + emx, by + ejy + emy], [bx + emx, by + emy]];
          if (det < 0) v = v.reverse();
          out.push({ v, c: [cx, cy], area: Math.abs(det) });
          if (out.length >= MAX_TILES) { NOTES.capped = true; return out; }
        }
      }
    }
  }
  return out;
}

////////////////////////////////////////////////////////////////////////////////////////
// The plane
//
// Three places a point has. In units of the tiling (an edge is 1); in F, the flat plane in
// millimetres where the straps are built — the tiling scaled, turned and moved over the
// picture; and on the drawing, after the plane is bent (then the zoom of the view puts it
// on the sheet). Everything with a width — straps, gaps, echoes, carved faces — is made in
// F, so it bends with the plane; solid fills and hatchings are laid after the bend, so the
// pen keeps its pitch.

let AFF = [1, 0, 0, 1, 0, 0];   // units → F
let WARP = null;                // { to(x, y), linear, rings, cx, cy, ... }
let DOMAIN = null;              // Clipper paths in F the pattern is cut to before the bend
let FBOX = null;                // the box of F that is tiled

function affTo(x, y) { const A = AFF; return [A[0] * x + A[1] * y + A[4], A[2] * x + A[3] * y + A[5]]; }

function affFrom(x, y) {
  const A = AFF, det = A[0] * A[3] - A[1] * A[2], u = x - A[4], v = y - A[5];
  return [(A[3] * u - A[1] * v) / det, (-A[2] * u + A[0] * v) / det];
}

function toSheet(x, y) { const p = WARP.to(x, y); return viewTo(p[0], p[1]); }

function boxAround(pts, grow) {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const [x, y] of pts) { b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }
  b.x0 -= grow; b.y0 -= grow; b.x1 += grow; b.y1 += grow;
  return b;
}

function boxCorners(b) { return [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]]; }

// Sets AFF, WARP, DOMAIN and FBOX for the settings; false when nothing can be drawn.
function makePlane() {
  const s = settings, cx = FR.cx, cy = FR.cy, S = FR.S;
  const pic = boxAround([viewFrom(area.x0, area.y0), viewFrom(area.x1, area.y1)], 0);
  const Rw = S * s.warpSize / 100, amt = s.warpAmount / 100;
  const far = Math.max(...boxCorners(pic).map(([x, y]) => Math.hypot(x - cx, y - cy)));
  WARP = { to: (x, y) => [x, y], linear: true, rings: null, cx, cy };
  DOMAIN = null;
  const spiral = s.warp === 'spiral' && s.tiling !== QUASI;
  NOTES.noSpiral = s.warp === 'spiral' && !spiral;
  if (spiral) return spiralPlane(cx, cy, S, far);

  const th = rad(s.patAngle), T = clamp(s.tile, 0.5, 2000), c = Math.cos(th), sn = Math.sin(th);
  AFF = [T * c, -T * sn, T * sn, T * c, cx + s.patX, cy + s.patY];
  let box = pic;
  switch (s.warp) {
    case 'ball': {
      // the plane laid on a ball from its middle: a point an arc r away seen at R sin(r/R)
      const R = Rw, L = R * Math.PI / 2 * 0.97;
      WARP.to = (x, y) => {
        const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
        if (r < 1e-12) return [cx, cy];
        const k = R * Math.sin(Math.min(r, L) / R) / r;
        return [cx + dx * k, cy + dy * k];
      };
      WARP.linear = false; WARP.rings = [R]; WARP.ball = R;
      box = { x0: cx - L, y0: cy - L, x1: cx + L, y1: cy + L };
      DOMAIN = [circlePath(cx, cy, L)];
      break;
    }
    case 'lens': {
      const R = Rw, a = Math.max(-0.9, amt);
      WARP.to = (x, y) => {
        const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
        if (r >= R || r < 1e-12) return [x, y];
        const k = (1 + a) / (1 + a * r / R);
        return [cx + dx * k, cy + dy * k];
      };
      WARP.linear = false; WARP.rings = [R];
      box = boxAround(boxCorners(pic).concat([[cx - R, cy - R], [cx + R, cy + R]]), 0);
      break;
    }
    case 'swirl': {
      const R = Rw, a = amt * 2 * Math.PI;
      WARP.to = (x, y) => {
        const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
        if (r >= R) return [x, y];
        const t = 1 - r / R, an = a * t * t, c2 = Math.cos(an), s2 = Math.sin(an);
        return [cx + dx * c2 - dy * s2, cy + dx * s2 + dy * c2];
      };
      WARP.linear = false; WARP.rings = [R];
      box = boxAround(boxCorners(pic).concat([[cx - Math.min(R, far), cy - Math.min(R, far)], [cx + Math.min(R, far), cy + Math.min(R, far)]]), 0);
      break;
    }
    case 'waves': {
      const L = Math.max(5, Rw), A = clamp(amt, -1, 1) * L / (2 * Math.PI) * 0.9;
      WARP.to = (x, y) => [x + A * Math.sin(2 * Math.PI * (y - cy) / L), y + A * Math.sin(2 * Math.PI * (x - cx) / L)];
      WARP.linear = false;
      box = boxAround(boxCorners(pic), Math.abs(A));
      break;
    }
  }
  FBOX = box;
  return true;
}

// The spiral: the plane is a strip of the tiling one period v long, wound once round the
// middle by w = exp(2πi z / v). A period of the tiling round, any number of rows climbing in
// a turn (v = m·a + k·b); in towards the middle every ring is smaller than the last by the
// same ratio, for ever — drawn until a tile is smaller than the smallest asked.
function spiralPlane(cx, cy, S, far) {
  const s = settings, T = PERIODIC[s.tiling]();
  const m = Math.max(1, Math.round(s.spiralAround)), k = Math.round(s.spiralTwist);
  const vx = m * T.a[0] + k * T.b[0], vy = m * T.a[1] + k * T.b[1], vl = Math.hypot(vx, vy);
  const Rref = S / 2, Tsp = 2 * Math.PI * Rref / vl;
  AFF = [Tsp, 0, 0, Tsp, s.patX, s.patY];
  const Rout = far * 1.02, rmin = Math.max(s.spiralMin * vl / (2 * Math.PI), 1e-3);
  if (rmin >= Rout) { NOTES.empty = 'The smallest tile asked for is larger than the picture.'; return false; }
  const b1 = Math.log(Rout / rmin) / (2 * Math.PI);
  const Vx = Tsp * vx, Vy = Tsp * vy, V2 = Vx * Vx + Vy * Vy, rot = rad(s.patAngle);
  WARP.to = (x, y) => {
    const za = (x * Vx + y * Vy) / V2, zb = (y * Vx - x * Vy) / V2;
    const r = Rout * Math.exp(-2 * Math.PI * zb), an = 2 * Math.PI * za + rot;
    return [cx + r * Math.cos(an), cy + r * Math.sin(an)];
  };
  WARP.linear = false; WARP.rings = [rmin]; WARP.rmin = rmin;
  const Z = (a, b) => [a * Vx - b * Vy, a * Vy + b * Vx];
  const corners = [Z(0, 0), Z(1, 0), Z(1, b1), Z(0, b1)];
  DOMAIN = [normalise(corners.map(p => P(p[0], p[1])))];
  FBOX = boxAround(corners, Tsp * 2);
  return true;
}

////////////////////////////////////////////////////////////////////////////////////////
// The change across the sheet
//
// A number from 0 to 1 for every place of the drawing; the angle of contact and the gap
// between the rays of an edge go from their first value at 0 to their second at 1. It is
// read on the drawing, after the bend, so the spiral's rings agree with one another.

function morphCentre() {
  const s = settings;
  return [FR.cx + s.morphX / 100 * FR.hw, FR.cy + s.morphY / 100 * FR.hh];
}

function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (i, j) => hash01(i, j, 4021);
  return mix(mix(h(xi, yi), h(xi + 1, yi), u), mix(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}

function morphAt(x, y) {
  const s = settings;
  switch (s.morph) {
    case 'across': {
      const a = rad(s.morphAngle), c = Math.cos(a), sn = Math.sin(a);
      const e = FR.hw * Math.abs(c) + FR.hh * Math.abs(sn);
      return sstep(-e, e, (x - FR.cx) * c + (y - FR.cy) * sn);
    }
    case 'from the middle': {
      const [mx, my] = morphCentre();
      let far = 0;
      for (const [px, py] of [[FR.cx - FR.hw, FR.cy - FR.hh], [FR.cx + FR.hw, FR.cy - FR.hh], [FR.cx + FR.hw, FR.cy + FR.hh], [FR.cx - FR.hw, FR.cy + FR.hh]]) {
        far = Math.max(far, Math.hypot(px - mx, py - my));
      }
      return sstep(0, far, Math.hypot(x - mx, y - my));
    }
    case 'rings': {
      const [mx, my] = morphCentre();
      return 0.5 - 0.5 * Math.cos(2 * Math.PI * Math.hypot(x - mx, y - my) / Math.max(1, s.morphWave));
    }
    case 'waves': {
      const a = rad(s.morphAngle);
      return 0.5 - 0.5 * Math.cos(2 * Math.PI * ((x - FR.cx) * Math.cos(a) + (y - FR.cy) * Math.sin(a)) / Math.max(1, s.morphWave));
    }
    case 'noise': {
      const L = Math.max(1, s.morphWave), n = 0.65 * noise2(x / L, y / L) + 0.35 * noise2(x / L * 2.3 + 17.1, y / L * 2.3 - 5.7);
      return sstep(0.25, 0.75, n);
    }
    default: return 0;
  }
}

// The angle (radians) and the rays' gap (a fraction of half the edge) at the middle of an
// edge, given in units of the tiling.
function contactAt(ux, uy) {
  const s = settings;
  if (s.morph === 'none') return [rad(clamp(s.theta, 4, 88)), clamp(s.delta, 0, 95) / 100];
  const [fx, fy] = affTo(ux, uy), [x, y] = WARP.to(fx, fy), f = morphAt(x, y);
  return [rad(clamp(mix(s.theta, s.theta2, f), 4, 88)), clamp(mix(s.delta, s.delta2, f), 0, 95) / 100];
}

////////////////////////////////////////////////////////////////////////////////////////
// Hankin's rays
//
// From the middle of every edge (or from two places either side of it, the gap apart) two
// rays go into the tile at the angle of contact, one leaning to each end of the edge. In
// each tile the rays are paired — one leaning forward with one leaning back — cheapest
// first, by how far both run before they meet, and only where they meet inside the tile.
// A ray that finds nobody is left out. At the edge the rays of the two tiles meet: with no
// gap, two straight lines cross there; with a gap, one line bends back off the edge.

let RAYS = null;

function layRays(tiles) {
  const X = [], Y = [], DX = [], DY = [], TI = [];
  const cand = [];
  let unpaired = 0;
  const MATE = [], MX = [], MY = [];
  for (let ti = 0; ti < tiles.length; ti++) {
    const v = tiles[ti].v, n = v.length, base = X.length;
    for (let i = 0; i < n; i++) {
      const a = v[i], b = v[(i + 1) % n];
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const el = Math.hypot(tx, ty);
      tx /= el; ty /= el;
      const nx = -ty, ny = tx, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const [th, dl] = contactAt(mx, my);
      const c = Math.cos(th), sn = Math.sin(th), d = dl * el / 2;
      // forward: leans toward b
      X.push(mx + d * tx); Y.push(my + d * ty); DX.push(c * tx + sn * nx); DY.push(c * ty + sn * ny); TI.push(ti);
      // back: leans toward a
      X.push(mx - d * tx); Y.push(my - d * ty); DX.push(-c * tx + sn * nx); DY.push(-c * ty + sn * ny); TI.push(ti);
      MATE.push(-1, -1); MX.push(0, 0); MY.push(0, 0);
    }
    cand.length = 0;
    for (let i = 0; i < n; i++) {
      const A = base + 2 * i;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const B = base + 2 * j + 1;
        const den = DX[A] * DY[B] - DY[A] * DX[B], wx = X[B] - X[A], wy = Y[B] - Y[A];
        let ta, tb;
        if (Math.abs(den) < 1e-9) {
          // parallel: only on one line, facing each other — they meet halfway
          if (Math.abs(wx * DY[A] - wy * DX[A]) > 1e-7 || DX[A] * DX[B] + DY[A] * DY[B] > -0.999) continue;
          ta = tb = (wx * DX[A] + wy * DY[A]) / 2;
        } else {
          ta = (wx * DY[B] - wy * DX[B]) / den;
          tb = (wx * DY[A] - wy * DX[A]) / den;
        }
        if (!(ta > 1e-7) || !(tb > 1e-7)) continue;
        const px = X[A] + ta * DX[A], py = Y[A] + ta * DY[A];
        if (!insideTile(v, px, py)) continue;
        cand.push([ta + tb, A, B, px, py]);
      }
    }
    cand.sort((p, q) => p[0] - q[0]);
    for (const [, A, B, px, py] of cand) {
      if (MATE[A] >= 0 || MATE[B] >= 0) continue;
      MATE[A] = B; MATE[B] = A;
      MX[A] = MX[B] = px; MY[A] = MY[B] = py;
    }
    for (let r = base; r < X.length; r++) if (MATE[r] < 0) unpaired++;
  }
  NOTES.unpaired = unpaired;
  const N = X.length;
  // the rays of the two tiles of an edge, met where they leave it: straightest first
  const LINK = new Int32Array(N).fill(-1), groups = new Map();
  for (let r = 0; r < N; r++) {
    if (MATE[r] < 0) continue;
    const key = Math.round(X[r] * 2e4) + ',' + Math.round(Y[r] * 2e4);
    const g = groups.get(key);
    if (g) g.push(r); else groups.set(key, [r]);
  }
  const quads = [];
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const pairs = [];
    for (let i = 0; i < g.length; i++) {
      for (let j = i + 1; j < g.length; j++) {
        const a = g[i], b = g[j];
        if (TI[a] === TI[b]) continue;
        pairs.push([DX[a] * DX[b] + DY[a] * DY[b], a, b]);
      }
    }
    pairs.sort((p, q) => p[0] - q[0]);
    const made = [];
    for (const [, a, b] of pairs) {
      if (LINK[a] >= 0 || LINK[b] >= 0) continue;
      LINK[a] = b; LINK[b] = a;
      made.push(a);
    }
    if (made.length === 2) quads.push(made);
  }
  RAYS = { X, Y, DX, DY, TI, MATE, MX, MY, LINK, N, quads };
  return RAYS;
}

function insideTile(v, x, y) {
  for (let i = 0, n = v.length; i < n; i++) {
    const a = v[i], b = v[(i + 1) % n];
    if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < -1e-7) return false;
  }
  return true;
}

////////////////////////////////////////////////////////////////////////////////////////
// Straps
//
// A strap is followed ray by ray: out of an edge to where its ray meets its partner, back
// along the partner to its edge, over into the next tile, and so on — until it comes back
// to where it began, or runs off the tiling. Its points are carried into F, and so is its
// length so far at every point, which is how a place on it is named from now on.

function walkStraps() {
  const R = RAYS, N = R.N, seen = new Uint8Array(N), list = [];
  const juncS = new Int32Array(N).fill(-1), juncV = new Int32Array(N);
  const go = r0 => {
    const xs = [R.X[r0]], ys = [R.Y[r0]], si = list.length;
    let r = r0, closed = false;
    if (R.LINK[r0] >= 0) { juncS[r0] = si; juncV[r0] = 0; }
    for (let guard = 0; guard <= N; guard++) {
      seen[r] = 1;
      xs.push(R.MX[r]); ys.push(R.MY[r]);
      const m = R.MATE[r];
      seen[m] = 1;
      xs.push(R.X[m]); ys.push(R.Y[m]);
      juncS[m] = si; juncV[m] = xs.length - 1;
      const nx = R.LINK[m];
      if (nx < 0) break;
      if (nx === r0) { closed = true; xs[xs.length - 1] = xs[0]; ys[ys.length - 1] = ys[0]; juncV[m] = 0; break; }
      juncS[nx] = si; juncV[nx] = xs.length - 1;
      r = nx;
    }
    list.push({ xs, ys, closed });
  };
  for (let r = 0; r < N; r++) if (R.MATE[r] >= 0 && R.LINK[r] < 0 && !seen[r]) go(r);
  for (let r = 0; r < N; r++) if (R.MATE[r] >= 0 && !seen[r]) go(r);
  // into F, with the length along
  const straps = list.map(st => {
    const n = st.xs.length, X = new Float64Array(n), Y = new Float64Array(n), U = new Float64Array(n);
    for (let i = 0; i < n; i++) { const [x, y] = affTo(st.xs[i], st.ys[i]); X[i] = x; Y[i] = y; }
    if (st.closed) { X[n - 1] = X[0]; Y[n - 1] = Y[0]; }
    for (let i = 1; i < n; i++) U[i] = U[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
    return { X, Y, U, closed: st.closed, L: U[n - 1], under: [] };
  });
  return { straps, juncS, juncV };
}

////////////////////////////////////////////////////////////////////////////////////////
// Crossings, and over and under
//
// Two straps cross where two rays of a tile cross before they meet their partners, and on
// every edge where the rays of the two tiles go straight through. Each crossing is two
// passes, one on each strap. Over and under alternate along every strap and differ at every
// crossing — a two-colouring of the passes, found by walking them; where the straps do not
// allow it (an odd loop) the walk gives up at one crossing and says so.

function passOf(st, i, t) {
  // where on the strap: the length along, and its direction there
  const X = st.X, Y = st.Y, n = X.length;
  let a = i, b = i + 1;
  if (t <= 0) {
    // at a point: the direction through it
    a = i > 0 ? i - 1 : (st.closed ? n - 2 : i);
    b = i < n - 1 ? i + 1 : (st.closed ? 1 : i);
  }
  let dx = X[b] - X[a], dy = Y[b] - Y[a];
  const l = Math.hypot(dx, dy) || 1;
  dx /= l; dy /= l;
  const u = t <= 0 ? st.U[i] : st.U[i] + t * (st.U[i + 1] - st.U[i]);
  return { u, dx, dy };
}

function findCrossings(straps, juncS, juncV, cell) {
  const PS = [], PU = [], PX = [], PY = [], PDX = [], PDY = [];
  const add = (s1, p1, s2, p2, x, y) => {
    PS.push(s1, s2); PU.push(p1.u, p2.u); PX.push(x, x); PY.push(y, y);
    PDX.push(p1.dx, p2.dx); PDY.push(p1.dy, p2.dy);
  };
  // on the edges: two straight lines through one point
  const R = RAYS;
  for (const [a, b] of R.quads) {
    const s1 = juncS[a], s2 = juncS[b];
    if (s1 < 0 || s2 < 0) continue;
    const A = straps[s1], B = straps[s2], v1 = juncV[a], v2 = juncV[b];
    const p1 = passOf(A, v1, 0), p2 = passOf(B, v2, 0);
    const cr = p1.dx * p2.dy - p1.dy * p2.dx;
    if (Math.abs(cr) < 0.02) continue;
    // the other strap's points either side lie either side of this one
    const nb = B.X.length;
    const bp = v2 > 0 ? v2 - 1 : (B.closed ? nb - 2 : -1), bn = v2 < nb - 1 ? v2 + 1 : (B.closed ? 1 : -1);
    if (bp < 0 || bn < 0) continue;
    const x0 = A.X[v1], y0 = A.Y[v1];
    const sp = p1.dx * (B.Y[bp] - y0) - p1.dy * (B.X[bp] - x0), sq = p1.dx * (B.Y[bn] - y0) - p1.dy * (B.X[bn] - x0);
    if (sp * sq >= 0) continue;
    add(s1, p1, s2, p2, x0, y0);
  }
  // inside the tiles: every piece against every other in the same cell of a grid
  const grid = new Map(), inv = 1 / cell;
  straps.forEach((st, si) => {
    const X = st.X, Y = st.Y;
    for (let i = 0; i + 1 < X.length; i++) {
      const gx0 = Math.floor(Math.min(X[i], X[i + 1]) * inv), gx1 = Math.floor(Math.max(X[i], X[i + 1]) * inv);
      const gy0 = Math.floor(Math.min(Y[i], Y[i + 1]) * inv), gy1 = Math.floor(Math.max(Y[i], Y[i + 1]) * inv);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gy = gy0; gy <= gy1; gy++) {
          const k = gx * 1048576 + gy;
          const g = grid.get(k);
          if (g) g.push(si, i); else grid.set(k, [si, i]);
        }
      }
    }
  });
  for (const [k, g] of grid) {
    for (let p = 0; p < g.length; p += 2) {
      const s1 = g[p], i = g[p + 1], A = straps[s1];
      const ax = A.X[i], ay = A.Y[i], bx = A.X[i + 1], by = A.Y[i + 1], rx = bx - ax, ry = by - ay;
      for (let q = p + 2; q < g.length; q += 2) {
        const s2 = g[q], j = g[q + 1];
        if (s1 === s2) {
          const n = A.X.length - 1;
          if (Math.abs(i - j) <= 1 || (A.closed && Math.abs(i - j) === n - 1)) continue;
        }
        const B = straps[s2];
        const cx = B.X[j], cy = B.Y[j], sx = B.X[j + 1] - cx, sy = B.Y[j + 1] - cy;
        const den = rx * sy - ry * sx;
        if (Math.abs(den) < 1e-12) continue;
        const wx = cx - ax, wy = cy - ay;
        const t = (wx * sy - wy * sx) / den, u = (wx * ry - wy * rx) / den;
        if (t <= 1e-7 || t >= 1 - 1e-7 || u <= 1e-7 || u >= 1 - 1e-7) continue;
        const x = ax + t * rx, y = ay + t * ry;
        if (Math.floor(x * inv) * 1048576 + Math.floor(y * inv) !== k) continue;
        add(s1, passOf(A, i, t), s2, passOf(B, j, u), x, y);
      }
    }
  }
  return { PS, PU, PX, PY, PDX, PDY, n: PS.length };
}

function weave(straps, C) {
  const n = C.n, over = new Int8Array(n).fill(-1);
  const along = straps.map(() => []);
  for (let p = 0; p < n; p++) along[C.PS[p]].push(p);
  const nextOf = new Int32Array(n).fill(-1), prevOf = new Int32Array(n).fill(-1);
  along.forEach((list, si) => {
    list.sort((a, b) => C.PU[a] - C.PU[b]);
    for (let k = 0; k + 1 < list.length; k++) { nextOf[list[k]] = list[k + 1]; prevOf[list[k + 1]] = list[k]; }
    if (straps[si].closed && list.length > 1) { nextOf[list[list.length - 1]] = list[0]; prevOf[list[0]] = list[list.length - 1]; }
  });
  let conflicts = 0;
  const queue = new Int32Array(n);
  for (let p0 = 0; p0 < n; p0++) {
    if (over[p0] >= 0) continue;
    over[p0] = 1;
    let h = 0, t = 0;
    queue[t++] = p0;
    while (h < t) {
      const p = queue[h++], want = 1 - over[p];
      for (const q of [p ^ 1, nextOf[p], prevOf[p]]) {
        if (q < 0 || q === p) continue;
        if (over[q] < 0) { over[q] = want; queue[t++] = q; }
        else if (over[q] !== want) conflicts++;
      }
    }
  }
  NOTES.conflicts = Math.round(conflicts / 2);
  return { over, nextOf, prevOf };
}

////////////////////////////////////////////////////////////////////////////////////////
// The lines of a strap, and the gaps where it goes under
//
// A strap of several lines is drawn as lines beside its middle, mitred at its corners, a
// point for every point of the middle so a place along any of them is named by the same
// length. Where the strap goes under, every line of it is cut away wherever it is closer
// than the half width and the gap to the middle of the strap going over.

function offsetLine(st, d) {
  const X = st.X, Y = st.Y, U = st.U, n = X.length, closed = st.closed;
  if (d === 0) return { x: Array.from(X), y: Array.from(Y), u: Array.from(U) };
  const ox = [], oy = [], ou = [];
  const last = closed ? n - 1 : n;
  for (let i = 0; i < last; i++) {
    let pi = i - 1;
    const ni = i + 1;
    if (closed && pi < 0) pi = n - 2;
    let ax = 0, ay = 0, bx = 0, by = 0, has = 0;
    if (pi >= 0) { ax = X[i] - X[pi]; ay = Y[i] - Y[pi]; const l = Math.hypot(ax, ay); if (l > 1e-12) { ax /= l; ay /= l; has |= 1; } }
    if (ni < n) { bx = X[ni] - X[i]; by = Y[ni] - Y[i]; const l = Math.hypot(bx, by); if (l > 1e-12) { bx /= l; by /= l; has |= 2; } }
    if (!(has & 1)) { ax = bx; ay = by; }
    if (!(has & 2)) { bx = ax; by = ay; }
    const cross = ax * by - ay * bx, dot = ax * bx + ay * by;
    if (Math.abs(cross) < 1e-9 && dot > 0) { ox.push(X[i] - ay * d); oy.push(Y[i] + ax * d); ou.push(U[i]); continue; }
    let mx = -ay - by, my = ax + bx;
    const ml = Math.hypot(mx, my);
    const inner = d * cross > 0;
    if (ml > 1e-9) { mx /= ml; my /= ml; }
    const ch = ml > 1e-9 ? mx * -ay + my * ax : 0;
    if (inner && ch > 0.02) {
      // the inner corner: where the two lines beside the arms meet, however far in
      ox.push(X[i] + mx * d / ch); oy.push(Y[i] + my * d / ch); ou.push(U[i]);
    } else if (!inner && ch > 0.5) {
      ox.push(X[i] + mx * d / ch); oy.push(Y[i] + my * d / ch); ou.push(U[i]);
    } else {
      // a mitre longer than twice the offset is bevelled
      ox.push(X[i] - ay * d, X[i] - by * d); oy.push(Y[i] + ax * d, Y[i] + bx * d); ou.push(U[i], U[i]);
    }
  }
  if (closed) { ox.push(ox[0]); oy.push(oy[0]); ou.push(st.L); }
  untangle(ox, oy, ou);
  return { x: ox, y: oy, u: ou };
}

// A line beside a sharp corner crosses itself where its two arms are shorter than the
// offset asks; the loop between the two pieces that cross is cut out.
function untangle(xs, ys, us) {
  const W = 14;
  for (let i = 0; i + 1 < xs.length; i++) {
    const ax = xs[i], ay = ys[i], rx = xs[i + 1] - ax, ry = ys[i + 1] - ay;
    for (let j = Math.min(xs.length - 2, i + W); j >= i + 2; j--) {
      const cx = xs[j], cy = ys[j], sx = xs[j + 1] - cx, sy = ys[j + 1] - cy;
      const den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-14) continue;
      const wx = cx - ax, wy = cy - ay, t = (wx * sy - wy * sx) / den, v = (wx * ry - wy * rx) / den;
      if (t <= 0 || t >= 1 || v <= 0 || v >= 1) continue;
      const px = ax + t * rx, py = ay + t * ry, pu = us[i] + t * (us[i + 1] - us[i]);
      xs.splice(i + 1, j - i, px); ys.splice(i + 1, j - i, py); us.splice(i + 1, j - i, pu);
      break;
    }
  }
}

// The piece of a line between lengths a and b along its strap.
function subLine(ln, a, b) {
  const lx = ln.x, ly = ln.y, U = ln.u, n = U.length, xs = [], ys = [];
  if (b <= a) return null;
  let lo = 0, hi = n - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (U[m] <= a) lo = m; else hi = m - 1; }
  let i = Math.min(lo, n - 2);
  const at = (k, u) => {
    const d = U[k + 1] - U[k], f = d > 0 ? clamp((u - U[k]) / d, 0, 1) : 0;
    xs.push(lx[k] + (lx[k + 1] - lx[k]) * f); ys.push(ly[k] + (ly[k + 1] - ly[k]) * f);
  };
  at(i, a);
  for (let k = i + 1; k < n && U[k] < b; k++) { xs.push(lx[k]); ys.push(ly[k]); i = k; }
  at(Math.min(i, n - 2), b);
  return xs.length >= 2 ? [xs, ys] : null;
}

// The point at length u along a line beside a strap (wrapping round a closed one).
function lineAt(st, ln, u) {
  const U = ln.u, n = U.length;
  if (st.closed) { u %= st.L; if (u < 0) u += st.L; } else u = clamp(u, 0, st.L);
  let lo = 0, hi = n - 2;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (U[m] <= u) lo = m; else hi = m - 1; }
  const d = U[lo + 1] - U[lo], f = d > 0 ? (u - U[lo]) / d : 0;
  return [ln.x[lo] + (ln.x[lo + 1] - ln.x[lo]) * f, ln.y[lo] + (ln.y[lo + 1] - ln.y[lo]) * f];
}

// The middle of a strap from length a to b, as points (wrapping round a closed one).
function strapPiece(st, a, b) {
  const xs = [], ys = [];
  if (!st.closed) { a = Math.max(0, a); b = Math.min(st.L, b); }
  const U = st.U, L = st.L, n = U.length;
  const mid = { x: st.X, y: st.Y, u: st.U };
  const push = u => { const [x, y] = lineAt(st, mid, u); xs.push(x); ys.push(y); };
  push(a);
  const k0 = st.closed ? Math.floor(a / L) : 0, k1 = st.closed ? Math.floor(b / L) : 0;
  for (let k = k0; k <= k1; k++) {
    for (let i = 0; i < n; i++) {
      const u = U[i] + k * L;
      if (u > a + 1e-9 && u < b - 1e-9) push(u);
    }
  }
  push(b);
  return [xs, ys];
}

function distToLine(xs, ys, x, y) {
  let best = Infinity;
  for (let i = 0; i + 1 < xs.length; i++) {
    const ax = xs[i], ay = ys[i], dx = xs[i + 1] - ax, dy = ys[i + 1] - ay, dd = dx * dx + dy * dy;
    let t = dd > 0 ? ((x - ax) * dx + (y - ay) * dy) / dd : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax + t * dx - x, ey = ay + t * dy - y, d = ex * ex + ey * ey;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

// Lengths along the strap where a line beside it lies under the strap going over: from the
// crossing out both ways, as far as the line stays nearer than cw to the middle of the
// other strap — measured to the other strap itself, bends and all.
function cutsOf(st, ln, unders, straps, hw, cw) {
  const cuts = [];
  for (const w of unders) {
    const o = straps[w.os];
    const reach = (cw + hw * w.cos) / w.sin;
    const [px, py] = strapPiece(o, Math.max(w.olo, w.ou - reach - cw - 2), Math.min(w.ohi, w.ou + reach + cw + 2));
    const inside = u => {
      if (u < w.lo || u > w.hi || (!st.closed && (u < 0 || u > st.L))) return false;
      const [x, y] = lineAt(st, ln, u);
      return distToLine(px, py, x, y) < cw;
    };
    if (!inside(w.u)) continue;
    const far = 3 * reach + 6, h = 0.1;
    const edge = dir => {
      let ins = w.u, out = null;
      for (let t = h; t <= far; t += h) {
        const u = w.u + dir * t;
        if (!inside(u)) { out = u; break; }
        ins = u;
      }
      if (out === null) return ins;
      for (let k = 0; k < 10; k++) { const m = (ins + out) / 2; if (inside(m)) ins = m; else out = m; }
      return ins;
    };
    const lo = edge(-1), hi = edge(1);
    if (hi > lo) cuts.push([lo, hi]);
  }
  return cuts;
}

// The line less its cuts, as pieces.
function cutLine(st, ln, cuts) {
  const L = st.L;
  if (!cuts.length) return [[ln.x, ln.y]];
  const iv = [];
  for (const [a, b] of cuts) {
    if (st.closed) {
      // onto [0, L)
      let a2 = a, b2 = b;
      while (a2 < 0) { a2 += L; b2 += L; }
      while (a2 >= L) { a2 -= L; b2 -= L; }
      if (b2 > L) { iv.push([a2, L], [0, b2 - L]); } else iv.push([a2, b2]);
    } else iv.push([Math.max(0, a), Math.min(L, b)]);
  }
  iv.sort((p, q) => p[0] - q[0]);
  const merged = [];
  for (const c of iv) {
    if (merged.length && c[0] <= merged[merged.length - 1][1] + 1e-9) merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], c[1]);
    else merged.push(c.slice());
  }
  const keep = [];
  let at = 0;
  for (const [a, b] of merged) { if (a > at + 1e-6) keep.push([at, a]); at = Math.max(at, b); }
  if (at < L - 1e-6) keep.push([at, L]);
  // a closed strap: the last piece runs on into the first
  if (st.closed && keep.length > 1 && keep[0][0] < 1e-6 && keep[keep.length - 1][1] > L - 1e-6) {
    const tail = keep.pop(), head = keep.shift();
    const p = subLine(ln, tail[0], tail[1]), q = subLine(ln, head[0], head[1]);
    const out = keep.map(([a, b]) => subLine(ln, a, b)).filter(Boolean);
    if (p && q) out.push([p[0].concat(q[0].slice(1)), p[1].concat(q[1].slice(1))]);
    else if (p) out.push(p); else if (q) out.push(q);
    return out;
  }
  return keep.map(([a, b]) => subLine(ln, a, b)).filter(Boolean);
}

////////////////////////////////////////////////////////////////////////////////////////
// What goes to the pens
//
// Lines and shapes are gathered in F by pen and layer; then cut to the domain (the strip a
// spiral is wound from, the cap a ball is wrapped in), bent onto the drawing — each piece
// halved until its middle falls on the chord within a hundredth of a millimetre — and cut to
// the frame of the picture.

let BUCKETS = null;
let CLIP = null;

function bucket(pen, lay, how) {
  const k = pen + '|' + lay + '|' + (how || '');
  let b = BUCKETS.get(k);
  if (!b) { b = { pen, lay, how, lines: [], polys: [] }; BUCKETS.set(k, b); }
  return b;
}

function putLine(pen, lay, xs, ys) { if (xs.length >= 2) bucket(pen, lay).lines.push([xs, ys]); }

function putPolys(pen, lay, how, paths) { if (paths.length) bucket(pen, lay, how).polys.push(...paths); }

const BEND_TOL = 0.01, BEND_LONG = 3;

function bendLine(xs, ys) {
  const n = xs.length, ox = [], oy = [];
  let [Ax, Ay] = toSheet(xs[0], ys[0]);
  ox.push(Ax); oy.push(Ay);
  if (WARP.linear) {
    for (let i = 1; i < n; i++) { const p = toSheet(xs[i], ys[i]); ox.push(p[0]); oy.push(p[1]); }
    return [ox, oy];
  }
  const rec = (ax, ay, Ax2, Ay2, bx, by, Bx, By, depth) => {
    const mx = (ax + bx) / 2, my = (ay + by) / 2, [Mx, My] = toSheet(mx, my);
    const ex = Mx - (Ax2 + Bx) / 2, ey = My - (Ay2 + By) / 2;
    const dx = Bx - Ax2, dy = By - Ay2;
    if (depth < 16 && (ex * ex + ey * ey > BEND_TOL * BEND_TOL || dx * dx + dy * dy > BEND_LONG * BEND_LONG)) {
      rec(ax, ay, Ax2, Ay2, mx, my, Mx, My, depth + 1);
      rec(mx, my, Mx, My, bx, by, Bx, By, depth + 1);
    } else { ox.push(Bx); oy.push(By); }
  };
  for (let i = 1; i < n; i++) {
    const [Bx, By] = toSheet(xs[i], ys[i]);
    rec(xs[i - 1], ys[i - 1], Ax, Ay, xs[i], ys[i], Bx, By, 0);
    Ax = Bx; Ay = By;
  }
  return [ox, oy];
}

function toPath(xs, ys) {
  const p = [];
  for (let i = 0; i < xs.length; i++) {
    const q = P(xs[i], ys[i]), l = p[p.length - 1];
    if (!l || l.X !== q.X || l.Y !== q.Y) p.push(q);
  }
  return p;
}

// Polylines cut to a convex polygon (every frame, the cap of the ball, the strip of the
// spiral is one): each piece kept where it is inside all the edges.
function convexOf(paths) {
  const ring = paths[0].map(q => [q.X / CS, q.Y / CS]);
  let a = 0;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; }
  if (a < 0) ring.reverse();
  const E = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], ex = q[0] - p[0], ey = q[1] - p[1];
    if (ex * ex + ey * ey > 1e-18) E.push([p[0], p[1], -ey, ex]);       // inside: n·(x − p) ≥ 0
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, cx = 0, cy = 0;
  for (const [x, y] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); cx += x; cy += y; }
  cx /= ring.length; cy /= ring.length;
  // a circle inside it: what lies within needs no edge looked at
  let r = Infinity;
  for (const [px, py, nx, ny] of E) r = Math.min(r, (nx * (cx - px) + ny * (cy - py)) / Math.hypot(nx, ny));
  return { E, x0, y0, x1, y1, cx, cy, r2: r > 0 ? r * r * 0.999 : -1 };
}

function clipConvex(lines, K) {
  const out = [];
  for (const [xs, ys] of lines) {
    let cx = null, cy = null;
    const flush = () => { if (cx && cx.length >= 2) out.push([cx, cy]); cx = cy = null; };
    for (let i = 0; i + 1 < xs.length; i++) {
      const ax = xs[i], ay = ys[i], dx = xs[i + 1] - ax, dy = ys[i + 1] - ay;
      if (Math.max(ax, ax + dx) < K.x0 || Math.min(ax, ax + dx) > K.x1 || Math.max(ay, ay + dy) < K.y0 || Math.min(ay, ay + dy) > K.y1) { flush(); continue; }
      let t0 = 0, t1 = 1, ok = true;
      const ux = ax - K.cx, uy = ay - K.cy, vx = ux + dx, vy = uy + dy;
      if (ux * ux + uy * uy < K.r2 && vx * vx + vy * vy < K.r2) {
        if (cx && cx.length) { cx.push(ax + dx); cy.push(ay + dy); } else { cx = [ax, ax + dx]; cy = [ay, ay + dy]; }
        continue;
      }
      for (const [px, py, nx, ny] of K.E) {
        const f = nx * (ax - px) + ny * (ay - py), g = nx * dx + ny * dy;
        if (Math.abs(g) < 1e-15) { if (f < 0) { ok = false; break; } continue; }
        const t = -f / g;
        if (g > 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t;
        if (t0 > t1) { ok = false; break; }
      }
      if (!ok) { flush(); continue; }
      const sx = ax + dx * t0, sy = ay + dy * t0, ex = ax + dx * t1, ey = ay + dy * t1;
      if (cx && t0 === 0) { cx.push(ex); cy.push(ey); }
      else { flush(); cx = [sx, ex]; cy = [sy, ey]; }
      if (t1 < 1) flush();
    }
    flush();
  }
  return out;
}

function fromPath(p) { return [p.map(q => q.X / CS), p.map(q => q.Y / CS)]; }

function flushBuckets() {
  const rect = settings.frame === 'rectangle';
  const KD = DOMAIN ? convexOf(DOMAIN) : null, KC = rect ? null : convexOf(CLIP);
  const keys = [...BUCKETS.keys()].sort();
  for (const k of keys) {
    const b = BUCKETS.get(k);
    PEN = b.pen; LAY = b.lay;
    if (b.lines.length) {
      let lines = b.lines;
      if (KD) lines = clipConvex(lines, KD);
      let bent = lines.map(([x, y]) => bendLine(x, y));
      if (KC) bent = clipConvex(bent, KC);
      for (const [x, y] of bent) {
        const m = simplify(x, y, x.length, SIMPLIFY / 2);
        emit(x, y, m);
      }
    }
    if (b.polys.length) {
      let polys = b.polys;
      if (DOMAIN) polys = inter(polys, DOMAIN);
      const bent = polys.map(p => {
        const [x, y] = fromPath(p);
        x.push(x[0]); y.push(y[0]);
        const [bx, by] = bendLine(x, y);
        const m = WARP.linear ? bx.length : simplify(bx, by, bx.length, 0.006);
        bx.length = by.length = m - 1;
        return toPath(bx, by);
      });
      const fit = inter(union(bent), CLIP);
      inkShapes(fit, b.pen, b.lay, b.how, !!drag || busy);
    }
  }
}

// A line given on the drawing (not in F): the rim of the ball, the middle of the spiral.
function putDrawn(pen, lay, xs, ys) {
  PEN = pen; LAY = lay;
  const ox = [], oy = [];
  for (let i = 0; i < xs.length; i++) { const p = viewTo(xs[i], ys[i]); ox.push(p[0]); oy.push(p[1]); }
  const parts = settings.frame === 'rectangle' ? [[ox, oy]] : clipConvex([[ox, oy]], convexOf(CLIP));
  for (const [x, y] of parts) emit(x, y, x.length);
}

function circleXY(cx, cy, r) {
  const n = Math.max(24, Math.ceil(2 * Math.PI / Math.acos(Math.max(-1, 1 - 0.01 / Math.max(r, 0.01)))));
  const xs = [], ys = [];
  for (let i = 0; i <= n; i++) { const a = 2 * Math.PI * i / n; xs.push(cx + r * Math.cos(a)); ys.push(cy + r * Math.sin(a)); }
  return [xs, ys];
}

////////////////////////////////////////////////////////////////////////////////////////
// Between the straps
//
// The plane less every strap (as wide as its outer lines and their ink, and the gap kept
// off them) falls apart into shapes. A shape that holds the middle of a tile is a star of
// that tile; one that holds a corner of the tiling is a rosette; the rest are kites, darts
// and the like.

function treeFaces(region, cut) {
  const CL = ClipperLib, c = new CL.Clipper();
  c.AddPaths(region, CL.PolyType.ptSubject, true);
  c.AddPaths(cut, CL.PolyType.ptClip, true);
  const tree = new CL.PolyTree();
  c.Execute(CL.ClipType.ctDifference, tree, NZ(), NZ());
  const out = [];
  const walk = node => {
    for (const ch of node.Childs()) {
      if (ch.IsHole()) { walk(ch); continue; }
      out.push({ outer: ch.Contour(), holes: ch.Childs().map(h => h.Contour()) });
      for (const h of ch.Childs()) walk(h);
    }
  };
  walk(tree);
  return out;
}

function strapBands(straps, half) {
  if (!(half > 0)) return [];
  const CL = ClipperLib, co = new CL.ClipperOffset(4, Math.max(0.5, half * CS * (1 - Math.cos(rad(ARC_STEP / 2)))));
  const open = [], closed = [];
  for (const st of straps) (st.closed ? closed : open).push(toPath(st.X, st.Y));
  if (open.length) co.AddPaths(open, CL.JoinType.jtMiter, CL.EndType.etOpenButt);
  if (closed.length) co.AddPaths(closed, CL.JoinType.jtMiter, CL.EndType.etClosedLine);
  const out = new CL.Paths();
  co.Execute(out, half * CS);
  return out;
}

function pointGrid(pts, cell) {
  const g = new Map(), inv = 1 / cell;
  pts.forEach((p, i) => {
    const k = Math.floor(p[0] * inv) * 1048576 + Math.floor(p[1] * inv);
    const l = g.get(k);
    if (l) l.push(i); else g.set(k, [i]);
  });
  return { g, inv };
}

function pointsIn(G, face, pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of face.outer) { if (q.X < x0) x0 = q.X; if (q.X > x1) x1 = q.X; if (q.Y < y0) y0 = q.Y; if (q.Y > y1) y1 = q.Y; }
  x0 /= CS; x1 /= CS; y0 /= CS; y1 /= CS;
  const out = [], PIP = ClipperLib.Clipper.PointInPolygon;
  for (let gx = Math.floor(x0 * G.inv); gx <= Math.floor(x1 * G.inv); gx++) {
    for (let gy = Math.floor(y0 * G.inv); gy <= Math.floor(y1 * G.inv); gy++) {
      const l = G.g.get(gx * 1048576 + gy);
      if (!l) continue;
      for (const i of l) {
        const pt = { X: Math.round(pts[i][0] * CS), Y: Math.round(pts[i][1] * CS) };
        if (PIP(pt, face.outer) !== 1) continue;
        if (face.holes.some(h => PIP(pt, h) !== 0)) continue;
        out.push(i);
      }
    }
  }
  return out;
}

// The rings of an echo: the shape pulled in by half the nib, then again and again.
function echoLines(face, pen, lay) {
  const s = settings, nib = penW(pen), g = Math.max(nib * 0.6, s.echoGap);
  let cur = offset([face.outer].concat(face.holes), -nib / 2);
  for (let k = 0; k < 600 && cur.length; k++) {
    if (s.echoMax > 0 && k >= s.echoMax) break;
    for (const p of cur) { const [x, y] = fromPath(p); x.push(x[0]); y.push(y[0]); putLine(pen, lay, x, y); }
    cur = offset(cur, -g);
  }
}

// A shape cut as a low pyramid: a face from every edge up to the middle, each shaded by the
// light — lines along its foot, closer the darker it is.
function reliefLines(face, pen, lay) {
  const s = settings, nib = penW(pen);
  const rings = offset([face.outer], -nib / 2);
  if (!rings.length || face.holes.length) { echoLines(face, pen, lay); return; }
  const az = rad(s.lightAz), el = rad(s.lightEl);
  const Lx = Math.cos(el) * Math.cos(az), Ly = Math.cos(el) * Math.sin(az), Lz = Math.sin(el);
  const pitch = Math.max(nib * 1.05, s.reliefPitch), sign = s.reliefSlope >= 0 ? 1 : -1;
  const tanS = Math.tan(rad(Math.min(80, Math.abs(s.reliefSlope))));
  for (const ring of rings) {
    const [xs, ys] = fromPath(ring), n = xs.length;
    if (n < 3) continue;
    let cx = 0, cy = 0, A = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, c = xs[i] * ys[j] - xs[j] * ys[i];
      A += c; cx += (xs[i] + xs[j]) * c; cy += (ys[i] + ys[j]) * c;
    }
    if (Math.abs(A) < 1e-9) continue;
    cx /= 3 * A; cy /= 3 * A;
    const facets = [];
    let hmin = Infinity;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ex = xs[j] - xs[i], ey = ys[j] - ys[i], el2 = Math.hypot(ex, ey);
      if (el2 < 0.02) continue;
      // from the middle out to the line of the edge
      const t = ((cx - xs[i]) * ex + (cy - ys[i]) * ey) / (el2 * el2);
      const fx = xs[i] + ex * t - cx, fy = ys[i] + ey * t - cy, h = Math.hypot(fx, fy);
      if (h < 1e-6) continue;
      facets.push({ i, j, ox: fx / h, oy: fy / h, h });
      hmin = Math.min(hmin, h);
    }
    if (!facets.length) continue;
    const H = tanS * hmin;
    const outline = [xs.concat([xs[0]]), ys.concat([ys[0]])];
    putLine(pen, lay, outline[0], outline[1]);
    for (const f of facets) {
      const sl = Math.atan2(H, f.h), sn = Math.sin(sl) * sign;
      const Nx = f.ox * sn, Ny = f.oy * sn, Nz = Math.cos(sl);
      const bright = Math.max(0, Nx * Lx + Ny * Ly + Nz * Lz);
      const tone = clamp((1 - bright - 0.08) / 0.92, 0, 1);
      if (tone < 0.12) continue;
      const gap = pitch / tone;
      const ax = xs[f.i], ay = ys[f.i], bx = xs[f.j], by = ys[f.j];
      for (let k = 0.5; k * gap < f.h * 0.97; k++) {
        const q = k * gap / f.h;
        putLine(pen, lay, [ax + (cx - ax) * q, bx + (cx - bx) * q], [ay + (cy - ay) * q, by + (cy - by) * q]);
      }
    }
    if (s.reliefRidges) {
      for (let i = 0; i < n; i++) {
        const p = (i + n - 1) % n, q = (i + 1) % n;
        const ax = xs[i] - xs[p], ay = ys[i] - ys[p], bx = xs[q] - xs[i], by = ys[q] - ys[i];
        const turn = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
        if (turn < rad(4)) continue;
        putLine(pen, lay, [xs[i], cx], [ys[i], cy]);
      }
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////
// All of it

function girih(coarse) {
  const s = settings;
  // the tiles that cover the box of F, in units
  const ub = boxAround(boxCorners(FBOX).map(([x, y]) => affFrom(x, y)), 1.5);
  const tiles = s.tiling === QUASI || !PERIODIC[s.tiling] ? quasiTiles(ub) : periodicTiles(PERIODIC[s.tiling](), ub);
  NOTES.tiles = tiles.length;
  if (!tiles.length) return;
  layRays(tiles);
  const { straps, juncS, juncV } = walkStraps();
  NOTES.straps = straps.length;
  NOTES.loops = straps.filter(st => st.closed).length;
  const unitMM = Math.hypot(AFF[0], AFF[2]);
  const strapPen = penIdx(s.strapPen), nibE = penW(strapPen);
  const k = clamp(Math.round(s.strapLines), 1, 7);
  const hw = k > 1 ? Math.max(s.strapW, nibE) / 2 : 0;

  // crossings and the weave
  const C = findCrossings(straps, juncS, juncV, Math.max(unitMM, 1));
  NOTES.crossings = C.n / 2;
  const woven = s.weave !== 'none';
  const W = woven ? weave(straps, C) : null, over = W && W.over;
  // how far along its strap a pass reaches: halfway to the passes before and after it
  const reachOf = p => {
    const st = straps[C.PS[p]], u = C.PU[p], L = st.L;
    let lo = st.closed ? u - L / 2 : -Infinity, hi = st.closed ? u + L / 2 : Infinity;
    const pp = W.prevOf[p], np = W.nextOf[p];
    if (pp >= 0 && pp !== p) { let v = C.PU[pp]; if (v > u) v -= L; lo = (u + v) / 2; }
    if (np >= 0 && np !== p) { let v = C.PU[np]; if (v < u) v += L; hi = (u + v) / 2; }
    return [lo, hi];
  };
  const cw = hw + nibE + s.crossGap;
  if (woven) {
    for (let p = 0; p < C.n; p++) {
      if (over[p]) continue;
      const q = p ^ 1, cr = C.PDX[p] * C.PDY[q] - C.PDY[p] * C.PDX[q];
      const sin = Math.max(Math.abs(cr), Math.sin(rad(12))), cos = Math.abs(C.PDX[p] * C.PDX[q] + C.PDY[p] * C.PDY[q]);
      const [lo, hi] = reachOf(p), [olo, ohi] = reachOf(q);
      straps[C.PS[p]].under.push({ u: C.PU[p], x: C.PX[p], y: C.PY[p], os: C.PS[q], ou: C.PU[q], sin, cos, lo, hi, olo, ohi });
    }
  }

  // the lines of every strap
  const offs = k === 1 ? [0] : Array.from({ length: k }, (_, i) => -hw + 2 * hw * i / (k - 1));
  const midPen = penIdx(s.midPen);
  for (const st of straps) {
    for (let i = 0; i < offs.length; i++) {
      const d = offs[i];
      const ln = offsetLine(st, d);
      const edge = k === 1 || i === 0 || i === k - 1;
      const pieces = cutLine(st, ln, cutsOf(st, ln, st.under, straps, hw, cw));
      for (const [x, y] of pieces) putLine(edge ? strapPen : midPen, edge ? L_STRAP : L_MID, x, y);
    }
  }

  const fills = [s.starFill, s.rosetteFill, s.kiteFill];
  const wantFaces = !coarse && (fills.some(f => f !== 'none') || s.tilingLines === 'between the straps');
  const faceHalf = hw + nibE / 2 + s.faceGap;
  const bands = wantFaces ? strapBands(straps, faceHalf) : [];

  // the strap filled: lines along it, a pass apart (solid) or a hatching apart, cut where
  // it goes under as its edges are — a gap off the edges of the strap going over
  if (k > 1 && s.strapFill !== 'none' && !coarse) {
    const fp = penIdx(s.strapFillPen), nibF = penW(fp), inner = hw - nibE / 2 - nibF / 2;
    if (inner > 0) {
      const gap = s.strapFill === 'solid' ? Math.max(0.02, s.fillPct / 100 * nibF) : Math.max(nibF, s.hatchGap);
      const m = Math.max(1, Math.ceil(2 * inner / gap));
      const cwf = hw + nibE / 2 + s.crossGap + nibF / 2;
      for (const st of straps) {
        for (let i = 0; i <= m; i++) {
          const d = -inner + 2 * inner * i / m;
          const ln = offsetLine(st, d);
          for (const [x, y] of cutLine(st, ln, cutsOf(st, ln, st.under, straps, hw, cwf))) putLine(fp, L_SFILL, x, y);
        }
      }
    }
  }

  // between the straps
  if (wantFaces) {
    // beyond the picture by a tile, so no shape that shows is cut by the end of the plane
    const g = DOMAIN ? 0 : unitMM * 1.2;
    const region = [rectPath(FBOX.x0 - g, FBOX.y0 - g, FBOX.x1 + g, FBOX.y1 + g)];
    const faces = treeFaces(region, bands);
    const centres = tiles.map(t => affTo(t.c[0], t.c[1]));
    const corners = [], seenK = new Set();
    for (const t of tiles) {
      for (const p of t.v) {
        const key = Math.round(p[0] * 2e4) + ',' + Math.round(p[1] * 2e4);
        if (seenK.has(key)) continue;
        seenK.add(key);
        corners.push(affTo(p[0], p[1]));
      }
    }
    const cell = Math.max(unitMM, 0.5);
    const GC = pointGrid(centres, cell), GV = pointGrid(corners, cell);
    let amin = Infinity, amax = -Infinity;
    for (const t of tiles) { amin = Math.min(amin, t.area); amax = Math.max(amax, t.area); }
    const pens = [penIdx(s.starPen), penIdx(s.rosettePen), penIdx(s.kitePen)], lays = [L_STARS, L_ROS, L_KITES];
    const counts = [0, 0, 0];
    for (const f of faces) {
      let kind = 2;
      const inC = pointsIn(GC, f, centres);
      if (inC.length) {
        kind = 0;
        const a = tiles[inC[0]].area;
        if (s.starOf === 'the largest tiles' && a < amax * 0.98) kind = -1;
        if (s.starOf === 'the smallest tiles' && a > amin * 1.02) kind = -1;
      } else if (pointsIn(GV, f, corners).length) kind = 1;
      if (kind >= 0) counts[kind]++;
      if (kind < 0) continue;
      const how = fills[kind];
      if (how === 'none') continue;
      if (s.fillShare < 100) {
        let mx = 0, my = 0;
        for (const q of f.outer) { mx += q.X; my += q.Y; }
        const [wx, wy] = WARP.to(mx / f.outer.length / CS, my / f.outer.length / CS);
        if (hash01(Math.round(wx * 4), Math.round(wy * 4), 77) * 100 >= s.fillShare) continue;
      }
      const pen = pens[kind], lay = lays[kind];
      if (how === 'echo') echoLines(f, pen, lay);
      else if (how === 'relief') reliefLines(f, pen, lay);
      else putPolys(pen, lay, how, [f.outer].concat(f.holes));
    }
    NOTES.faces = faces.length;
    [NOTES.stars, NOTES.rosettes, NOTES.kites] = counts;
  }

  // the tiling itself
  if (s.tilingLines !== 'none') {
    const pen = penIdx(s.tilingPen), seenE = new Set(), lines = [];
    for (const t of tiles) {
      const n = t.v.length;
      for (let i = 0; i < n; i++) {
        const a = t.v[i], b = t.v[(i + 1) % n];
        const ka = Math.round(a[0] * 2e4) + ',' + Math.round(a[1] * 2e4), kb = Math.round(b[0] * 2e4) + ',' + Math.round(b[1] * 2e4);
        const key = ka < kb ? ka + '|' + kb : kb + '|' + ka;
        if (seenE.has(key)) continue;
        seenE.add(key);
        const A = affTo(a[0], a[1]), B = affTo(b[0], b[1]);
        lines.push([P(A[0], A[1]), P(B[0], B[1])]);
      }
    }
    const kept = s.tilingLines === 'between the straps' && bands.length ? clipLines(lines, bands, true) : lines;
    for (const p of kept) { const [x, y] = fromPath(p); putLine(pen, L_TILING, x, y); }
  }
}

////////////////////////////////////////////////////////////////////////////////////////
// Everything, in order

let VIEW = { s: 1, cx: 0, cy: 0, dx: 0, dy: 0 };

function viewTo(x, y) { return [VIEW.cx + (x - VIEW.cx) * VIEW.s + VIEW.dx, VIEW.cy + (y - VIEW.cy) * VIEW.s + VIEW.dy]; }
function viewFrom(x, y) { return [VIEW.cx + (x - VIEW.cx - VIEW.dx) / VIEW.s, VIEW.cy + (y - VIEW.cy - VIEW.dy) / VIEW.s]; }

// What the picture is cut to.
function clipShape() {
  if (settings.frame === 'rectangle') return [rectPath(area.x0, area.y0, area.x1, area.y1)];
  return [normalise(frameOutline(0).map(([x, y]) => P(x, y)))];
}

function buildShapes() {
  area = drawArea();
  NOTES = { tiles: 0, straps: 0, loops: 0, crossings: 0, faces: 0, stars: 0, rosettes: 0, kites: 0,
    unpaired: 0, conflicts: 0, lost: 0, capped: false, noSpiral: false, empty: '' };
  if (area.w < 2 || area.h < 2) return null;
  const s = settings, coarse = !!drag || busy;
  FR.cx = (area.x0 + area.x1) / 2; FR.cy = (area.y0 + area.y1) / 2;
  FR.hw = area.w / 2; FR.hh = area.h / 2; FR.S = Math.min(FR.hw, FR.hh);
  AREAS = [];
  for (let i = 0; i < SLOTS; i++) AREAS.push(penArea(i));
  SINK = makeSink();
  SEED_MIX = Math.imul((s.seed | 0) + 1, 0x2c1b3c6d);
  VIEW = { s: s.zoom / 100, cx: FR.cx, cy: FR.cy, dx: s.moveX, dy: s.moveY };
  CLIP = clipShape();
  BUCKETS = new Map();

  if (makePlane()) {
    girih(coarse);
    flushBuckets();
    const strapPen = penIdx(s.strapPen);
    if (WARP.ball) { const [x, y] = circleXY(FR.cx, FR.cy, WARP.ball); putDrawn(strapPen, L_STRAP, x, y); }
    if (WARP.rmin && s.spiralCentre !== 'empty') {
      const r = WARP.rmin;
      if (s.spiralCentre === 'solid disc') {
        const [cx, cy] = viewTo(FR.cx, FR.cy);
        inkShapes(inter([circlePath(cx, cy, r * VIEW.s)], CLIP), strapPen, L_STRAP, 'solid', coarse);
      } else { const [x, y] = circleXY(FR.cx, FR.cy, r); putDrawn(strapPen, L_STRAP, x, y); }
    }
  }
  borderLines();
  cropMarkDots();

  const S2 = SINK, parts = S2.parts.concat([S2]);
  let np = 0, ns = 0;
  for (const p of parts) { np += p.pts.length; ns += p.ink.length; }
  if (!ns) return null;
  let out = { pts: new Float64Array(np), off: new Int32Array(ns + 1), ink: new Int32Array(ns), lay: new Int32Array(ns) };
  let a = 0, b = 0;
  for (const p of parts) {
    out.pts.set(p.pts, a);
    out.ink.set(p.ink, b);
    out.lay.set(p.lay, b);
    for (let i = 1; i < p.off.length; i++) out.off[b + i] = p.off[i] + a / 2;
    a += p.pts.length; b += p.ink.length;
  }
  out = dropShort(out);
  ns = out.ink.length;
  if (s.joinStrokes && !coarse && ns <= MAX_STROKES) { out = joinStrokes(out, penW, wetOn()); ns = out.ink.length; }
  perPen = [];
  for (let i = 0; i < SLOTS; i++) perPen.push({ strokes: 0, ink: 0, downs: 0 });
  perLayer = LAYERS.map(() => ({ strokes: 0, ink: 0, pens: new Set() }));
  for (let i = 0; i < ns; i++) {
    perPen[out.ink[i]].strokes++;
    perLayer[out.lay[i]].strokes++;
    perLayer[out.lay[i]].pens.add(out.ink[i]);
  }
  return out;
}

function emitPath(p, closed) {
  const n = p.length;
  if (n < 2) return;
  const xs = new Array(n + (closed ? 1 : 0)), ys = new Array(xs.length);
  for (let i = 0; i < n; i++) { xs[i] = p[i].X / CS; ys[i] = p[i].Y / CS; }
  if (closed) { xs[n] = xs[0]; ys[n] = ys[0]; }
  emit(xs, ys, xs.length);
}

function inkShapes(paths, pen, lay, how, coarse) {
  if (!paths.length) return;
  const s = settings, nib = penW(pen), r = nib / 2;
  PEN = pen; LAY = lay;
  const inner = offset(paths, -r);
  if (!coarse) NOTES.lost += touchThin(paths, inner, r, how === 'solid');
  if (!inner.length) return;
  const outline = how === 'outline' || how === 'solid' || how === 'rings' || s.outlineToo;
  if (outline) for (const p of inner) emitPath(p, true);
  if (how === 'solid') scanFill(inner, Math.max(0.02, s.fillPct / 100 * nib) * (coarse ? 3 : 1), s.fillAngle, true);
  else if (how === 'hatched') scanFill(inner, Math.max(nib * 0.5, s.hatchGap), s.fillAngle, s.outlineToo);
  else if (how === 'cross-hatched') {
    scanFill(inner, Math.max(nib * 0.5, s.hatchGap), s.fillAngle, s.outlineToo);
    scanFill(inner, Math.max(nib * 0.5, s.hatchGap), s.fillAngle + s.crossAngle, s.outlineToo);
  } else if (how === 'rings') {
    const g = Math.max(nib * 0.5, s.hatchGap) * (coarse ? 2 : 1);
    let cur = inner;
    for (let k = 0; k < 4000; k++) {
      let next = offset(cur, -g);
      if (!next.length) {
        // the last ring half a pass in, so the middle is never further than half a pass
        next = offset(cur, -g / 2);
        for (const p of next) emitPath(p, true);
        break;
      }
      for (const p of next) emitPath(p, true);
      cur = next;
    }
  }
}

// What the pen cannot get into: black narrower than the nib. A strip of it is one touch of
// the pen along its middle — the ink a little wider than the strip, as a nib this wide must
// be; what is neither a strip nor large enough (the tip of a sharp corner) is left. Returns
// how much black was left out.
function touchThin(paths, inner, r, draw) {
  const kept = inner.length ? offset(inner, r, 'round') : [];
  const lost = diff(paths, kept);
  let left = 0;
  for (const p of lost) {
    const A = ClipperLib.Clipper.Area(p) / (CS * CS);
    if (A <= 0) { left += A; continue; }
    left += A;
    if (!draw || A < r * r * 2) continue;
    // the strip's long axis, from the moments of its corners
    let mx = 0, my = 0;
    for (const q of p) { mx += q.X; my += q.Y; }
    mx /= p.length * CS; my /= p.length * CS;
    let sxx = 0, syy = 0, sxy = 0;
    for (const q of p) { const x = q.X / CS - mx, y = q.Y / CS - my; sxx += x * x; syy += y * y; sxy += x * y; }
    const th = 0.5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(th), uy = Math.sin(th);
    let t0 = Infinity, t1 = -Infinity, n0 = Infinity, n1 = -Infinity;
    for (const q of p) {
      const x = q.X / CS - mx, y = q.Y / CS - my, t = x * ux + y * uy, n = -x * uy + y * ux;
      if (t < t0) t0 = t; if (t > t1) t1 = t; if (n < n0) n0 = n; if (n > n1) n1 = n;
    }
    const w = n1 - n0, L = t1 - t0;
    if (w > 2.1 * r || L < 2 * w || A < 0.6 * w * L) continue;
    const nc = (n0 + n1) / 2, a = t0 + w / 2, b = t1 - w / 2;
    const cx = mx - nc * uy, cy = my + nc * ux;
    emit([cx + ux * a, cx + ux * b], [cy + uy * a, cy + uy * b], 2);
    left -= A;
  }
  return Math.max(0, left);
}

// Passes across the shape at the angle asked, gap mm apart on a grid shared by the whole
// sheet, joined into trains back and forth.
function scanFill(paths, gap, angDeg, trains) {
  const a = rad(angDeg), ca = Math.cos(a), sa = Math.sin(a);
  const E = [];
  let vmin = Infinity, vmax = -Infinity;
  for (const p of paths) {
    const n = p.length;
    for (let i = 0; i < n; i++) {
      const P0 = p[i], P1 = p[(i + 1) % n];
      const x0 = P0.X / CS, y0 = P0.Y / CS, x1 = P1.X / CS, y1 = P1.Y / CS;
      const u0 = x0 * ca + y0 * sa, v0 = -x0 * sa + y0 * ca, u1 = x1 * ca + y1 * sa, v1 = -x1 * sa + y1 * ca;
      if (v0 === v1) continue;
      if (v0 < v1) E.push([v0, v1, u0, u1]); else E.push([v1, v0, u1, u0]);
      if (v0 < vmin) vmin = v0; if (v0 > vmax) vmax = v0;
      if (v1 < vmin) vmin = v1; if (v1 > vmax) vmax = v1;
    }
  }
  if (!E.length) return;
  E.sort((p, q) => p[0] - q[0]);
  const k0 = Math.ceil(vmin / gap), k1 = Math.floor(vmax / gap);
  let active = [], ei = 0;
  const rows = [];
  for (let k = k0; k <= k1; k++) {
    const v = k * gap;
    while (ei < E.length && E[ei][0] <= v) active.push(E[ei++]);
    active = active.filter(e => e[1] > v);
    const xs = [];
    for (const e of active) if (e[0] <= v) xs.push(e[2] + (v - e[0]) * (e[3] - e[2]) / (e[1] - e[0]));
    xs.sort((p, q) => p - q);
    const row = [];
    for (let j = 0; j + 1 < xs.length; j += 2) if (xs[j + 1] - xs[j] > 1e-4) row.push({ a: xs[j], b: xs[j + 1], next: null, prevN: 0, nextN: 0, used: false });
    rows.push({ v, segs: row });
  }
  const back = (u, v) => [u * ca - v * sa, u * sa + v * ca];
  // which passes follow one another: overlapping, and alone in doing so
  if (trains) {
    for (let k = 0; k + 1 < rows.length; k++) {
      const A = rows[k].segs, B = rows[k + 1].segs;
      let j = 0;
      for (const sA of A) {
        while (j < B.length && B[j].b < sA.a) j++;
        for (let q = j; q < B.length && B[q].a <= sA.b; q++) {
          sA.nextN++; B[q].prevN++;
          sA.cand = B[q];
        }
      }
      for (const sA of A) if (sA.nextN === 1 && sA.cand.prevN === 1) sA.next = sA.cand;
    }
  }
  const reach = gap * 1.6;
  for (let k = 0; k < rows.length; k++) {
    for (const s0 of rows[k].segs) {
      if (s0.used) continue;
      let seg = s0, kk = k, dir = 1;
      let pts = [];
      while (seg && !seg.used) {
        seg.used = true;
        const v = rows[kk].v, from = dir > 0 ? seg.a : seg.b, to = dir > 0 ? seg.b : seg.a;
        if (pts.length) {
          const last = pts[pts.length - 1], first = back(from, v);
          if (Math.hypot(first[0] - last[0], first[1] - last[1]) > reach) { emitPts(pts); pts = []; }
        }
        pts.push(back(from, v), back(to, v));
        const nx = seg.next;
        if (!nx || nx.used) break;
        seg = nx; kk++; dir = -dir;
      }
      emitPts(pts);
    }
  }
}

function emitPts(pts) {
  if (pts.length < 2) return;
  emit(pts.map(p => p[0]), pts.map(p => p[1]), pts.length);
}
// A stroke shorter than the shortest asked for is left out — not a dot of the cut guides,
// which are dots on purpose.
function dropShort(sh) {
  const min = settings.minPiece, n = sh.ink.length;
  if (!(min > 0)) return sh;
  const keep = [];
  for (let i = 0; i < n; i++) {
    if (sh.lay[i] === L_GUIDES ) { keep.push(i); continue; }
    let L = 0;
    for (let k = sh.off[i]; k < sh.off[i + 1] - 1; k++) L += Math.hypot(sh.pts[k * 2 + 2] - sh.pts[k * 2], sh.pts[k * 2 + 3] - sh.pts[k * 2 + 1]);
    if (L >= min) keep.push(i);
  }
  if (keep.length === n) return sh;
  let np = 0;
  for (const i of keep) np += (sh.off[i + 1] - sh.off[i]) * 2;
  const out = { pts: new Float64Array(np), off: new Int32Array(keep.length + 1), ink: new Int32Array(keep.length), lay: new Int32Array(keep.length) };
  let a = 0;
  keep.forEach((i, j) => {
    out.pts.set(sh.pts.subarray(sh.off[i] * 2, sh.off[i + 1] * 2), a * 2);
    a += sh.off[i + 1] - sh.off[i];
    out.off[j + 1] = a;
    out.ink[j] = sh.ink[i]; out.lay[j] = sh.lay[i];
  });
  return out;
}
const FR = { cx: 0, cy: 0, hw: 0, hh: 0, S: 0 };

// How far inside the frame a place of the paper is, about; below 0 it is outside.
function inFrame(x, y) {
  const u = Math.abs(x - FR.cx), v = Math.abs(y - FR.cy), w = FR.hw, h = FR.hh;
  switch (settings.frame) {
    case 'disc': return FR.S - Math.hypot(u, v);
    case 'ellipse': {
      const r = Math.hypot(u / w, v / h), g = Math.hypot(u / (w * w), v / (h * h));
      return r < 1e-6 ? Math.min(w, h) : (1 - r) * r / Math.max(g, 1e-9);
    }
    case 'rounded': {
      const R = FR.S * 0.25, a = u - (w - R), b = v - (h - R);
      return a > 0 && b > 0 ? R - Math.hypot(a, b) : Math.min(w - u, h - v);
    }
    case 'hexagon': {
      const R = Math.min(w, h * 2 / Math.sqrt(3)), k = Math.sqrt(3) / 2;
      return Math.min(R * k - v, R * k - (u * k + v / 2));
    }
    case 'diamond': return (1 - u / w - v / h) / Math.hypot(1 / w, 1 / h);
    case 'octagon': { const R = Math.min(w, h); return R - Math.max(u, v, (u + v) / Math.SQRT2); }
    case 'arch': {
      const R = Math.min(w, h * 1.2), top = y - (FR.cy - h + R);
      return top < 0 ? R - Math.hypot(u, top) : Math.min(R - u, h - (y - FR.cy));
    }
    default: return Math.min(w - u, h - v);
  }
}

function frameOutline(d) {
  const out = [], { cx, cy } = FR;
  // out from the middle every way, to where the frame stands
  const oy = settings.frame === 'arch' ? cy : cy, n = 1440;
  const reach = 2 * Math.hypot(FR.hw, FR.hh);
  for (let q = 0; q <= n; q++) {
    const a = 2 * Math.PI * q / n, c = Math.cos(a), s = Math.sin(a);
    let lo = 0, hi = reach;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (inFrame(cx + m * c, oy + m * s) >= d) lo = m; else hi = m; }
    out.push([cx + lo * c, oy + lo * s]);
  }
  return out;
}

let SINK = null;
let PEN = 0, LAY = 0;
let AREAS = [];

function makeSink() {
  return { pts: [], off: [0], ink: [], lay: [], parts: [] };
}

const CLIP_OUT = new Float64Array(4);

function clipSeg(A, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0;
  let t0 = 0, t1 = 1;
  for (let e = 0; e < 4; e++) {
    const p = e === 0 ? -dx : e === 1 ? dx : e === 2 ? -dy : dy;
    const q = e === 0 ? x0 - A.x0 : e === 1 ? A.x1 - x0 : e === 2 ? y0 - A.y0 : A.y1 - y0;
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else       { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  CLIP_OUT[0] = x0 + t0 * dx; CLIP_OUT[1] = y0 + t0 * dy;
  CLIP_OUT[2] = x0 + t1 * dx; CLIP_OUT[3] = y0 + t1 * dy;
  return true;
}

function pushPoly(xs, ys, n) {
  const S2 = SINK;
  if (n < 2) return;
  for (let i = 0; i < n; i++) S2.pts.push(xs[i], ys[i]);
  S2.off.push(S2.pts.length / 2);
  S2.ink.push(PEN);
  S2.lay.push(LAY);
}


function emit(xs, ys, n) {
  if (n < 2 || SINK.ink.length > MAX_STROKES) return;
  const A = AREAS[PEN];
  if (A.w <= 0 || A.h <= 0) return;
  let allIn = true;
  for (let i = 0; i < n; i++) {
    if (xs[i] < A.x0 || xs[i] > A.x1 || ys[i] < A.y0 || ys[i] > A.y1) { allIn = false; break; }
  }
  if (allIn) { pushPoly(xs, ys, n); return; }
  let rx = null, ry = null;
  const flush = () => { if (rx && rx.length >= 2) pushPoly(rx, ry, rx.length); rx = ry = null; };
  for (let i = 0; i + 1 < n; i++) {
    if (!clipSeg(A, xs[i], ys[i], xs[i + 1], ys[i + 1])) { flush(); continue; }
    const ax = CLIP_OUT[0], ay = CLIP_OUT[1], bx = CLIP_OUT[2], by = CLIP_OUT[3];
    if (rx && Math.abs(rx[rx.length - 1] - ax) < 1e-9 && Math.abs(ry[ry.length - 1] - ay) < 1e-9) {
      rx.push(bx); ry.push(by);
    } else {
      flush();
      rx = [ax, bx]; ry = [ay, by];
    }
  }
  flush();
}

function emitDot(x, y) {
  const A = AREAS[PEN];
  if (x < A.x0 || x > A.x1 - EPS || y < A.y0 || y > A.y1 || SINK.ink.length > MAX_STROKES) return;
  pushPoly([x, x + EPS], [y, y], 2);
}

// Douglas–Peucker in place: a stroke loses every point that is within tol of the line
// through the ones that stay.
let KEEP = new Uint8Array(4096), STACK = new Int32Array(512);

function simplify(xs, ys, n, tol) {
  if (n < 3) return n;
  if (KEEP.length < n) KEEP = new Uint8Array(n * 2);
  KEEP.fill(0, 0, n);
  KEEP[0] = KEEP[n - 1] = 1;
  const tol2 = tol * tol;
  let sp = 0;
  STACK[sp++] = 0; STACK[sp++] = n - 1;
  while (sp) {
    const b = STACK[--sp], a = STACK[--sp];
    if (b - a < 2) continue;
    const ax = xs[a], ay = ys[a], dx = xs[b] - ax, dy = ys[b] - ay, dd = dx * dx + dy * dy;
    let worst = -1, wd = tol2;
    if (dd < 1e-18) {
      for (let i = a + 1; i < b; i++) {
        const qx = xs[i] - ax, qy = ys[i] - ay, d = qx * qx + qy * qy;
        if (d > wd) { wd = d; worst = i; }
      }
    } else {
      for (let i = a + 1; i < b; i++) {
        const qx = xs[i] - ax, qy = ys[i] - ay;
        let t = (qx * dx + qy * dy) / dd;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = qx - t * dx, ey = qy - t * dy, d = ex * ex + ey * ey;
        if (d > wd) { wd = d; worst = i; }
      }
    }
    if (worst < 0) continue;
    KEEP[worst] = 1;
    if (sp + 4 > STACK.length) { const g = new Int32Array(STACK.length * 2); g.set(STACK); STACK = g; }
    STACK[sp++] = a; STACK[sp++] = worst;
    STACK[sp++] = worst; STACK[sp++] = b;
  }
  let k = 0;
  for (let i = 0; i < n; i++) if (KEEP[i]) { xs[k] = xs[i]; ys[k] = ys[i]; k++; }
  return k;
}

////////////////////////////////////////////////////////////////////////////////////////
// Everything, in order

// A line round the picture, along the frame the lines are cut at.
function borderLines() {
  const s = settings;
  if (s.border === 'none') return;
  PEN = penIdx(s.borderPen); LAY = L_BORDER;
  const A = AREAS[PEN], nib = penW(PEN);
  const round = d => {
    if (s.frame === 'rectangle') {
      if (A.w - 2 * d <= 0 || A.h - 2 * d <= 0) return;
      emit([A.x0 + d, A.x1 - d, A.x1 - d, A.x0 + d, A.x0 + d],
           [A.y0 + d, A.y0 + d, A.y1 - d, A.y1 - d, A.y0 + d], 5);
    } else {
      const P = frameOutline(nib / 2 + d), xs = P.map(p => p[0]), ys = P.map(p => p[1]);
      for (let i = 0; i < xs.length; i++) { xs[i] = clamp(xs[i], A.x0, A.x1); ys[i] = clamp(ys[i], A.y0, A.y1); }
      emit(xs, ys, simplify(xs, ys, xs.length, 0.01));
    }
  };
  round(0);
  if (s.border === 'double') round(Math.max(1.5, 3 * nib));
}

// Where the cut guides stand: a dot in every corner of the sheet — or of the picture — and
// each side split evenly, so no two dots are further apart than asked. Lay the blade of
// the guillotine through two of them and cut.
function cropMarkPlaces() {
  const [W, H] = paperDims();
  const B = settings.cropMarkAt === 'picture' ? area : { x0: 0, y0: 0, x1: W, y1: H, w: W, h: H };
  const step = Math.max(1, settings.cropMarkGap);
  const nx = Math.max(1, Math.ceil(B.w / step)), ny = Math.max(1, Math.ceil(B.h / step));
  const out = [];
  for (let i = 0; i <= nx; i++) {             // top and bottom, corners included
    const x = B.x0 + B.w * i / nx;
    out.push([x, B.y0], [x, B.y1]);
  }
  for (let j = 1; j < ny; j++) {              // the sides, the corners already placed
    const y = B.y0 + B.h * j / ny;
    out.push([B.x0, y], [B.x1, y]);
  }
  return out;
}

// A dot is one touch of the pen, and no pen's box clips it: it stands on the very edge. It
// goes with the pen that plots first, and before any of its lines (see orderShapes). The stub
// points into the sheet, so none of it lies beyond the edge.
function cropMarkDots() {
  if (!settings.cropMarks) return;
  const [W, H] = paperDims(), used = new Uint8Array(SLOTS);
  for (const p of SINK.parts.concat([SINK])) for (const id of p.ink) used[id] = 1;
  const first = penOrder().find(i => used[i]);
  PEN = first === undefined ? penIdx(settings.shapePen) : first; LAY = L_GUIDES;
  for (const [x, y] of cropMarkPlaces()) {
    pushPoly([x, x + (x > W / 2 ? -EPS : EPS)], [y, y + (y > H / 2 ? -EPS : EPS)], 2);
  }
}

// Strokes that meet
//
// Two strokes of one pen and one layer that end in the same place are one stroke, and the pen
// need not be lifted between them. It has to be settled before the order is: sorted into coats,
// one of the two may come an hour after the other. Where several ends meet, two of them are
// joined and the rest left, so a joined stroke never runs twice through the same spot; and
// while the pen is kept off wet ink two strokes are not joined that lie on one another beyond
// the place they meet at — the passes of a ribbon run together at its tip — nor is a stroke
// joined to one that would carry it back over itself. Nor are long ones joined then, or at a
// sharp corner ones that are not short: a lift saved between them is nothing, and what is one
// stroke cannot wait anywhere for the ink under it.

const JOIN_TOL = 0.05;             // mm — ends this near are one place
const JOIN_LONG = 150;             // mm — two strokes longer than this are left apart
const JOIN_SHORT = 40;             // mm — and at a corner, if either is longer than this

function joinStrokes(sh, nibOf, careful) {
  const { pts, off, ink, lay } = sh, n = off.length - 1;
  if (n < 2) return sh;
  const ex = new Float64Array(2 * n), ey = new Float64Array(2 * n), open = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const a = off[i] * 2, b = (off[i + 1] - 1) * 2;
    ex[2 * i] = pts[a]; ey[2 * i] = pts[a + 1];
    ex[2 * i + 1] = pts[b]; ey[2 * i + 1] = pts[b + 1];
    if (lay[i] === L_GUIDES) continue;
    // a ring has no ends, and neither has a dot
    open[i] = Math.hypot(pts[b] - pts[a], pts[b + 1] - pts[a + 1]) > 2 * JOIN_TOL ? 1 : 0;
  }
  const len = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    for (let k = off[i]; k < off[i + 1] - 1; k++) {
      len[i] += Math.hypot(pts[2 * k + 2] - pts[2 * k], pts[2 * k + 3] - pts[2 * k + 1]);
    }
  }
  // the ends in buckets
  let size = 16;
  while (size < 4 * n) size *= 2;
  const head = new Int32Array(size).fill(-1), next = new Int32Array(2 * n).fill(-1);
  const spot = (cx, cy) => (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)) & (size - 1);
  for (let e = 0; e < 2 * n; e++) {
    if (!open[e >> 1]) continue;
    const k = spot(Math.floor(ex[e] / JOIN_TOL), Math.floor(ey[e] / JOIN_TOL));
    next[e] = head[k]; head[k] = e;
  }
  const taken = new Uint8Array(2 * n), used = new Uint8Array(n);
  // the nearest free end to end e, of the same pen and layer; none if a joint is there already
  const meet = e => {
    const x = ex[e], y = ey[e], cx = Math.floor(x / JOIN_TOL), cy = Math.floor(y / JOIN_TOL);
    let best = -1, bestD = JOIN_TOL;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (let o = head[spot(cx + dx, cy + dy)]; o >= 0; o = next[o]) {
        if (o >> 1 === e >> 1 || ink[o >> 1] !== ink[e >> 1] || lay[o >> 1] !== lay[e >> 1]) continue;
        const d = Math.hypot(ex[o] - x, ey[o] - y);
        if (d > JOIN_TOL) continue;
        if (taken[o]) return -1;
        if (!used[o >> 1] && (best < 0 || d < bestD)) { best = o; bestD = d; }
      }
    }
    return best;
  };

  // the chain in hand, and where it has been
  let X = new Float64Array(4096), Y = new Float64Array(4096), m = 0, nib = 1;
  const room = k => {
    if (X.length >= k) return;
    const a = new Float64Array(2 * k), b = new Float64Array(2 * k);
    a.set(X); b.set(Y); X = a; Y = b;
  };
  const been = new Map();          // spots of the chain → how far along it, in pieces put down
  let bx = 0, by = 0, stamp = 0;
  const key = (x, y) => Math.floor((x - bx) / nib) * 131072 + Math.floor((y - by) / nib);
  const along = (g, rev, fn) => {
    const a = off[g], b = off[g + 1], step = nib * 0.5;
    let run = 0, at = 0, k = rev ? b - 1 : a;
    for (let t = 1; t < b - a; t++) {
      const k2 = k + (rev ? -1 : 1), x = pts[2 * k], y = pts[2 * k + 1];
      const dx = pts[2 * k2] - x, dy = pts[2 * k2 + 1] - y, L = Math.hypot(dx, dy);
      for (; at <= run + L; at += step) {
        const u = L > 0 ? (at - run) / L : 0;
        if (fn(x + dx * u, y + dy * u, at) === false) return false;
      }
      run += L; k = k2;
    }
    return true;
  };
  const mark = (g, rev) => { stamp++; along(g, rev, (x, y) => { been.set(key(x, y), stamp); }); };
  // Would the stroke lie on the chain? What is near the joint does not count, nor does crossing
  // it: only running along it, for longer than a few pens are wide.
  const clear = (g, rev, e0) => {
    const e = rev ? 2 * g + 1 : 2 * g, q = e0 >> 1;
    if (Math.min(len[g], len[q]) > JOIN_LONG) return false;
    if (Math.max(len[g], len[q]) > JOIN_SHORT) {
      // which way each goes off from the joint
      const way = e => {
        let wx = 0, wy = 0;
        along(e >> 1, (e & 1) === 1, (x, y, at) => { wx = x - ex[e]; wy = y - ey[e]; return at < 2 * nib; });
        const l = Math.hypot(wx, wy) || 1;
        return [wx / l, wy / l];
      };
      const a = way(e), b = way(e0);
      if (a[0] * b[0] + a[1] * b[1] > -0.5) return false;
    }
    let over = 0, x0 = ex[2 * g + (rev ? 1 : 0)], y0 = ey[2 * g + (rev ? 1 : 0)];
    return along(g, rev, (x, y) => {
      if (Math.hypot(x - x0, y - y0) < 3 * nib) return;
      over = been.has(key(x, y)) || been.has(key(x + nib / 2, y)) || been.has(key(x - nib / 2, y)) ||
             been.has(key(x, y + nib / 2)) || been.has(key(x, y - nib / 2)) ? over + 1 : 0;
      if (over > 2) return false;
    });
  };
  const add = (g, rev) => {
    const a = off[g], c = off[g + 1] - a;
    room(m + c);
    for (let t = 0; t < c; t++) {
      const k = rev ? a + c - 1 - t : a + t, x = pts[2 * k], y = pts[2 * k + 1];
      if (!t && m && Math.hypot(x - X[m - 1], y - Y[m - 1]) < 1e-6) continue;
      X[m] = x; Y[m++] = y;
    }
  };

  const outP = new Float64Array(pts.length), outO = new Int32Array(n + 1), outI = new Int32Array(n), outL = new Int32Array(n);
  let np = 0, ns = 0;
  for (let i = 0; i < n; i++) {
    if (used[i]) continue;
    used[i] = 1;
    nib = Math.max(0.05, nibOf(ink[i]));
    let back = [], chain = false;
    m = 0;
    been.clear();
    stamp = 0;
    const grow = (e, list) => {
      // on from end e, for as long as something meets it
      for (;;) {
        const o = meet(e);
        if (o < 0) return;
        const g = o >> 1, rev = (o & 1) === 1;
        if (careful) {
          if (!chain) { bx = ex[2 * i] - 65536 * nib / 2; by = ey[2 * i] - 65536 * nib / 2; mark(i, false); }
          chain = true;
          if (!clear(g, rev, e)) return;
          mark(g, rev);
        }
        taken[e] = taken[o] = 1;
        used[g] = 1;
        list.push(g, rev ? 1 : 0);
        e = o ^ 1;
      }
    };
    const fore = [];
    if (open[i]) { grow(2 * i + 1, fore); grow(2 * i, back); }
    // what was met going back is drawn first, turned round
    for (let q = back.length - 2; q >= 0; q -= 2) add(back[q], back[q + 1] === 0);
    add(i, false);
    for (let q = 0; q < fore.length; q += 2) add(fore[q], fore[q + 1] === 1);
    for (let k = 0; k < m; k++) { outP[np++] = X[k]; outP[np++] = Y[k]; }
    outI[ns] = ink[i]; outL[ns] = lay[i];
    outO[++ns] = np / 2;
  }
  // too few to be worth another order: which strokes lie on wet ink would only be shuffled
  if (ns === n || (careful && ns > 0.98 * n)) return sh;
  return { pts: outP.slice(0, np), off: outO.slice(0, ns + 1), ink: outI.slice(0, ns), lay: outL.slice(0, ns) };
}

////////////////////////////////////////////////////////////////////////////////////////
// Stroke order
//
// Greedy nearest-neighbour over stroke endpoints, either end allowed as the entry point,
// with a uniform bucket grid so the search stays local; one pen at a time, in the order
// the passes go down. This is the order at once; the one that keeps off wet ink (below)
// takes its place when it is ready, unless it is switched off.

function greedy(sh, ids, startX, startY) {
  const { pts, off } = sh;
  const n = ids.length;
  const order = new Int32Array(n);
  const flip  = new Uint8Array(n);
  if (!n) return { order, flip, px: startX, py: startY };

  const N  = 2 * n;
  const ex = new Float64Array(N);
  const ey = new Float64Array(N);
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
  for (let i = 0; i < n; i++) {
    const g = ids[i];
    const a = off[g] * 2, b = (off[g + 1] - 1) * 2;
    ex[i * 2] = pts[a];         ey[i * 2] = pts[a + 1];
    ex[i * 2 + 1] = pts[b];     ey[i * 2 + 1] = pts[b + 1];
  }
  for (let e = 0; e < N; e++) {
    if (ex[e] < minx) minx = ex[e];
    if (ex[e] > maxx) maxx = ex[e];
    if (ey[e] < miny) miny = ey[e];
    if (ey[e] > maxy) maxy = ey[e];
  }
  const w = Math.max(maxx - minx, 1e-6), h = Math.max(maxy - miny, 1e-6);
  const cell = Math.max(1e-3, Math.sqrt(w * h / N) * 1.5, Math.max(w, h) / 1024);
  const gw = Math.floor(w / cell) + 1, gh = Math.floor(h / cell) + 1, nb = gw * gh;
  const eb = new Int32Array(N);
  for (let e = 0; e < N; e++) {
    const cx = Math.min(gw - 1, (ex[e] - minx) / cell | 0);
    const cy = Math.min(gh - 1, (ey[e] - miny) / cell | 0);
    eb[e] = cy * gw + cx;
  }
  const start = new Int32Array(nb + 1);
  for (let e = 0; e < N; e++) start[eb[e] + 1]++;
  for (let k = 0; k < nb; k++) start[k + 1] += start[k];
  const items = new Int32Array(N);
  const cursor = start.slice(0, nb);
  for (let e = 0; e < N; e++) items[cursor[eb[e]]++] = e;
  const left = new Int32Array(nb);
  for (let k = 0; k < nb; k++) left[k] = start[k + 1] - start[k];

  const used = new Uint8Array(n);
  let px = startX, py = startY, best = -1, bestD = Infinity;
  const scan = (cx, cy) => {
    if (cx < 0 || cx >= gw || cy < 0 || cy >= gh) return;
    const k = cy * gw + cx;
    if (left[k] === 0) return;
    for (let t = start[k]; t < start[k + 1]; t++) {
      const e = items[t];
      if (used[e >> 1]) continue;
      const dx = ex[e] - px, dy = ey[e] - py, d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = e; }
    }
  };
  for (let done = 0; done < n; done++) {
    best = -1; bestD = Infinity;
    const ccx = Math.max(0, Math.min(gw - 1, (px - minx) / cell | 0));
    const ccy = Math.max(0, Math.min(gh - 1, (py - miny) / cell | 0));
    const maxRing = gw + gh;
    for (let ring = 0; ring <= maxRing; ring++) {
      if (best >= 0) {
        const reach = (ring - 1) * cell;
        if (reach > 0 && reach * reach > bestD) break;
      }
      const yTop = ccy - ring, yBot = ccy + ring;
      for (let cy = yTop; cy <= yBot; cy++) {
        if (cy === yTop || cy === yBot) {
          for (let cx = ccx - ring; cx <= ccx + ring; cx++) scan(cx, cy);
        } else {
          scan(ccx - ring, cy);
          scan(ccx + ring, cy);
        }
      }
    }
    if (best < 0) {
      for (let e = 0; e < N; e++) {
        if (used[e >> 1]) continue;
        const dx = ex[e] - px, dy = ey[e] - py, d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = e; }
      }
    }
    const i = best >> 1;
    used[i] = 1;
    left[eb[i * 2]]--;
    left[eb[i * 2 + 1]]--;
    order[done] = ids[i];
    flip[done] = best & 1;
    const exitE = i * 2 + (flip[done] ? 0 : 1);
    px = ex[exitE];
    py = ey[exitE];
  }
  return { order, flip, px, py };
}

function orderShapes(sh) {
  const n = sh.off.length - 1;
  const order = new Int32Array(n);
  const flip  = new Uint8Array(n);
  if (!n) return { order, flip, ink: 0, travel: 0, downs: 0 };
  const byInk = new Map();
  for (let i = 0; i < n; i++) {
    const id = sh.ink[i], a = byInk.get(id);
    if (a) a.push(i); else byInk.set(id, [i]);
  }
  let at = 0;
  for (const id of penOrder()) {
    const list = byInk.get(id);
    if (!list) continue;
    // the cut guides first, round the sheet, and the lines on from the last of them: a plot
    // stopped half way still leaves a sheet marked for the guillotine
    const dots = list.filter(i => sh.lay[i] === L_GUIDES);
    const rest = dots.length ? list.filter(i => sh.lay[i] !== L_GUIDES) : list;
    let x = 0, y = 0;
    for (const part of [dots, rest]) {
      if (settings.optimiseOrder) {
        const g = greedy(sh, part, x, y);
        for (let t = 0; t < g.order.length; t++) { order[at] = g.order[t]; flip[at++] = g.flip[t]; }
        x = g.px; y = g.py;
      } else {
        for (const i of part) { order[at] = i; flip[at++] = 0; }
      }
    }
  }
  return { order, flip, ...measurePlan(sh, order, flip) };
}

// Every pass starts with the pen at the corner of the sheet. A hop to the next stroke that
// is shorter than the pen is told to stay down over is ink, not travel: between two passes
// of one ribbon it runs inside what they ink anyway, and the ribbon becomes one stroke
// drawn back and forth.
function measurePlan(sh, order, flip) {
  const { pts, off } = sh;
  let ink = 0, travel = 0, downs = 0, px = 0, py = 0, prevId = -1, reach = 0;
  for (const p of perPen || []) p.ink = p.travel = p.downs = 0;
  for (const l of perLayer || []) l.ink = 0;
  for (let t = 0; t < order.length; t++) {
    const i = order[t], rev = flip[t] === 1;
    const id = sh.ink[i];
    const fresh = id !== prevId;
    if (fresh) { px = 0; py = 0; prevId = id; reach = settings.penDown / 100 * penW(id); }
    const a = off[i], b = off[i + 1];
    const inA = rev ? b - 1 : a, inB = rev ? a : b - 1;
    const hop = Math.hypot(pts[inA * 2] - px, pts[inA * 2 + 1] - py);
    const kept = !fresh && hop <= reach;
    let run = kept ? hop : 0;
    for (let k = a; k < b - 1; k++) {
      run += Math.hypot(pts[(k + 1) * 2] - pts[k * 2], pts[(k + 1) * 2 + 1] - pts[k * 2 + 1]);
    }
    ink += run;
    if (!kept) { travel += hop; downs++; }
    const p = perPen && perPen[id];
    if (p) {
      p.ink += run;
      if (!kept) { p.travel = (p.travel || 0) + hop; p.downs++; }
    }
    const ly = sh.lay[i];
    if (perLayer && perLayer[ly]) perLayer[ly].ink += run;
    px = pts[inB * 2];
    py = pts[inB * 2 + 1];
  }
  return { ink, travel, downs };
}

////////////////////////////////////////////////////////////////////////////////////////
// Never over wet ink
//
// Where strokes lie on one another — the passes of a ribbon, a grating over a grating, lines
// the cloth crowds together — the nearest stroke is the worst one to draw next: the pen rubs
// over ink it has only just put down. So the strokes of a pen are first sorted into coats:
// no two strokes of one coat touch. A coat is drawn whole, the nearest stroke first, before
// the next, so what lies underneath has had the time of a whole coat to dry. A clock runs
// along with the pen and every spot remembers when it was last inked; a stroke over ink
// younger than `dry` seconds is left for later. The smallest coats go first: while nothing
// of theirs is dry the pen gets on with the big ones elsewhere. Only when every stroke left
// lies on wet ink is the one over the oldest of it drawn, and the panel says how many.
//
// Pure — it runs in a worker, made from its source, or here when an export will not wait.

const WET_CELLS = 16e6;            // the most spots a pen's ink is remembered in
const WET_COATS = 31;

function wetOrder(pts, off, ids, nib, dry, startX, startY, V) {
  const n = ids.length, order = new Int32Array(n), flip = new Uint8Array(n);
  const out = { order, flip, px: startX, py: startY, wet: 0, coats: 0 };
  if (!n) return out;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    for (let k = off[ids[i]]; k < off[ids[i] + 1]; k++) {
      const x = pts[k * 2], y = pts[k * 2 + 1];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  x0 -= 2 * nib; y0 -= 2 * nib; x1 += 2 * nib; y1 += 2 * nib;
  const c = Math.max(nib / 2, Math.sqrt((x1 - x0) * (y1 - y0) / V.cells));
  const gw = Math.ceil((x1 - x0) / c) + 1, gh = Math.ceil((y1 - y0) / c) + 1;

  // The middle of a stroke is put down in the spots it runs through; another stroke is over
  // it when one of five places across its own width, out to 0.85 of a nib, falls on them.
  const step = c * 0.9, A = [0, -0.45 * nib, 0.45 * nib, -0.85 * nib, 0.85 * nib];
  const stamp = (g, fn) => {
    let run = 0, next = 0;
    for (let k = off[g]; k < off[g + 1] - 1; k++) {
      const x = pts[k * 2], y = pts[k * 2 + 1], dx = pts[k * 2 + 2] - x, dy = pts[k * 2 + 3] - y;
      const L = Math.hypot(dx, dy);
      for (; next <= run + L; next += step) {
        const t = L > 0 ? (next - run) / L : 0;
        fn(((y + dy * t - y0) / c | 0) * gw + ((x + dx * t - x0) / c | 0), next);
      }
      run += L;
    }
  };
  const len = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    for (let k = off[ids[i]]; k < off[ids[i] + 1] - 1; k++) {
      len[i] += Math.hypot(pts[k * 2 + 2] - pts[k * 2], pts[k * 2 + 3] - pts[k * 2 + 1]);
    }
  }
  // Two strokes that only meet end to end go on one from the other: the tips do not count.
  const probe = (i, fn) => {
    const g = ids[i], tip = Math.min(1.5 * nib, len[i] / 2);
    let run = 0, next = tip;
    for (let k = off[g]; k < off[g + 1] - 1; k++) {
      const x = pts[k * 2], y = pts[k * 2 + 1], dx = pts[k * 2 + 2] - x, dy = pts[k * 2 + 3] - y;
      const L = Math.hypot(dx, dy);
      if (L > 0) {
        const ux = dx / L, uy = dy / L;
        for (; next <= run + L && next <= len[i] - tip + 1e-9; next += step) {
          const t = next - run, px = x + ux * t - x0, py = y + uy * t - y0;
          for (let a = 0; a < 5; a++) {
            const qx = (px - uy * A[a]) / c | 0, qy = (py + ux * A[a]) / c | 0;
            if (qx >= 0 && qy >= 0 && qx < gw && qy < gh) fn(qy * gw + qx);
          }
        }
      }
      run += L;
    }
  };

  // the coats
  const coat = new Uint8Array(n);
  let spots = new Int32Array(gw * gh), seen = 0, bit = 0, coats = 0;
  const look = k => { seen |= spots[k]; }, put = k => { spots[k] |= bit; };
  for (let i = 0; i < n; i++) {
    seen = 0;
    probe(i, look);
    let q = 0;
    while (q < V.coats - 1 && seen & (1 << q)) q++;
    coat[i] = q;
    bit = 1 << q;
    stamp(ids[i], put);
    if (q >= coats) coats = q + 1;
  }
  spots = null;

  // the clock
  const inked = new Float32Array(gw * gh).fill(-1e9);
  const ready = new Float64Array(n);          // a stroke is not worth looking at before
  let now = 0, newest = 0;
  const age = k => { if (inked[k] > newest) newest = inked[k]; };
  const isDry = i => {
    newest = -1e9;
    probe(i, age);
    ready[i] = newest + dry;
    return ready[i] <= now;
  };

  // The ends of some strokes in buckets, and the nearest of them the pen may go to.
  const used = new Uint8Array(n);
  const endX = e => pts[(e & 1 ? off[ids[e >> 1] + 1] - 1 : off[ids[e >> 1]]) * 2];
  const endY = e => pts[(e & 1 ? off[ids[e >> 1] + 1] - 1 : off[ids[e >> 1]]) * 2 + 1];
  const buckets = list => {
    const N = list.length * 2, w = x1 - x0, h = y1 - y0;
    const cell = Math.max(1e-3, Math.sqrt(w * h / N) * 1.5, Math.max(w, h) / 1024);
    const bw = Math.floor(w / cell) + 1, bh = Math.floor(h / cell) + 1;
    const at = new Int32Array(N), start = new Int32Array(bw * bh + 1);
    for (let e = 0; e < N; e++) {
      const id = list[e >> 1] * 2 + (e & 1);
      at[e] = ((endY(id) - y0) / cell | 0) * bw + ((endX(id) - x0) / cell | 0);
      start[at[e] + 1]++;
    }
    for (let k = 0; k < bw * bh; k++) start[k + 1] += start[k];
    const fill = start.slice(0, bw * bh), items = new Int32Array(N);
    for (let e = 0; e < N; e++) items[fill[at[e]]++] = list[e >> 1] * 2 + (e & 1);
    const end = fill;                          // the used ones are dropped off the ends
    return { start, end, items, cell, bw, bh };
  };
  let px = startX, py = startY, best = -1, bestD = 0;
  const scan = (B, cx, cy) => {
    if (cx < 0 || cy < 0 || cx >= B.bw || cy >= B.bh) return;
    const k = cy * B.bw + cx, it = B.items;
    for (let t = B.start[k]; t < B.end[k]; t++) {
      const e = it[t], i = e >> 1;
      if (used[i]) { it[t--] = it[--B.end[k]]; continue; }
      if (ready[i] > now) continue;
      const dx = endX(e) - px, dy = endY(e) - py, d = dx * dx + dy * dy;
      if (d < bestD && isDry(i)) { bestD = d; best = e; }
    }
  };
  const nearest = B => {
    best = -1; bestD = Infinity;
    const cx = Math.max(0, Math.min(B.bw - 1, (px - x0) / B.cell | 0));
    const cy = Math.max(0, Math.min(B.bh - 1, (py - y0) / B.cell | 0));
    for (let r = 0, far = Math.max(B.bw, B.bh); r <= far; r++) {
      if (best >= 0 && r > 1 && (r - 1) * (r - 1) * B.cell * B.cell > bestD) break;
      for (let x = cx - r; x <= cx + r; x++) { scan(B, x, cy - r); if (r) scan(B, x, cy + r); }
      for (let y = cy - r + 1; y < cy + r; y++) { scan(B, cx - r, y); scan(B, cx + r, y); }
    }
    return best;
  };

  const lists = Array.from({ length: coats }, () => []);
  for (let i = 0; i < n; i++) lists[coat[i]].push(i);
  const left = lists.map(l => l.length);
  const all = buckets(Array.from({ length: n }, (_, i) => i));
  let q = coats - 1, B = buckets(lists[q]), roam = -1;
  for (let done = 0; done < n; done++) {
    while (!left[q]) { q--; B = buckets(lists[q]); roam = -1; }
    let e = now < roam ? -1 : nearest(B);
    if (e < 0) {
      e = nearest(all);
      // away from the coat for as long as its ink takes to dry, not there and back
      if (e >= 0 && now >= roam) roam = now + dry;
    }
    if (e < 0) {
      let i = -1;
      for (let j = 0; j < n; j++) if (!used[j] && (i < 0 || ready[j] < ready[i])) i = j;
      e = Math.hypot(endX(i * 2) - px, endY(i * 2) - py) <=
          Math.hypot(endX(i * 2 + 1) - px, endY(i * 2 + 1) - py) ? i * 2 : i * 2 + 1;
      out.wet++;
    }
    const i = e >> 1, rev = e & 1, ex = endX(e ^ 1), ey = endY(e ^ 1);
    const hop = Math.hypot(endX(e) - px, endY(e) - py);
    now += V.lift + hop / V.travel;
    const t0 = now, L = len[i];
    stamp(ids[i], (k, d) => { inked[k] = t0 + (rev ? L - d : d) / V.draw; });
    now += L / V.draw;
    used[i] = 1;
    left[coat[i]]--;
    order[done] = ids[i];
    flip[done] = rev;
    px = ex; py = ey;
  }
  out.px = px; out.py = py; out.coats = coats;
  return out;
}

// The whole sheet, a pen at a time: the cut guides first, as in orderShapes.
function wetPlan(J) {
  const { pts, off, ink, lay } = J, n = ink.length;
  const order = new Int32Array(n), flip = new Uint8Array(n);
  let at = 0, wet = 0, coats = 0;
  for (let id = 0; id < J.nibs.length; id++) {
    const dots = [], rest = [];
    for (let i = 0; i < n; i++) if (ink[i] === id) (lay[i] === J.guides ? dots : rest).push(i);
    const g = greedy(J, dots, 0, 0);
    const w = wetOrder(pts, off, rest, J.nibs[id], J.dry, g.px, g.py, J.V);
    for (const o of [g, w]) {
      order.set(o.order, at);
      flip.set(o.flip, at);
      at += o.order.length;
    }
    wet += w.wet;
    coats = Math.max(coats, w.coats);
  }
  return { order, flip, wet, coats };
}

let wetJob = null;                 // { W, url, shapes, timer }

function wetOn() { return settings.optimiseOrder && settings.wetSafe && settings.dryTime > 0; }

function wetTask() {
  return { pts: shapes.pts, off: shapes.off, ink: shapes.ink, lay: shapes.lay, guides: L_GUIDES,
           nibs: penOrder().map(penW), dry: settings.dryTime,
           V: { lift: PEN_CYCLE_S, draw: DRAW_SPEED, travel: TRAVEL_SPEED,
                cells: WET_CELLS, coats: WET_COATS } };
}

function wetStop() {
  if (!wetJob) return;
  clearTimeout(wetJob.timer);
  if (wetJob.W) wetJob.W.terminate();
  wetJob = null;
}

function wetTake(r) {
  plan = { order: r.order, flip: r.flip, wet: r.wet, coats: r.coats, ...measurePlan(shapes, r.order, r.flip) };
}

// The plain order is there at once; this one comes from a worker when the sheet has been
// left alone for a moment.
function wetSoon() {
  wetStop();
  if (!wetOn() || !shapes || !plan || drag) return;
  const job = wetJob = { W: null, timer: 0 };
  job.timer = setTimeout(() => {
    try {
      const url = URL.createObjectURL(new Blob([
        `${greedy}\n${wetOrder}\n${wetPlan}\nonmessage = e => postMessage(wetPlan(e.data));`,
      ], { type: 'text/javascript' }));
      job.W = new Worker(url);
      URL.revokeObjectURL(url);
    } catch (err) { wetStop(); return; }
    job.W.onerror = () => { if (wetJob === job) { wetStop(); updateStats(); } };
    job.W.onmessage = e => {
      if (wetJob !== job) return;
      wetStop();
      wetTake(e.data);
      drawPreview();
      updateStats();
    };
    job.W.postMessage(wetTask());
  }, 500);
}

// Before a file is written the order must be the one asked for.
function wetNow() {
  wetStop();
  if (!wetOn() || !shapes || !plan || plan.wet !== undefined) return;
  wetTake(wetPlan(wetTask()));
  drawPreview();
  updateStats();
}

////////////////////////////////////////////////////////////////////////////////////////
// Preview

// The strokes are drawn by the graphics card when there is one to draw with — tens of
// thousands of them, of hundreds of points each on a cloth, are a long wait for the canvas
// otherwise. They lie on a layer of their own over the paper, so nothing has to be copied
// back from the card; the guides go on the overlay above them. The PNG is drawn as before.
// On light paper the inks show through one another; on dark, each covers what is under it.
function inksMix() { return settings.inkMix && luma(settings.paperColor) > 0.2; }

function drawPreview() {
  const ctx = drawingContext, s = previewScale(), d = pixelDensity();
  ctx.save();
  ctx.setTransform(d, 0, 0, d, 0, 0);
  const G = shapes && plan ? glStrokes(ctx.canvas.width, ctx.canvas.height, s * d) : null;
  if (G) {
    const [W, H] = paperDims();
    ctx.fillStyle = settings.paperColor;
    ctx.fillRect(0, 0, W * s, H * s);
  } else {
    if (GLS) GLS.canvas.style.display = 'none';
    drawSheet(ctx, s);
  }
  ctx.restore();
  drawOverlay();
}

function drawSheet(ctx, s) {
  const [W, H] = paperDims();
  ctx.fillStyle = settings.paperColor;
  ctx.fillRect(0, 0, W * s, H * s);
  if (shapes && plan) drawStrokes(ctx, s);
}

// As the pen will draw it: every stroke from the end it is entered at, and the hops the
// pen stays down over drawn too.
function drawStrokes(ctx, s) {
  const { pts, off } = shapes;
  const { order, flip } = plan;
  ctx.save();
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (inksMix()) ctx.globalCompositeOperation = 'multiply';
  let t = 0;
  while (t < order.length) {
    const id = shapes.ink[order[t]], reach = settings.penDown / 100 * penW(id);
    ctx.strokeStyle = penCol(id);
    ctx.lineWidth = penW(id);
    ctx.beginPath();
    let held = 0, lx = NaN, ly = NaN;
    while (t < order.length && shapes.ink[order[t]] === id) {
      const i = order[t], rev = flip[t] === 1;
      t++;
      const a = off[i], b = off[i + 1], step = rev ? -1 : 1;
      let k = rev ? b - 1 : a;
      const x = pts[k * 2], y = pts[k * 2 + 1];
      if (Math.hypot(x - lx, y - ly) <= reach) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      for (let m = 1; m < b - a; m++) { k += step; ctx.lineTo(pts[k * 2], pts[k * 2 + 1]); }
      lx = pts[k * 2]; ly = pts[k * 2 + 1];
      if (++held >= 4000) { ctx.stroke(); ctx.beginPath(); held = 0; lx = ly = NaN; }
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Strokes on the graphics card. Every piece between two points is a little box round it, as
// long as the piece and as wide as the pen, and the card works out how far each pixel of
// the box is from the piece — so its ends are round and the pieces join round, as on paper.
// A pen at a time, the nearest of all its pieces is kept, at four places in every pixel;
// then the pen's ink goes down by how many of the four lie within half a pen of some piece,
// each softened over a quarter of a pixel. So it is the edge of all the pen's pieces
// together that is softened — as the canvas does, stroking them as one path — and two
// passes that overlap by less than a pixel leave no lighter seam between them. Pen after
// pen, in the order they draw, each over the ones before.
let GLS = undefined;         // { canvas, gl, ... } once made, or null when there is no card to use

const GLS_SEG_VERT = `#version 300 es
in vec2 corner;
in vec4 seg;
uniform vec2 uSize;
uniform float uScale;
uniform float uHalf;
out vec2 vP;
flat out vec4 vSeg;
void main() {
  float hw = max(uHalf, 0.5) + 1.0;
  vec2 a = seg.xy * uScale, b = seg.zw * uScale, d = b - a;
  float L = length(d);
  vec2 t = L > 1e-6 ? d / L : vec2(1.0, 0.0), n = vec2(-t.y, t.x);
  vec2 p = mix(a - t * hw, b + t * hw, corner.x) + n * hw * (corner.y * 2.0 - 1.0);
  vP = p; vSeg = vec4(a, b);
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0);
}`;

// how far outside the pen's edge each of four places of the pixel is, in quarters of a
// pixel, offset by half and kept between 0 and 1
const GLS_SEG_FRAG = `#version 300 es
precision highp float;
in vec2 vP;
flat in vec4 vSeg;
uniform float uHalf;
out vec4 o;
float far(vec2 p) {
  vec2 pa = p - vSeg.xy, ba = vSeg.zw - vSeg.xy;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-12), 0.0, 1.0);
  return length(pa - ba * h);
}
void main() {
  float hw = max(uHalf, 0.5);
  vec4 d = vec4(far(vP + vec2(0.125, 0.375)), far(vP + vec2(0.375, -0.125)),
                far(vP + vec2(-0.125, -0.375)), far(vP + vec2(-0.375, 0.125)));
  vec4 v = clamp((d - hw) * 4.0 + 0.5, 0.0, 1.0);
  if (min(min(v.x, v.y), min(v.z, v.w)) >= 1.0) discard;
  o = v;
}`;

const GLS_INK_VERT = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner * 4.0 - 1.0, 0.0, 1.0); }`;

const GLS_INK_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uNear;
uniform vec3 uCol;
uniform float uThin;
uniform float uMix;
out vec4 o;
void main() {
  float cov = (1.0 - dot(texelFetch(uNear, ivec2(gl_FragCoord.xy), 0), vec4(0.25))) * uThin;
  if (cov <= 0.0) discard;
  o = uMix > 0.5 ? vec4(mix(vec3(1.0), uCol, cov), 1.0) : vec4(uCol * cov, cov);
}`;

function glsMake() {
  try {
    const canvas = document.createElement('canvas');
    canvas.className = 'overlay strokes';
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false,
                                              preserveDrawingBuffer: true, depth: false, stencil: false });
    if (!gl) return null;
    const program = (vs, fs) => {
      const prog = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(prog, sh);
      }
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      return prog;
    };
    const seg = program(GLS_SEG_VERT, GLS_SEG_FRAG), ink = program(GLS_INK_VERT, GLS_INK_FRAG);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const segVao = gl.createVertexArray();
    gl.bindVertexArray(segVao);
    const lc = gl.getAttribLocation(seg, 'corner');
    gl.enableVertexAttribArray(lc);
    gl.vertexAttribPointer(lc, 2, gl.FLOAT, false, 0, 0);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const ls = gl.getAttribLocation(seg, 'seg');
    gl.enableVertexAttribArray(ls);
    gl.vertexAttribDivisor(ls, 1);
    const inkVao = gl.createVertexArray();
    gl.bindVertexArray(inkVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    const li = gl.getAttribLocation(ink, 'corner');
    gl.enableVertexAttribArray(li);
    gl.vertexAttribPointer(li, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    const near = gl.createTexture(), fbo = gl.createFramebuffer();
    const G = { canvas, gl, seg, ink, segVao, inkVao, buf, ls, near, fbo, nw: 0, nh: 0,
      data: new Float32Array(4 * 65536), lost: false,
      uSize: gl.getUniformLocation(seg, 'uSize'), uScale: gl.getUniformLocation(seg, 'uScale'),
      uHalf: gl.getUniformLocation(seg, 'uHalf'), uNear: gl.getUniformLocation(ink, 'uNear'),
      uCol: gl.getUniformLocation(ink, 'uCol'), uThin: gl.getUniformLocation(ink, 'uThin'),
      uMix: gl.getUniformLocation(ink, 'uMix') };
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); G.lost = true; drawPreview(); });
    const sheet = document.getElementById('sheet');
    if (sheet) sheet.insertBefore(canvas, OVERLAY && OVERLAY.parentNode === sheet ? OVERLAY : null);
    return G;
  } catch (err) {
    console.warn('strokes drawn without the graphics card:', err.message);
    return null;
  }
}

// The strokes, drawn on the card into a canvas of w × h pixels at k pixels a millimetre;
// null when there is no card to draw with, and the canvas draws them itself.
function glStrokes(w, h, k) {
  if (GLS === undefined) GLS = glsMake();
  if (!GLS || GLS.lost) return null;
  const G = GLS, gl = G.gl, { pts, off } = shapes, { order, flip } = plan;
  let n = 0, data = G.data;
  const put = (x0, y0, x1, y1) => {
    if (n * 4 + 4 > data.length) { const b = new Float32Array(data.length * 2); b.set(data); data = G.data = b; }
    const o = n * 4;
    data[o] = x0; data[o + 1] = y0; data[o + 2] = x1; data[o + 3] = y1;
    n++;
  };
  // as drawStrokes does: the hops the pen stays down over are drawn too
  const runs = [];
  let t = 0;
  while (t < order.length) {
    const id = shapes.ink[order[t]], reach = settings.penDown / 100 * penW(id), first = n;
    let held = 0, lx = NaN, ly = NaN;
    while (t < order.length && shapes.ink[order[t]] === id) {
      const i = order[t], rev = flip[t] === 1;
      t++;
      const a = off[i], b = off[i + 1], step = rev ? -1 : 1;
      let q = rev ? b - 1 : a, x = pts[q * 2], y = pts[q * 2 + 1];
      if (Math.hypot(x - lx, y - ly) <= reach) put(lx, ly, x, y);
      for (let m = 1; m < b - a; m++) {
        q += step;
        const x2 = pts[q * 2], y2 = pts[q * 2 + 1];
        put(x, y, x2, y2);
        x = x2; y = y2;
      }
      lx = x; ly = y;
      if (++held >= 4000) { held = 0; lx = ly = NaN; }
    }
    runs.push({ id, first, count: n - first });
  }
  if (G.canvas.width !== w || G.canvas.height !== h) { G.canvas.width = w; G.canvas.height = h; }
  if (G.nw !== w || G.nh !== h) {
    gl.bindTexture(gl.TEXTURE_2D, G.near);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G.near, 0);
    G.nw = w; G.nh = h;
  }
  gl.viewport(0, 0, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const mix = inksMix(), pc = hexRgb(settings.paperColor).map(c => c / 255);
  if (mix) gl.clearColor(pc[0], pc[1], pc[2], 1); else gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindBuffer(gl.ARRAY_BUFFER, G.buf);
  gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 4), gl.STREAM_DRAW);
  gl.enable(gl.BLEND);
  for (const r of runs) {
    if (!r.count) continue;
    // the nearest piece of this pen at every pixel
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.fbo);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(G.seg);
    gl.uniform2f(G.uSize, w, h);
    gl.uniform1f(G.uScale, k);
    gl.uniform1f(G.uHalf, penW(r.id) * k / 2);
    gl.blendEquation(gl.MIN);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(G.segVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.buf);
    gl.vertexAttribPointer(G.ls, 4, gl.FLOAT, false, 16, r.first * 16);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, r.count);
    // and its ink, over what is there
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(G.ink);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, G.near);
    gl.uniform1i(G.uNear, 0);
    gl.uniform3fv(G.uCol, hexRgb(penCol(r.id)).map(c => c / 255));
    // a pen finer than a pixel is drawn a pixel wide, as faint as it is fine
    gl.uniform1f(G.uThin, Math.min(1, penW(r.id) * k));
    gl.blendEquation(gl.FUNC_ADD);
    gl.uniform1f(G.uMix, mix ? 1 : 0);
    if (mix) gl.blendFunc(gl.ZERO, gl.SRC_COLOR); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(G.inkVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // the next pen clears the same texture: some cards would clear it before this ink has
    // been read from it, unless told to finish what they have
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.flush();
  }
  gl.bindVertexArray(null);
  G.canvas.style.display = '';
  return G.canvas;
}

// The margin, the middles of the layers, their cuts and where the cut guides stand. Never plotted.
let OVERLAY = null, TOOLBAR = null, toolSel = null, toolDoes = null;

function makeOverlay() {
  OVERLAY = document.createElement('canvas');
  OVERLAY.className = 'overlay';
  document.getElementById('sheet').appendChild(OVERLAY);
}

// Which layer the mouse moves, and what it would do, over the sheet.
function drawOverlay() {
  if (!OVERLAY) return;
  const c = canvasEl();
  if (!c) return;
  const [W] = paperDims(), d = pixelDensity();
  const w = Math.round(c.clientWidth * d) || 1, h = Math.round(c.clientHeight * d) || 1;
  if (OVERLAY.width !== w || OVERLAY.height !== h) { OVERLAY.width = w; OVERLAY.height = h; }
  for (const el of [OVERLAY, GLS && GLS.canvas]) {
    if (!el) continue;
    el.style.width = c.style.width; el.style.height = c.style.height;
  }
  const ctx = OVERLAY.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (settings.showGuides) {
    ctx.setTransform(w / W, 0, 0, w / W, 0, 0);
    drawGuides(ctx);
  }
}

////////////////////////////////////////////////////////////////////////////////////////
// The mouse and the keys
//
// One layer is in hand. Dragging slides it over the others, shift-drag turns it, the wheel
// changes its pitch; alt-drag slides the land under all of them, ctrl-drag and ctrl-wheel
// move and zoom the whole drawing. While a drag lasts the lines are found more coarsely.

let settleTimer = null;

function settle() {
  if (settleTimer) clearTimeout(settleTimer);
  settleTimer = setTimeout(() => { settleTimer = null; busy = false; update(); }, 250);
}

function paperPoint(e) {
  const r = canvasEl().getBoundingClientRect();
  const [W, H] = paperDims();
  return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
}

const ZOOM_KEYS = ['zoom', 'moveX', 'moveY'];

function showKeys(keys) { for (const k of keys) if (setters[k]) setters[k](settings[k]); }
function zoomViewAbout(factor, m) {
  const s = settings, z = s.zoom / 100;
  const z2 = Math.round(clamp(z * factor, MIN_VIEW / 100, MAX_VIEW / 100) * 1000) / 1000;
  if (z2 === z) return;
  const k = z2 / z, ox = (area.x0 + area.x1) / 2, oy = (area.y0 + area.y1) / 2;
  const px = m ? m[0] : ox, py = m ? m[1] : oy;
  const cx = ox + s.moveX, cy = oy + s.moveY;
  s.moveX = +clamp(px - (px - cx) * k - ox, -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
  s.moveY = +clamp(py - (py - cy) * k - oy, -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
  s.zoom = Math.round(z2 * 1000) / 10;
  showKeys(ZOOM_KEYS);
  liveUpdate();
}

function resetZoom() {
  for (const k of ZOOM_KEYS) settings[k] = DEFAULTS[k];
  refreshControls();
  update();
}
function foldedSet() {
  try { return new Set(JSON.parse(localStorage.getItem('p5js29-folded') || '[]')); }
  catch (e) { return new Set(); }
}

function saveFolded(set) {
  try { localStorage.setItem('p5js29-folded', JSON.stringify([...set])); } catch (e) { /* no storage */ }
}

function addSection(parent, title, folded) {
  const head = createDiv(title).parent(parent).class('section');
  const body = createDiv('').parent(parent).class('sec-body');
  const set = foldedSet();
  if (set.has(title) || (folded && !set.has('!' + title))) head.addClass('folded');
  head.mousePressed(() => {
    const st = foldedSet();
    if (head.hasClass('folded')) {
      head.removeClass('folded'); st.delete(title); st.add('!' + title);
    } else {
      head.addClass('folded'); st.add(title); st.delete('!' + title);
    }
    saveFolded(st);
  });
  return body;
}

function addSub(parent, title, key) {
  const d = createDiv(title).parent(parent).class('sub');
  if (key) fieldDivs[key] = d;
  return d;
}

function addNote(parent, html) { return createDiv(html).parent(parent).class('note'); }

function setVisible(key, on) {
  if (fieldDivs[key]) fieldDivs[key].style('display', on ? '' : 'none');
}

function resetAll() {
  Object.assign(settings, DEFAULTS);
  refreshControls();
  resizeForPaper();
}

function copyLink(btn) {
  const done = () => {
    btn.html('Copied');
    btn.addClass('copied');
    setTimeout(() => { btn.html('Copy link'); btn.removeClass('copied'); }, 1200);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(location.href).then(done, () => legacyCopy(location.href, done));
  } else {
    legacyCopy(location.href, done);
  }
}

function legacyCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); done(); } catch (e) { /* nothing else to try */ }
  document.body.removeChild(ta);
}

function addSlider(parent, labelText, key, min, max, step, hint, onChange) {
  const field = createDiv('').parent(parent).class('field');
  fieldDivs[key] = field;
  createSpan(labelText).parent(field).class('label');
  const row = createDiv('').parent(field).class('row');
  const sl  = createSlider(min, max, settings[key], step).parent(row);
  const num = createInput(String(settings[key])).parent(row);
  num.attribute('type', 'text');
  num.attribute('inputmode', 'decimal');
  if (hint) createDiv(hint).parent(field).class('note');
  const done = onChange || update;
  bind(key, v => { sl.value(v); num.value(String(v)); });
  sl.input(() => {
    settings[key] = Number(sl.value());
    num.value(String(settings[key]));
    if (settings.liveUpdate && !onChange) { busy = true; liveUpdate(); }
  });
  sl.changed(() => { busy = false; done(); });
  num.input(() => {
    const v = parseNum(num.value());
    if (v === null) return;
    settings[key] = clamp(v, min, max);
    sl.value(settings[key]);
    done();
  });
  return sl;
}

function addSelect(parent, labelText, key, options, onChange, hint) {
  const field = createDiv('').parent(parent).class('field');
  fieldDivs[key] = field;
  createSpan(labelText).parent(field).class('label');
  const sel = createSelect().parent(field);
  for (const o of options) sel.option(o);
  sel.selected(settings[key]);
  if (hint) createDiv(hint).parent(field).class('note');
  bind(key, v => sel.selected(v));
  sel.changed(() => { settings[key] = sel.value(); sel.elt.blur(); (onChange || update)(); });
  return sel;
}

// A select of the pens, by number, each named for what it is now.
function addPenSelect(parent, labelText, key, hint) {
  const field = createDiv('').parent(parent).class('field');
  fieldDivs[key] = field;
  createSpan(labelText).parent(field).class('label');
  const sel = createSelect().parent(field);
  for (let i = 0; i < SLOTS; i++) sel.option(penLabel(i), String(i + 1));
  sel.selected(String(settings[key]));
  if (hint) createDiv(hint).parent(field).class('note');
  bind(key, v => sel.selected(String(v)));
  sel.changed(() => { settings[key] = Number(sel.value()); setters[key](settings[key]); sel.elt.blur(); update(); });
  penSelects.push(sel);
  return sel;
}

function refreshPenSelects() {
  for (const sel of penSelects) {
    const o = sel.elt.options;
    for (let i = 0; i < o.length && i < SLOTS; i++) o[i].text = penLabel(i);
  }
  slotSwatches.forEach((sw, i) => sw.style('background', penCol(i)));
}

function addCheckbox(parent, labelText, key, onChange) {
  const row = createDiv('').parent(parent).class('checkbox-row');
  fieldDivs[key] = row;
  const cb = createCheckbox(labelText, settings[key]).parent(row);
  bind(key, v => cb.checked(!!v));
  cb.changed(() => { settings[key] = cb.checked(); (onChange || update)(); });
  return cb;
}

function addColor(parent, labelText, key, hint) {
  const field = createDiv('').parent(parent).class('field');
  fieldDivs[key] = field;
  createSpan(labelText).parent(field).class('label');
  const cp = createColorPicker(settings[key]).parent(field);
  if (hint) createDiv(hint).parent(field).class('note');
  bind(key, v => cp.value(v));
  cp.input(() => {
    settings[key] = cp.value();
    if (key === 'paperColor' && settings.paperTone !== 'custom') {
      settings.paperTone = 'custom';
      if (setters.paperTone) setters.paperTone('custom');
    }
    refreshPenSelects();
    refreshPenList();
    updateStats();
    drawPreview();
    syncUrl();
  });
  return cp;
}

// A pen of the drawer: its kind, its width, its colour in the preview.
function addPenSlot(parent, i) {
  const box = createDiv('').parent(parent).class('pen-slot');
  const head = createDiv('').parent(box).class('slot-head');
  const sw = createSpan('').parent(head).class('sw');
  slotSwatches[i] = sw;
  createSpan(`Pen ${i + 1}`).parent(head);
  const k = `pen${i + 1}`;
  addSelect(box, 'Kind', k + 'Kind', KINDS, () => {
    const kind = PEN_KINDS[settings[k + 'Kind']];
    if (kind) {
      settings[k + 'Col'] = kind.col;
      settings[k + 'W'] = kind.w;
      setters[k + 'Col'](kind.col);
      setters[k + 'W'](kind.w);
    }
    refreshPenSelects();
    update();
  });
  addSlider(box, 'Width (mm)', k + 'W', 0.05, 20, 0.05, '', () => { refreshPenSelects(); update(); });
  const nibs = createDiv('').parent(box).class('btn-row nibs');
  for (const w of NIBS) {
    createButton(String(w)).parent(nibs).class('inline-btn').mousePressed(() => {
      settings[k + 'W'] = w;
      setters[k + 'W'](w);
      refreshPenSelects();
      update();
    });
  }
  addColor(box, 'Colour', k + 'Col');
}

function refreshPenList() {
  LAYERS.forEach((ly, li) => {
    const b = layerButtons[li];
    if (!b) return;
    const p = perLayer && perLayer[li];
    const on = p && p.strokes > 0;
    b.style('display', on ? '' : 'none');
    if (on) {
      const sw = [...p.pens].sort().map(i =>
        `<span class="sw" style="background:${penCol(i)}"></span>`).join('');
      b.html(`${sw}SVG [${ly.label}] — ${groupNum(p.strokes)} strokes, ${(p.ink / 1000).toFixed(1)} m`);
    }
  });
  if (!penListDiv) return;
  if (!perPen) { penListDiv.html(''); return; }
  let html = '';
  for (const i of penOrder()) {
    const p = perPen[i];
    if (!p || !p.strokes) continue;
    const names = LAYERS.filter((ly, li) => perLayer && perLayer[li].pens.has(i)).map(ly => ly.label).join(', ');
    const sec = p.downs * PEN_CYCLE_S + p.ink / DRAW_SPEED + (p.travel || 0) / TRAVEL_SPEED;
    html += `<div class="pen-row"><span class="sw" style="background:${penCol(i)}"></span>` +
      `<span>${penLabel(i)} — <b>${groupNum(p.strokes)}</b> strokes, ` +
      `<b>${(p.ink / 1000).toFixed(1)}</b> m, ${formatDuration(sec)}` +
      `${names ? ` · ${names}` : ''}</span></div>`;
  }
  penListDiv.html(html);
}

////////////////////////////////////////////////////////////////////////////////////////
// SVG
//
// No fills, no background rectangle — everything in the file is meant to be plotted.
// stroke-width is each pen's own nib and the caps are round. Strokes come out in the order
// the pen should visit them, a hop the pen stays down over is a line like any other, and
// the link that rebuilds the sheet is in the header comment.

function svgGroup(keep, pen, id, n) {
  const { pts, off } = shapes;
  const { order, flip } = plan;
  const f = n => String(+n.toFixed(3));
  const CHUNK = 400, reach = settings.penDown / 100 * penW(pen);
  let body = '', d = '', held = 0, count = 0, ex = NaN, ey = NaN;
  for (let t = 0; t < order.length; t++) {
    const i = order[t];
    if (shapes.ink[i] !== pen || !keep(i)) continue;
    const rev = flip[t] === 1;
    const a = off[i], b = off[i + 1], n = b - a;
    count++;
    let k = rev ? b - 1 : a;
    let px = pts[k * 2], py = pts[k * 2 + 1];
    d += (d && Math.hypot(px - ex, py - ey) <= reach ? 'L' : 'M') + `${f(px)},${f(py)}`;
    for (let m = 1; m < n; m++) {
      k += rev ? -1 : 1;
      const x = pts[k * 2], y = pts[k * 2 + 1];
      if (y === py)      d += `h${f(x - px)}`;
      else if (x === px) d += `v${f(y - py)}`;
      else               d += `l${f(x - px)},${f(y - py)}`;
      px = x; py = y;
    }
    ex = px; ey = py;
    if (++held >= CHUNK) { body += `  <path d="${d}"/>\n`; d = ''; held = 0; }
  }
  if (d) body += `  <path d="${d}"/>\n`;
  if (!count) return null;
  return `<g id="${id}" inkscape:label="${n} ${id}" fill="none" stroke="${penCol(pen)}" ` +
    `stroke-width="${f(penW(pen))}" ` +
    `stroke-linecap="round" stroke-linejoin="round">\n${body}</g>\n`;
}

function penId(i) { return `pen${i + 1}-${penKind(i).replace(/\s+/g, '-')}`; }

// plotly puts the top left corner of what a file draws — not of its sheet — under the pen, and
// shrinks what it draws to fit the machine. So files of one sheet fall on each other only if
// each draws as far as the others: one that does not gets a dot in the corner it misses.
// Where the sheet has cut guides that is the place of a guide, so no new dot is on the paper.
function placeMarks(groups) {
  const { pts, off } = shapes;
  const box = keep => {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i + 1 < off.length; i++) {
      if (!keep(i)) continue;
      for (let k = off[i]; k < off[i + 1]; k++) {
        b[0] = Math.min(b[0], pts[k * 2]); b[1] = Math.min(b[1], pts[k * 2 + 1]);
        b[2] = Math.max(b[2], pts[k * 2]); b[3] = Math.max(b[3], pts[k * 2 + 1]);
      }
    }
    return b;
  };
  const all = box(() => true), own = box(i => groups.some(([keep, pen]) => shapes.ink[i] === pen && keep(i)));
  if (own[0] === Infinity) return null;
  const off1 = k => Math.abs(all[k] - own[k]) > 1e-6, f = v => String(+v.toFixed(3));
  let d = '';
  if (off1(0) || off1(1)) d += `M${f(all[0])},${f(all[1])}l${EPS},${EPS}`;
  if (off1(2) || off1(3)) d += `M${f(all[2])},${f(all[3])}l${-EPS},${-EPS}`;
  if (!d) return null;
  const pen = groups.find(([keep, p]) => shapes.ink.some((id, i) => id === p && keep(i)))[1];
  const id = `place-marks-${penId(pen)}`;
  return `<g id="${id}" inkscape:label="1 ${id}" fill="none" stroke="${penCol(pen)}" ` +
    `stroke-width="${f(penW(pen))}" stroke-linecap="round" stroke-linejoin="round">\n` +
    `  <path d="${d}"/>\n</g>\n`;
}

function svgFile(groups, tag) {
  const [W, H] = paperDims();
  // The groups are numbered as they stand in the file, the order they are drawn in.
  const marks = placeMarks(groups);
  let body = marks || '', n = marks ? 1 : 0;
  for (const [keep, pen, id] of groups) {
    const g = svgGroup(keep, pen, id, n + 1);
    if (g) { body += g; n++; }
  }
  if (!body) return null;
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<!-- ${metaComment().replace(/--/g, '- -')} pass=${tag} -->\n` +
    `<!-- ${location.origin === 'null' ? '' : location.origin}${location.pathname}` +
    `#${encodeState().replace(/--/g, '-%2D')} -->\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" ` +
    `width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">\n` +
    body +
    `</svg>\n`;
}

function exportSvg(what) {
  wetNow();
  if (!shapes || !plan || !strokes) {
    alert('Nothing to export — no line is left on this sheet.');
    return;
  }
  // the cut guides in a group of their own ahead of their pen's lines
  const guides = j => shapes.lay[j] === L_GUIDES, rest = j => shapes.lay[j] !== L_GUIDES;
  const penGroups = i => [[guides, i, `cut-guides-${penId(i)}`], [rest, i, penId(i)]];
  const files = [];
  if (what.all) {
    files.push([penOrder().flatMap(penGroups), 'everything']);
  } else if (what.perPen) {
    for (const i of penOrder()) {
      if (perPen[i] && perPen[i].strokes) {
        const w = penW(i);
        files.push([penGroups(i), `pen${i + 1} ${penKind(i)} ${+w.toFixed(2)}mm`]);
      }
    }
  } else if (what.layer !== undefined) {
    const li = what.layer;
    files.push([penOrder().map(i => [j => shapes.lay[j] === li, i, `${LAYERS[li].id}-${penId(i)}`]),
                LAYERS[li].id]);
  }
  const stamp = timestamp();
  let saved = 0;
  for (const [groups, tag] of files) {
    const svg = svgFile(groups, tag);
    if (!svg) continue;
    saveStrings([svg], `${fileStem()} ${tag} ${stamp}`, 'svg');
    saved++;
  }
  if (!saved) alert('Nothing in that part of the sheet.');
}

function exportPng() {
  const [W, H] = paperDims();
  let pxmm = Math.max(1, settings.pngDpi / 25.4);
  const most = 1.2e8;
  if (W * H * pxmm * pxmm > most) pxmm = Math.sqrt(most / (W * H));
  const c = document.createElement('canvas');
  c.width = Math.round(W * pxmm);
  c.height = Math.round(H * pxmm);
  drawSheet(c.getContext('2d'), pxmm);
  const name = `${fileStem()} ${Math.round(pxmm * 25.4)}dpi ${timestamp()}.png`;
  c.toBlob(blob => {
    if (!blob) { alert('The picture could not be made — try a lower dpi.'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }, 'image/png');
}
