////////////////////////////////////////////////////////////////////////////////////////
// Dithered orbs — a table of balls shaded by dithering, plotted in as few strokes as can be
//
// Each ball has a shade: ink below a horizon and round the rim, paper above. A pattern cuts
// the shade into pixels of ink — blue noise, halftone, grids, worms, scales, circuits — and
// its thresholds are ranked over the ball, so a tone of 30 % is 30 % of the pixels whatever
// the pattern. Damage then tears the bitmap: strips slip, blocks are copied from elsewhere,
// flakes come off, dirt settles. It grows along a ball and along the table.
//
// The pixels are not plotted as dots. A pen lift costs as much time as 18 mm of line, so the
// pixels that touch are passed in one go: the sketch looks for the fewest paths that go
// through every pixel once (see "Fewest strokes").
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
const SHADES = ['horizon', 'lit ball', 'crescent', 'hollow', 'core', 'even'];
const INK_SIDES = ['the light', 'the shadow'];
const DEALS = ['in order', 'shuffled', 'one', 'a row each', 'a column each'];
const DRAW_AS = ['fewest strokes', 'rows', 'a dot a pixel'];
const TABLES = ['ball by ball', 'left to right', 'top to bottom', 'from the middle out', 'by the seed', 'the same everywhere'];
const ON_BALL = ['toward an angle', 'toward the edge', 'toward the middle', 'in lumps'];
const WAYS = ['sideways', 'down'];
const BORDERS = ['none', 'line', 'double'];
const FRAMES = ['rectangle', 'rounded', 'disc', 'ellipse', 'hexagon', 'octagon', 'diamond', 'arch'];
const MARK_AT = ['sheet', 'picture'];

// What goes on the sheet.
const LAYERS = [
  { id: 'balls', label: 'balls' },
  { id: 'damage', label: 'damage' },
  { id: 'wide', label: 'black in the wide pen' },
  { id: 'edges', label: 'edges of the balls' },
  { id: 'border', label: 'border' },
  { id: 'guides', label: 'cut guides' },
];
const L_BALL = 0, L_DMG = 1, L_BULK = 2, L_RIM = 3, L_BORDER = 4, L_GUIDES = 5;

const MAX_STROKES    = 400_000;
const BUSY_STROKES   = 60_000;
const MAX_PIXELS     = 6e6;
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
  margin: 22,
  paperTone: 'white',
  paperColor: '#fbfaf5',   // the preview only — the files have no background
  border: 'none',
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
  ballPen: 1,
  secondPen: 2,
  dmgPen: 2,
  outlinePen: 1,
  bulkPen: 3,
  borderPen: 1,
  inkMix: true,            // the preview shows inks through one another

  seed: 7,

  // the table
  cols: 3,
  rows: 4,
  gapX: 13,                // mm
  gapY: 13,
  ballSize: 100,           // % of its place
  sizeVary: 0,             // % — some smaller, by the seed
  stagger: false,          // every other row half a place along
  spread: true,            // the places fill the picture
  secondShare: 0,          // % of the balls in the second pen
  outline: true,

  // the shade
  shade: 'horizon',
  inkSide: 'the light',
  lightAngle: 97,          // ° — where the ink lies: 90 the bottom
  horizon: 5,              // % of the radius, from the middle toward the ink
  soft: 95,                // % — how wide the half-tones are
  rim: 90,                 // % — ink round the rim
  rimW: 16,                // % of the radius
  clouds: 12,              // %
  toneMin: 0,              // %
  toneMax: 100,
  phase: 0,                // % — the horizon moves from the first ball to the last
  turn: 0,                 // ° from ball to ball
  varyLight: 12,           // % by the seed

  // the pattern
  pattern: 'stipple',
  deal: 'in order',
  picks: '',               // balls given a pattern by hand: number:pattern, …
  cell: 4.2,               // mm — the pattern's size
  cellVary: 0,             // %
  patAngle: 0,             // °
  patTurn: 0,              // ° from ball to ball
  wrap: 35,                // % — bent round the ball
  grit: 14,                // % — the edges of the pattern dissolved in noise

  // the damage
  dmg: 85,                 // %
  dmgTable: 'ball by ball',
  dmgRise: 100,            // % — how much of it comes along the table
  dmgBall: 'toward an angle',
  dmgAngle: 35,            // °
  dmgGrad: 80,             // % — how much of it comes along the ball
  tear: 60,                // % — strips slipped
  tearMax: 45,             // % of the radius
  tearH: 5,                // mm
  tearWay: 'sideways',
  spill: true,             // what is torn may leave the ball
  blocks: 35,              // % — blocks copied from elsewhere
  mosaic: 25,
  stuck: 30,
  invert: 20,
  blockSize: 13,           // mm
  flakes: 35,              // %
  flakeSize: 7,            // mm
  dirt: 30,
  scratches: 30,
  scratchAngle: -35,       // °
  dmgRed: 30,              // % of what is broken goes to the damage's pen

  // the strokes
  px: 0.31,                // mm — one pixel: just under the nib, so one pass inks it
  drawAs: 'fewest strokes',
  diagonal: true,          // pixels that touch by a corner are passed in one go
  grain: 4,                // pixels — a smaller mark is swept up to the next one
  slants: true,
  fillPct: 90,             // % of the nib from one pass to the next
  bulk: false,             // wide black goes to a wide pen
  trainMax: 2,             // m — the longest stroke without a lift; 50 no end

  zoom: 100,               // %
  moveX: 0,                // mm
  moveY: 0,

  // output
  penDown: 0,              // % of the nib — a hop shorter than this is drawn, not lifted over
  minPiece: 0,             // mm — a shorter stroke is dropped
  optimiseOrder: true,
  joinStrokes: true,       // strokes that meet end to end are drawn as one
  wetSafe: true,           // the order keeps the pen off ink still wet
  dryTime: 120,            // s — how long ink stays wet
  wetZone: 1.5,            // × the line — how wide the paper round a line stays wet
  liveUpdate: true,
  showGuides: false,
  pngDpi: 200,
};
// every link made before counts on these: the meaning of a key never changes
const DEFAULTS = { ...settings };

// ---------------------------------------------------------------------------------------
// A scene is the whole picture, but the sheet and the pens stay as they are.

const CLEAN = { dmg: 0 };
const SCENES = [
  { label: '— select a scene —' },
  { label: 'Twelve patterns, falling apart', s: {} },
  { label: 'Eight balls, unharmed', s: { cols: 2, rows: 4, ...CLEAN } },
  { label: 'Pattern sampler: thirty balls', s: { cols: 5, rows: 6, gapX: 6, gapY: 6, cell: 3, ...CLEAN } },
  { label: 'One halftone, twelve accidents', s: { deal: 'one', pattern: 'halftone', dmg: 100, dmgTable: 'by the seed', dmgRise: 45, grit: 0 } },
  { label: 'Phases of a moon', s: { cols: 5, rows: 5, gapX: 6, gapY: 6, deal: 'one', pattern: 'stipple', phase: 130, horizon: 0, soft: 70, rim: 40, varyLight: 0, dmg: 0, grain: 4 } },
  { label: 'Signal lost, left to right', s: { cols: 4, rows: 6, gapX: 8, gapY: 8, deal: 'a row each', pattern: 'grid', cell: 3.4, dmgTable: 'left to right', dmg: 100, dmgGrad: 40, tearMax: 60, dmgRed: 40 } },
  { label: 'One great ball, corroded', s: { cols: 1, rows: 1, deal: 'one', pattern: 'worms', cell: 7, flakes: 70, flakeSize: 16, tear: 35, tearH: 9, blocks: 40, blockSize: 32, dirt: 50, dmgAngle: -60, dmgGrad: 100, dmg: 100, horizon: -20 } },
  { label: 'Planet with a slipped scan', s: { cols: 1, rows: 1, deal: 'one', pattern: 'bands', cell: 14, tear: 100, tearH: 12, tearMax: 50, blocks: 0, mosaic: 0, stuck: 60, invert: 0, blockSize: 40, flakes: 0, dirt: 10, scratches: 0, dmgBall: 'toward the edge', dmgGrad: 30 } },
  { label: 'Fingerprints', s: { cols: 2, rows: 3, deal: 'one', pattern: 'fingerprints', cell: 5, shade: 'hollow', soft: 160, dmg: 50, tear: 20, dirt: 60 } },
  { label: 'Labyrinths, a dot nowhere', s: { cols: 3, rows: 4, deal: 'one', pattern: 'worms', cellVary: 90, cell: 6, soft: 180, rim: 60, dmg: 0, grain: 12 } },
  { label: 'Eclipses', s: { cols: 3, rows: 4, shade: 'crescent', turn: 30, soft: 45, rim: 0, deal: 'one', pattern: 'lines', patTurn: 30, dmg: 45 } },
  { label: 'Circuits, short-circuited', s: { cols: 2, rows: 3, deal: 'one', pattern: 'circuit', cell: 5, soft: 200, grit: 0, wrap: 60, dmg: 100, stuck: 70, mosaic: 60, flakes: 10, dmgRed: 45 } },
  { label: 'Red ones among them', s: { cols: 6, rows: 8, gapX: 5, gapY: 5, secondShare: 14, deal: 'shuffled', cell: 2.6, dmg: 30, dmgRise: 0, dmgRed: 0, varyLight: 25 } },
  { label: 'Bubbles: staggered, sizes mixed', s: { cols: 5, rows: 8, gapX: 3, gapY: 3, stagger: true, sizeVary: 65, deal: 'shuffled', cell: 2.8, shade: 'lit ball', dmg: 25 } },
  { label: 'Sunflower, moiré, ripples, spiral', s: { cols: 2, rows: 2, cell: 5, deal: 'in order', pattern: 'sunflower', picks: '2:moire,3:ripples,4:spiral', grit: 0, dmg: 60, wrap: 70 } },
  { label: 'Shadows: the ink on the dark side', s: { inkSide: 'the shadow', shade: 'lit ball', lightAngle: -125, soft: 120, rim: 0, dmg: 60, horizon: 10 } },
  { label: 'Scrap: everything broken', s: { dmg: 100, dmgRise: 0, dmgGrad: 30, deal: 'shuffled', tear: 100, tearMax: 80, blocks: 80, mosaic: 60, stuck: 70, invert: 60, flakes: 60, dirt: 50, scratches: 70, dmgRed: 40 } },
];

const SCENE_KEEPS = ['paper', 'orientation', 'customUnit', 'customW', 'customH', 'margin', 'paperTone', 'paperColor', 'cropMarks', 'cropMarkAt',
  'cropMarkGap', 'inkMix', 'optimiseOrder', 'joinStrokes', 'wetSafe', 'dryTime', 'wetZone', 'trainMax', 'liveUpdate', 'showGuides', 'pngDpi', 'seed',
  'ballPen', 'secondPen', 'dmgPen', 'outlinePen', 'bulkPen', 'bulk', 'borderPen', 'border', 'px', 'drawAs', 'fillPct'];
for (let i = 1; i <= SLOTS; i++) SCENE_KEEPS.push(`pen${i}Kind`, `pen${i}W`, `pen${i}Col`);

function applyScene(sc) {
  const kept = {};
  for (const k of SCENE_KEEPS) kept[k] = settings[k];
  Object.assign(settings, DEFAULTS, sc.s || {}, kept);
  lastScene = sc.label;
  refreshControls();
  resizeForPaper();
}

// A sheet rolled at random, within what keeps it readable.
function surprise() {
  const s = settings, kept = {};
  for (const k of SCENE_KEEPS) kept[k] = s[k];
  const R = Math.random, pick = l => l[Math.floor(R() * l.length)], int = (a, b) => Math.round(a + (b - a) * R());
  Object.assign(s, DEFAULTS, kept);
  s.seed = int(0, 99999);
  [s.cols, s.rows] = pick([[1, 1], [2, 2], [2, 3], [3, 4], [3, 4], [4, 6], [5, 7]]);
  const [W, H] = paperDims();
  if (W > H) [s.cols, s.rows] = [s.rows, s.cols];
  s.gapX = s.gapY = int(3, 14);
  s.stagger = R() < 0.2;
  s.sizeVary = R() < 0.25 ? int(20, 60) : 0;
  s.secondShare = R() < 0.3 ? int(10, 35) : 0;
  s.pattern = pick(PATTERN_NAMES);
  s.deal = pick(DEALS);
  s.shade = R() < 0.5 ? 'horizon' : pick(SHAPES_ROLLED);
  s.lightAngle = int(-180, 180);
  s.horizon = int(-30, 35);
  s.soft = int(40, 180);
  s.rim = R() < 0.6 ? int(40, 100) : 0;
  s.phase = R() < 0.25 ? int(-90, 90) : 0;
  s.turn = R() < 0.25 ? int(-45, 45) : 0;
  s.cell = +(clamp(160 / Math.max(s.cols, s.rows), 5, 40) * (0.12 + 0.13 * R())).toFixed(1) + 1.5;
  s.patAngle = R() < 0.5 ? 0 : int(-90, 90);
  s.wrap = int(0, 90);
  s.grit = R() < 0.4 ? 0 : int(5, 45);
  s.dmg = int(20, 100);
  s.dmgTable = pick(TABLES);
  s.dmgBall = pick(ON_BALL);
  s.dmgAngle = int(-180, 180);
  s.dmgGrad = int(30, 100);
  for (const k of ['tear', 'blocks', 'mosaic', 'stuck', 'invert', 'flakes', 'dirt', 'scratches']) s[k] = R() < 0.35 ? 0 : int(10, 80);
  s.tearMax = int(15, 80);
  s.tearWay = R() < 0.8 ? 'sideways' : 'down';
  s.dmgRed = int(0, 60);
  lastScene = '';
  refreshControls();
  update();
}
const SHAPES_ROLLED = ['lit ball', 'crescent', 'hollow', 'core'];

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

function addSeedField(parent) {
  const field = createDiv('').parent(parent).class('field');
  fieldDivs.seed = field;
  createSpan('Seed').parent(field).class('label');
  const row = createDiv('').parent(field).class('row');
  const num = createInput(String(settings.seed)).parent(row);
  num.attribute('type', 'text');
  num.attribute('inputmode', 'numeric');
  const btn = createButton('Roll').parent(row).class('inline-btn');
  createDiv('Which pattern falls where when they are shuffled, the noise, what breaks and how. ' +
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

function addTextField(parent, labelText, key, hint, onInput) {
  const field = createDiv('').parent(parent).class('field');
  fieldDivs[key] = field;
  createSpan(labelText).parent(field).class('label');
  const inp = createInput(String(settings[key])).parent(field);
  inp.attribute('type', 'text');
  inp.attribute('spellcheck', 'false');
  inp.style('width', '100%');
  inp.style('box-sizing', 'border-box');
  inp.style('font-family', 'monospace');
  if (hint) createDiv(hint).parent(field).class('note');
  setters[key] = v => { if (inp.value() !== v) inp.value(v); };
  inp.input(() => { settings[key] = inp.value(); (onInput || update)(); });
  return { field, inp };
}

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

function makeToolbar() {
  TOOLBAR = createDiv('').id('toolbar').elt;
  document.getElementById('canvas-container').insertBefore(TOOLBAR, document.getElementById('sheet'));
  createSpan('<kbd>click</kbd> a ball for its next pattern (<kbd>shift</kbd> back) · <kbd>drag</kbd> across turns the light, up and down moves the horizon · ' +
    '<kbd>wheel</kbd> the pattern · <kbd>shift</kbd>+<kbd>wheel</kbd> the damage · <kbd>ctrl</kbd>+<kbd>wheel</kbd> zoom').parent(TOOLBAR).class('does');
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
  ctx.setLineDash([]);
  ctx.font = '4px sans-serif';
  for (const b of BALLS) {
    ctx.beginPath();
    ctx.arc(b.cx, b.cy, b.R, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.fillText(`${b.i + 1} ${b.pat}, damage ${Math.round(b.dmg * 100)} %`, b.cx - b.R, b.cy - b.R - 1);
  }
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
// A click gives a ball the next pattern. A drag turns the light and moves the horizon of all
// of them. The wheel sizes the pattern, shift-wheel the damage; ctrl-drag and ctrl-wheel move
// and zoom the whole drawing.

function nextPattern(p, dir) {
  const b = BALLS.find(o => Math.hypot(o.cx - p[0], o.cy - p[1]) <= o.R);
  if (!b) return;
  const all = picksParsed(), n = PATTERN_NAMES.length;
  all[b.i] = PATTERN_NAMES[(PATTERN_NAMES.indexOf(b.pat) + dir + n) % n];
  settings.picks = Object.keys(all).map(k => `${Number(k) + 1}:${all[k]}`).join(',');
  showKeys(['picks']);
  update();
}

function attachPointer() {
  const c = canvasEl();
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.button !== 1) return;
    const s = settings;
    drag = { pan: e.button === 1 || e.ctrlKey || e.metaKey, x: e.clientX, y: e.clientY, p: paperPoint(e), moved: false,
             vx: s.moveX, vy: s.moveY, a: s.lightAngle, h: s.horizon, shift: e.shiftKey };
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
    if (drag.pan) {
      const p = paperPoint(e);
      s.moveX = +clamp(drag.vx + p[0] - drag.p[0], -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
      s.moveY = +clamp(drag.vy + p[1] - drag.p[1], -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
      showKeys(ZOOM_KEYS);
    } else {
      s.lightAngle = Math.round(((drag.a - dx * 0.5 + 180) % 360 + 360) % 360 - 180);
      s.horizon = Math.round(clamp(drag.h + dy * 0.4, -120, 120));
      showKeys(['lightAngle', 'horizon']);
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
    if (d.moved) update();
    else if (!d.pan && e.type === 'pointerup') nextPattern(d.p, d.shift ? -1 : 1);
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
      s.dmg = Math.round(clamp(s.dmg - delta * 0.05, 0, 100));
      showKeys(['dmg']);
      liveUpdate();
    } else {
      s.cell = +clamp(s.cell * Math.exp(-delta * 0.0008), 1, 80).toFixed(2);
      showKeys(['cell']);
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
    const change = (key, v) => { s[key] = v; refreshControls(); update(); };
    switch (e.key) {
      case 'r': case 'R': change('seed', Math.floor(Math.random() * 100000)); break;
      case '[': change('seed', Math.max(0, Math.round(s.seed) - 1)); break;
      case ']': change('seed', Math.round(s.seed) + 1); break;
      case 'd': case 'D': surprise(); break;
      case 'p': case 'P': stepOf('pattern', PATTERN_NAMES, dir); break;
      case 'o': case 'O': stepOf('deal', DEALS, dir); break;
      case 'l': case 'L': stepOf('shade', SHADES, dir); break;
      case 'i': case 'I': stepOf('inkSide', INK_SIDES, dir); break;
      case 't': case 'T': stepOf('dmgTable', TABLES, dir); break;
      case 'b': case 'B': stepOf('dmgBall', ON_BALL, dir); break;
      case 'c': change('cols', clamp(Math.round(s.cols) + 1, 1, 40)); break;
      case 'C': change('cols', clamp(Math.round(s.cols) - 1, 1, 40)); break;
      case 'w': change('rows', clamp(Math.round(s.rows) + 1, 1, 40)); break;
      case 'W': change('rows', clamp(Math.round(s.rows) - 1, 1, 40)); break;
      case '0': change('picks', ''); break;
      case '+': case '=': change('dmg', Math.min(100, s.dmg + 10)); break;
      case '-': case '_': change('dmg', Math.max(0, s.dmg - 10)); break;
      case 's': case 'S': {
        const n = SCENES.length - 1, i = SCENES.findIndex(sc => sc.label === lastScene);
        const j = e.key === 'S' ? (i <= 1 ? n : i - 1) : (i < 1 || i >= n ? 1 : i + 1);
        applyScene(SCENES[j]);
        break;
      }
      case 'x': case 'X': change('cropMarks', !s.cropMarks); break;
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
  show(['dryTime', 'wetZone'], s.optimiseOrder && s.wetSafe);
  setVisible('borderPen', s.border !== 'none');
  setVisible('outlinePen', s.outline);
  setVisible('secondPen', s.secondShare > 0);
  setVisible('lightAngle', !['hollow', 'core', 'even'].includes(s.shade));
  setVisible('soft', s.shade !== 'even');
  setVisible('rimW', s.rim > 0);
  setVisible('pattern', s.deal !== 'shuffled');
  show(['dmgTable', 'dmgRise', 'dmgBall', 'dmgGrad', 'dmgPen', 'dmgRed'], s.dmg > 0);
  setVisible('dmgAngle', s.dmg > 0 && s.dmgBall === 'toward an angle');
  show(['tearMax', 'tearH', 'tearWay', 'spill'], s.tear > 0);
  setVisible('blockSize', s.blocks > 0 || s.mosaic > 0 || s.stuck > 0 || s.invert > 0);
  setVisible('flakeSize', s.flakes > 0 || s.dirt > 0);
  setVisible('scratchAngle', s.scratches > 0);
  setVisible('diagonal', s.drawAs === 'fewest strokes');
  setVisible('bulkPen', s.bulk);
  refreshPenList();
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
    '<div><kbd>click</kbd> a ball for its next pattern, <kbd>shift</kbd>+<kbd>click</kbd> the one before · <kbd>0</kbd> none by hand</div>' +
    '<div><kbd>drag</kbd> across turns the light, up and down moves the horizon</div>' +
    '<div><kbd>wheel</kbd> the size of the pattern · <kbd>shift</kbd>+<kbd>wheel</kbd> or <kbd>+</kbd><kbd>−</kbd> the damage</div>' +
    '<div><kbd>C</kbd> <kbd>W</kbd> a column, a row more (with <kbd>shift</kbd> one less) · <kbd>P</kbd> the pattern · <kbd>O</kbd> how they are dealt · <kbd>L</kbd> the shade · <kbd>I</kbd> light or shadow inked · <kbd>T</kbd> <kbd>B</kbd> where the damage grows (with <kbd>shift</kbd> back)</div>' +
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
  addNote(sec, '<b>S</b> steps through them. The sheet, the pens, the pixel and the seed stay as they are.');
  createButton('Roll the dice').parent(sec).mousePressed(surprise);
  addSeedField(sec);

  sec = addSection(root, 'Table');
  addSlider(sec, 'Columns', 'cols', 1, 40, 1);
  addSlider(sec, 'Rows', 'rows', 1, 40, 1);
  addSlider(sec, 'Between columns (mm)', 'gapX', 0, 100, 0.5);
  addSlider(sec, 'Between rows (mm)', 'gapY', 0, 100, 0.5);
  addSlider(sec, 'Balls (% of their place)', 'ballSize', 10, 100, 1);
  addSlider(sec, 'Some smaller (%)', 'sizeVary', 0, 95, 1);
  addCheckbox(sec, 'Spread over the whole picture', 'spread', resync);
  addCheckbox(sec, 'Every other row half a place along', 'stagger', resync);
  addSlider(sec, 'Balls in the second pen (%)', 'secondShare', 0, 100, 1);
  addPenSelect(sec, 'Ball pen', 'ballPen');
  addPenSelect(sec, 'Second pen', 'secondPen');
  addCheckbox(sec, 'Draw the edge of a ball', 'outline', resync);
  addPenSelect(sec, 'Edge pen', 'outlinePen');

  sec = addSection(root, 'Shade');
  addSelect(sec, 'Shade', 'shade', SHADES, resync,
    '<b>horizon</b> — ink below a line; <b>lit ball</b> — as a lamp would; <b>hollow</b> and <b>core</b> — round the middle; <b>even</b> — one tone. <b>L</b>.');
  addSelect(sec, 'What is inked', 'inkSide', INK_SIDES, resync,
    '<b>the light</b> — as white ink on black paper; <b>the shadow</b> — as black ink on white. <b>I</b>.');
  addSlider(sec, 'Ink toward (°)', 'lightAngle', -180, 180, 1, '90 — the bottom; 0 — the right.');
  addSlider(sec, 'Horizon (% of the radius)', 'horizon', -120, 120, 1, 'More — less ink.');
  addSlider(sec, 'Half-tones, wide (%)', 'soft', 2, 300, 1);
  addSlider(sec, 'Ink round the rim (%)', 'rim', 0, 100, 1);
  addSlider(sec, 'Rim, wide (% of the radius)', 'rimW', 1, 100, 1);
  addSlider(sec, 'Clouds (%)', 'clouds', 0, 100, 1);
  addSlider(sec, 'Lightest (% ink)', 'toneMin', 0, 100, 1);
  addSlider(sec, 'Darkest (% ink)', 'toneMax', 0, 100, 1);
  addSub(sec, 'From ball to ball', 'subVary');
  addSlider(sec, 'Horizon moves along the table (%)', 'phase', -150, 150, 1, 'As the phases of a moon.');
  addSlider(sec, 'Light turns (° a ball)', 'turn', -180, 180, 1);
  addSlider(sec, 'By the seed (%)', 'varyLight', 0, 100, 1);

  sec = addSection(root, 'Pattern');
  addSelect(sec, 'Dealt', 'deal', DEALS, resync, '<b>in order</b> — a pattern a ball, from the one below on. <b>O</b>.');
  addSelect(sec, 'Pattern', 'pattern', PATTERN_NAMES, resync, '<b>P</b>.');
  addTextField(sec, 'Given by hand', 'picks', 'Ball:pattern, a comma between them. A <b>click</b> on a ball gives it the next one.');
  addSlider(sec, 'Size (mm)', 'cell', 1, 80, 0.1, 'The <b>wheel</b> over the sheet.');
  addSlider(sec, 'Size by the seed (%)', 'cellVary', 0, 100, 1);
  addSlider(sec, 'Turned (°)', 'patAngle', -180, 180, 1);
  addSlider(sec, 'Turned from ball to ball (°)', 'patTurn', -180, 180, 1);
  addSlider(sec, 'Bent round the ball (%)', 'wrap', 0, 150, 1);
  addSlider(sec, 'Dissolved in noise (%)', 'grit', 0, 150, 1, '0 — clean edges and fewer strokes.');

  sec = addSection(root, 'Damage');
  addSlider(sec, 'Damage (%)', 'dmg', 0, 100, 1, 'All of it together. <b>shift</b>+wheel over the sheet.');
  addSub(sec, 'Where it grows', 'subGrow');
  addSelect(sec, 'Along the table', 'dmgTable', TABLES, resync, '<b>T</b>.');
  addSlider(sec, 'How much of it comes that way (%)', 'dmgRise', 0, 100, 1, '100 — the first ball is whole; 0 — all alike.');
  addSelect(sec, 'On a ball', 'dmgBall', ON_BALL, resync, '<b>B</b>.');
  addSlider(sec, 'Toward (°)', 'dmgAngle', -180, 180, 1, '0 — the right; 90 — the bottom.');
  addSlider(sec, 'How much of it comes that way (%)', 'dmgGrad', 0, 100, 1);
  addSub(sec, 'Torn', 'subTorn');
  addSlider(sec, 'Strips slipped (%)', 'tear', 0, 100, 1);
  addSlider(sec, 'As far as (% of the radius)', 'tearMax', 1, 200, 1);
  addSlider(sec, 'Strips, high (mm)', 'tearH', 0.6, 60, 0.1);
  addSelect(sec, 'They slip', 'tearWay', WAYS, resync);
  addCheckbox(sec, 'Out past the edge of the ball', 'spill', resync);
  addSub(sec, 'Blocks', 'subBlocks');
  addSlider(sec, 'Copied from elsewhere (%)', 'blocks', 0, 100, 1);
  addSlider(sec, 'Coarse (%)', 'mosaic', 0, 100, 1);
  addSlider(sec, 'Stuck: one column drawn out (%)', 'stuck', 0, 100, 1);
  addSlider(sec, 'Inside out (%)', 'invert', 0, 100, 1);
  addSlider(sec, 'Blocks (mm)', 'blockSize', 1, 150, 0.5);
  addSub(sec, 'Worn', 'subWorn');
  addSlider(sec, 'Flaked off (%)', 'flakes', 0, 100, 1);
  addSlider(sec, 'Dirt (%)', 'dirt', 0, 100, 1);
  addSlider(sec, 'Flakes and dirt, lumps of (mm)', 'flakeSize', 1, 100, 0.5);
  addSlider(sec, 'Scratches (%)', 'scratches', 0, 100, 1);
  addSlider(sec, 'Scratches at (°)', 'scratchAngle', -90, 90, 1);
  addSub(sec, 'Its pen', 'subDmgPen');
  addPenSelect(sec, 'Damage pen', 'dmgPen');
  addSlider(sec, 'Broken pieces in that pen (%)', 'dmgRed', 0, 100, 1);

  sec = addSection(root, 'Pixels and strokes');
  addSlider(sec, 'Pixel (mm)', 'px', 0.15, 5, 0.01,
    'Best just under the nib: 0.31 for a 0.35 mm pen. Then one pass inks a pixel. A wider one takes several passes side by side and looks coarser.');
  addSelect(sec, 'Plotted as', 'drawAs', DRAW_AS, resync,
    '<b>fewest strokes</b> — pixels that touch are passed in one go; the others are here to compare.');
  addCheckbox(sec, 'Corner to corner too', 'diagonal', resync);
  addSlider(sec, 'Smallest mark (pixels)', 'grain', 1, 24, 1,
    'A smaller one is swept up to the ink next to it: the same tone in fewer strokes. 1 — every dot stays where it is.');
  addCheckbox(sec, 'Stairs drawn as slants', 'slants', resync);
  addSlider(sec, 'Passes apart (% of the nib)', 'fillPct', 40, 250, 1, 'Over 100 black is ruled with a hair of paper between passes, for less ink.');
  addSlider(sec, 'Longest stroke (m)', 'trainMax', 0.1, 50, 0.1,
    'A rapidograph kept down on black too long fades; a lift lets it breathe. 50 — no end.');
  addCheckbox(sec, 'Wide black in a wide pen', 'bulk', resync);
  addPenSelect(sec, 'Wide pen', 'bulkPen', 'It rules what it fits into; the ball\'s pen does the rest.');

  sec = addSection(root, 'Zoom');
  addSlider(sec, 'Zoom (%)', 'zoom', MIN_VIEW, 2000, 1,
    'The whole drawing enlarged, but not the pixel nor the pen. <b>ctrl</b>+wheel zooms about the cursor, <b>ctrl</b>+drag moves it.');
  addSlider(sec, 'Moved across (mm)', 'moveX', -2000, 2000, 0.5);
  addSlider(sec, 'Moved down (mm)', 'moveY', -2000, 2000, 0.5);
  createButton('The whole drawing').parent(sec).mousePressed(resetZoom);

  sec = addSection(root, 'Pens');
  addNote(sec, 'Six pens of the drawer — black and red, at the nibs there are. Changing the kind sets its colour and a ' +
    'usual width.');
  addPenSelect(sec, 'Border', 'borderPen');
  addCheckbox(sec, 'Preview inks through one another', 'inkMix', () => { drawPreview(); syncUrl(); });
  for (let i = 0; i < SLOTS; i++) addPenSlot(sec, i);

  sec = addSection(root, 'Paper');
  addSelect(sec, 'Size', 'paper', PAPERS, () => { syncVisibility(); resizeForPaper(); });
  addSelect(sec, 'Orientation', 'orientation', ['portrait', 'landscape'], resizeForPaper);
  addSizeFields(sec);
  addSlider(sec, 'Margin (mm)', 'margin', 0, 150, 0.5, 'The picture is the sheet less the margin.');
  addSelect(sec, 'Picture cut to', 'frame', FRAMES, resync, 'Balls past it are cut.');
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
  addSlider(sec, 'Wet round a line (× its width)', 'wetZone', 1, 4, 0.1,
    'The paper beside a fresh line is damp too, and a rapidograph run along it clogs.', reorder);
  addCheckbox(sec, 'Follow the sliders live', 'liveUpdate', () => syncUrl());
  addCheckbox(sec, 'Show the margin, the balls and the cut guides', 'showGuides', () => { drawOverlay(); syncUrl(); });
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
  const s = settings, N = NOTES;
  if (!shapes && !strokes) {
    statsDiv.html('<div class="warn">There is nothing to draw: the margin or the shade leaves no ink.</div>');
    refreshPenList();
    return;
  }
  if (!plan || !shapes) {
    statsDiv.html(`<div class="warn">${groupNum(strokes)} strokes — past the ` +
      `${groupNum(MAX_STROKES)} limit, so nothing was ordered or drawn. Larger pixels, or larger marks.</div>`);
    refreshPenList();
    return;
  }
  const time = (downs, ink, travel) => downs * PEN_CYCLE_S + ink / DRAW_SPEED + travel / TRAVEL_SPEED;
  let html =
    `<div class="big"><b>${groupNum(strokes)}</b> strokes, ` +
    `<b>${(plan.ink / 1000).toFixed(1)}</b> m of line</div>` +
    `<div>The pen goes down <b>${groupNum(plan.downs)}</b> times, ` +
    `${(plan.travel / 1000).toFixed(1)} m in the air</div>` +
    `<div>Roughly <b>${formatDuration(time(plan.downs, plan.ink, plan.travel))}</b> to plot · ${lastMs.toFixed(0)} ms to build</div>` +
    `<div><b>${groupNum(N.pixels)}</b> pixels of ink, <b>${(N.pixels / Math.max(1, plan.downs)).toFixed(1)}</b> to a stroke — ` +
    `dot by dot they would take ${formatDuration(time(N.pixels, 0, N.pixels * N.px * 1.3))}</div>`;
  if (wetOn()) {
    html += plan.wet === undefined
      ? (wetJob ? '<div>The order that keeps off wet ink is being worked out…</div>' : '')
      : `<div>Drawn in <b>${plan.coats}</b> ${plan.coats === 1 ? 'coat' : 'coats'}, ` +
        (plan.wet ? `<b>${groupNum(plan.wet)}</b> strokes over ink under ${s.dryTime} s old` +
          ' — there was nothing dry left to draw</div>' : 'never over wet ink</div>');
  }
  if (s.cropMarks && perLayer && perLayer[L_GUIDES].strokes) {
    html += `<div>${perLayer[L_GUIDES].strokes} cut guide dots round the ${s.cropMarkAt}, in the first pen</div>`;
  }
  if (N.px > s.px + 1e-6) html += `<div class="warn">The sheet is too large for this pixel; it is ${N.px.toFixed(2)} mm.</div>`;
  if (N.huge) html += '<div class="warn">The pixel is too large for so fine a pen on this sheet, so some ink was left out. A wider pen or a smaller sheet.</div>';
  const w = penW(penIdx(s.ballPen));
  if (N.px < w * 0.75) html += `<div class="warn">A pixel of ${N.px.toFixed(2)} mm is much finer than the ${w} mm pen: small gaps will close up.</div>`;
  if (s.fillPct > 100) html += '<div class="warn">Passes further apart than the nib: black shows hairs of paper.</div>';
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
  return `dithered orbs — table=${s.cols}x${s.rows} pattern=${s.deal === 'shuffled' ? 'shuffled' : `${s.pattern} (${s.deal})`} shade=${s.shade} ` +
    `damage=${s.dmg}% ${s.dmgTable}, ${s.dmgBall} pixel=${s.px}mm drawn as ${s.drawAs} ` +
    `${s.cropMarks ? `cutguides=${s.cropMarkAt}<=${s.cropMarkGap}mm ` : ''}seed=${s.seed} pens=[${pens.join('; ')}] strokes=${strokes}`;
}

function fileStem() {
  const s = settings;
  const paper = s.paper === 'custom' ? `${s.customW}x${s.customH}mm` : `${s.paper}-${s.orientation}`;
  return `dithered orbs ${s.cols}x${s.rows} ${s.deal === 'shuffled' ? 'shuffled' : s.pattern} seed${s.seed} ${paper}`;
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
// Noise

function noise2(x, y, salt) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return mix(mix(hash01(xi, yi, salt), hash01(xi + 1, yi, salt), u),
             mix(hash01(xi, yi + 1, salt), hash01(xi + 1, yi + 1, salt), u), v);
}

// Two octaves, spread out to fill 0…1.
function lumps(x, y, salt) {
  const n = (noise2(x, y, salt) * 2 + noise2(x * 2.1 + 7, y * 2.1 + 3, salt + 1)) / 3;
  return clamp((n - 0.5) * 1.7 + 0.5, 0, 1);
}

// A blue-noise mask by void and cluster (Ulichney): BN × BN places ranked so that the first
// n of them, for any n, are spread as evenly as they can be. A tone cut against it puts down
// dots that never touch while there is room, so no dot is spent on ink already there.
const BN = 64;
let BLUE = null;

function makeBlue() {
  const N = BN * BN, sig = 1.5, rnd = mulberry32(20261227);
  const G = new Float32Array(N);
  for (let y = 0; y < BN; y++) for (let x = 0; x < BN; x++) {
    const dx = Math.min(x, BN - x), dy = Math.min(y, BN - y);
    G[y * BN + x] = Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig));
  }
  const E = new Float32Array(N), on = new Uint8Array(N), rank = new Int32Array(N);
  const put = (p, sign) => {
    on[p] = sign > 0 ? 1 : 0;
    const px = p % BN, py = (p / BN) | 0;
    for (let y = 0, i = 0; y < BN; y++) {
      const row = ((y - py + BN) % BN) * BN;
      for (let x = 0; x < BN; x++, i++) E[i] += sign * G[row + ((x - px + BN) % BN)];
    }
  };
  const tightest = () => { let b = -1, v = -Infinity; for (let i = 0; i < N; i++) if (on[i] && E[i] > v) { v = E[i]; b = i; } return b; };
  const emptiest = () => { let b = -1, v = Infinity; for (let i = 0; i < N; i++) if (!on[i] && E[i] < v) { v = E[i]; b = i; } return b; };
  const n0 = Math.floor(N / 10);
  for (let c = 0; c < n0;) { const p = Math.floor(rnd() * N); if (!on[p]) { put(p, 1); c++; } }
  for (let t = 0; t < 4 * N; t++) {
    const a = tightest(); put(a, -1);
    const b = emptiest(); put(b, 1);
    if (a === b) break;
  }
  const on0 = on.slice(), E0 = E.slice();
  for (let r = n0 - 1; r >= 0; r--) { const p = tightest(); put(p, -1); rank[p] = r; }
  on.set(on0); E.set(E0);
  for (let r = n0; r < N; r++) { const p = emptiest(); put(p, 1); rank[p] = r; }
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) out[i] = (rank[i] + 0.5) / N;
  return out;
}

function blueAt(i, j) { return BLUE[(j & (BN - 1)) * BN + (i & (BN - 1))]; }

////////////////////////////////////////////////////////////////////////////////////////
// The patterns
//
// Each gives a number for a place of the ball: where the number is smallest the ink comes
// first. (u, v) is the place in units of the pattern's size, turned and wrapped; C has the
// place in pixels (i, j), from the middle in radii (X, Y, r) and a salt for the ball (n).
// How the numbers are spread is nobody's business here: they are ranked over the ball
// afterwards, so any pattern gives exactly the tone asked for. `tone` bends the shade first;
// `field` makes the numbers for a whole ball at once, `whole` its bitmap.

const near = t => Math.abs(t - Math.round(t));            // to the nearest whole number, 0…0.5
const S3 = Math.sqrt(3);

const PATTERNS = {
  'stipple': { th: (u, v, C) => blueAt(C.i, C.j) },
  'bands': {
    th: (u, v, C) => blueAt(C.i, C.j),
    tone: (T, u, v, C) => T + (hash01(Math.floor(v / 1.6 + 0.25 * near(v * 0.31)), C.n, 5) - 0.5) * 1.7 * C.w,
  },
  'thatch': {
    th: (u, v, C) => blueAt(C.i, C.j) * 0.75 + 0.25 * lumps(u * 1.3, v * 1.3, C.n),
    tone: (T, u, v, C) => {
      const a = (u * 0.62 + v) / 2.4, b = (u * 0.62 - v) / 2.4;
      return T + ((near(a) < 0.16 ? -0.55 : 0.2) + (near(b) < 0.1 ? -0.4 : 0.1)) * C.w;
    },
  },
  'fingerprints': {
    th: (u, v, C) => {
      const a = Math.floor(noise2(u * 0.28, v * 0.28, C.n) * 9) * 0.7;
      return near((u * Math.cos(a) + v * Math.sin(a)) * 1.5) + 0.22 * blueAt(C.i, C.j);
    },
  },
  'mesh': { th: (u, v, C) => Math.min(near((u * 0.55 + v) / 1.7), near((u * 0.55 - v) / 1.7)) + 0.3 * blueAt(C.i, C.j) },
  'grid': { th: (u, v) => Math.min(near(u), near(v)) },
  'halftone': { th: (u, v) => -Math.cos(2 * Math.PI * u) - Math.cos(2 * Math.PI * v) },
  'lines': { th: (u, v, C) => near(u * 0.5 + v * 0.95) + 0.1 * blueAt(C.i, C.j) },
  'worms': { field: wormField },
  'scales': {
    th: (u, v) => {
      // rows of discs, each over the row above it; the ink starts at a scale's edge
      for (let k = 2; k >= 0; k--) {
        const row = Math.floor(v * 2) + k, cx = (row & 1) * 0.5, d = Math.hypot(u - cx - Math.round(u - cx), v - row / 2);
        if (d <= 0.56 && v * 2 <= row + 1e-9) return 0.56 - d;
      }
      const row = Math.floor(v * 2), cx = (row & 1) * 0.5;
      return Math.abs(0.56 - Math.hypot(u - cx - Math.round(u - cx), v - row / 2));
    },
  },
  'maze': {
    th: (u, v, C) => {
      const a = u - Math.floor(u), b = v - Math.floor(v);
      return hash01(Math.floor(u), Math.floor(v), C.n) < 0.5 ? Math.abs(a - b) : Math.abs(a + b - 1);
    },
  },
  'sunflower': {
    th: (u, v, C) => {
      const R = C.r * C.S / 0.56, n0 = Math.round(R * R), th = Math.atan2(C.Y, C.X), GA = 2.399963229728653;
      const x = R * Math.cos(th), y = R * Math.sin(th);
      let best = 9;
      for (const o of [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89]) for (const sg of [1, -1]) {
        const n = n0 + sg * o;
        if (n < 0) continue;
        const q = Math.sqrt(n), dx = x - q * Math.cos(n * GA), dy = y - q * Math.sin(n * GA), d = dx * dx + dy * dy;
        if (d < best) best = d;
      }
      return best;
    },
  },
  'camouflage': {
    th: (u, v, C) => 0.5 * hash01(Math.floor(u * 2.5), Math.floor(v * 2.5), C.n) + 0.3 * hash01(Math.floor(u * 1.25), Math.floor(v * 1.25), C.n + 1) +
      0.2 * hash01(Math.floor(u * 0.625), Math.floor(v * 0.625), C.n + 2),
  },
  'circuit': {
    th: (u, v, C) => {
      // tiles with a wire across, down, or both, and pads where wires end
      const i = Math.floor(u), j = Math.floor(v), a = u - i - 0.5, b = v - j - 0.5, h = hash01(i, j, C.n);
      const pad = Math.abs(Math.hypot(a, b) - 0.27);
      if (h < 0.2) return Math.min(pad, a > 0.27 ? Math.abs(b) : 9);
      if (h < 0.4) return Math.min(pad, a < -0.27 ? Math.abs(b) : 9);
      if (h < 0.65) return Math.abs(b);
      if (h < 0.85) return Math.abs(a);
      return h < 0.93 ? Math.abs(Math.hypot(a - 0.5, b - 0.5) - 0.5) : Math.abs(Math.hypot(a + 0.5, b + 0.5) - 0.5);
    },
  },
  'truchet': {
    th: (u, v, C) => {
      const i = Math.floor(u), j = Math.floor(v), b = v - j;
      let a = u - i;
      if (hash01(i, j, C.n) < 0.5) a = 1 - a;
      return Math.min(Math.abs(Math.hypot(a, b) - 0.5), Math.abs(Math.hypot(a - 1, b - 1) - 0.5));
    },
  },
  'basket': {
    th: (u, v) => {
      const i = Math.floor(u / 1.5), j = Math.floor(v / 1.5);
      return (i + j) & 1 ? near(u * 2) + 0.12 * near(v / 1.5) : near(v * 2) + 0.12 * near(u / 1.5);
    },
  },
  'bricks': {
    th: (u, v) => { const j = Math.floor(v * 1.4); return Math.min(near(v * 1.4) / 1.4, near(u / 1.6 + (j & 1) * 0.5) * 1.6); },
  },
  'honeycomb': {
    th: (u, v) => {
      const f = (cx, cy) => { const x = Math.abs(u - cx), y = Math.abs(v - cy); return Math.max(x, x / 2 + y * S3 / 2); };
      const a = f(Math.round(u), Math.round(v / S3) * S3);
      const b = f(Math.floor(u) + 0.5, (Math.floor(v / S3) + 0.5) * S3);
      return 0.5 - Math.min(a, b);
    },
  },
  'triangles': { th: (u, v) => Math.min(near(v), near(v / 2 + u * S3 / 2), near(v / 2 - u * S3 / 2)) },
  'plusses': {
    th: (u, v) => {
      const j = Math.round(v * 1.2), a = Math.abs(u - (j & 1) * 0.5 - Math.round(u - (j & 1) * 0.5)), b = Math.abs(v - j / 1.2);
      return Math.min(Math.max(a * 3.2, b), Math.max(a, b * 3.2));
    },
  },
  'zigzag': { th: (u, v) => near(v + near(u * 0.7) * 1.4) },
  'waves': { th: (u, v, C) => near(v + 0.35 * Math.sin(u * 1.9 + 1.4 * Math.sin(v * 0.35 + C.n))) },
  'ripples': { th: (u, v, C) => near(Math.hypot(C.X + 0.3, C.Y + 0.42) * C.S) },
  'spiral': { th: (u, v, C) => near(C.r * C.S - Math.atan2(C.Y, C.X) / (2 * Math.PI)) },
  'moire': {
    th: (u, v, C) => Math.min(near(Math.hypot(C.X + 0.24, C.Y) * C.S * 0.8), near(Math.hypot(C.X - 0.24, C.Y) * C.S * 0.8)),
  },
  'crosshatch': {
    th: (u, v) => Math.min(near(u * 0.7 + v * 0.7), 0.15 + near(u * 0.7 - v * 0.7), 0.3 + near(v), 0.42 + near(u)),
  },
  'morse': {
    th: (u, v, C) => {
      const j = Math.floor(v * 1.6), w = u * 0.8 + hash01(j, 1, C.n) * 50, i = Math.floor(w);
      return near(v * 1.6 - 0.5) * 0.9 + 0.75 * hash01(i, j, C.n);
    },
  },
  'checkers': { th: (u, v, C) => ((Math.floor(u) + Math.floor(v)) & 1) * 0.5 + 0.55 * blueAt(C.i, C.j) },
  'barcode': { th: (u, v, C) => hash01(Math.floor(u * 3.2), 0, C.n) + 0.05 * blueAt(C.i, C.j) },
  'bayer': {
    th: (u, v, C) => {
      let t = 0;
      for (let b = 0; b < 3; b++) { const x = (C.i >> b) & 1, y = (C.j >> b) & 1; t = t * 4 + ((x ^ y) * 2 + y); }
      return t;
    },
  },
  'floyd': { whole: (K, T) => diffuse(K, T, false) },
  'atkinson': { whole: (K, T) => diffuse(K, T, true) },
};
const PATTERN_NAMES = Object.keys(PATTERNS);

// Error diffusion, every other row backwards. Atkinson's passes on only six eighths of the
// error, so the lightest tones get no dots at all and the darkest close up.
function diffuse(K, T, atkinson) {
  const { w, h } = K, B = new Uint8Array(w * h), E = new Float32Array((w + 4) * 3);
  const row = (j, x) => (j % 3) * (w + 4) + x + 2;
  for (let j = 0; j < h; j++) {
    const back = j & 1, d = back ? -1 : 1;
    for (let t = 0; t < w; t++) {
      const x = back ? w - 1 - t : t, p = j * w + x, want = T[p];
      if (want < 0) { E[row(j, x)] = 0; continue; }
      const v = want + E[row(j, x)] + (hash01(x, j, 77) - 0.5) * 0.12, on = v > 0.5 && want > 0.01 ? 1 : 0;
      B[p] = on;
      const e = clamp(want + E[row(j, x)] - on, -1, 1);
      if (atkinson) {
        const q = e / 8;
        E[row(j, x + d)] += q; E[row(j, x + 2 * d)] += q;
        E[row(j + 1, x - d)] += q; E[row(j + 1, x)] += q; E[row(j + 1, x + d)] += q;
        E[row(j + 2, x)] += q;
      } else {
        E[row(j, x + d)] += e * 7 / 16;
        E[row(j + 1, x - d)] += e * 3 / 16; E[row(j + 1, x)] += e * 5 / 16; E[row(j + 1, x + d)] += e / 16;
      }
    }
    E.fill(0, (j % 3) * (w + 4), (j % 3 + 1) * (w + 4));
  }
  return B;
}

// A blur by running sums, twice each way.
function blur(A, w, h, r) {
  const n = 2 * r + 1;
  let S = A;
  for (let pass = 0; pass < 2; pass++) {
    const M = new Float32Array(w * h), O = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      let a = 0;
      const o = y * w;
      for (let x = -r; x <= r; x++) a += S[o + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) { M[o + x] = a / n; a += S[o + Math.min(w - 1, x + r + 1)] - S[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let y = -r; y <= r; y++) a += M[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) { O[y * w + x] = a / n; a += M[Math.min(h - 1, y + r + 1) * w + x] - M[Math.max(0, y - r) * w + x]; }
    }
    S = O;
  }
  return S;
}

// Noise that wants ink close by and none a little further off settles into a labyrinth of even
// lines: long strokes, so the cheapest grey there is. What is ranked is how far a place is
// into a line, so the lines swell with the tone and join up last.
function wormField(K, coarse) {
  const { w, h, C } = K, r1 = Math.max(1, Math.round(C.cellPx * 0.09)), r2 = Math.max(r1 + 1, Math.round(C.cellPx * 0.24));
  let F = new Float32Array(w * h);
  for (let p = 0, j = 0; j < h; j++) for (let i = 0; i < w; i++, p++) F[p] = hash01(i + K.oi, j + K.oj, C.n) - 0.5;
  for (let t = 0; t < (coarse ? 4 : 10); t++) {
    const a = blur(F, w, h, r1), b = blur(F, w, h, r2);
    let sum = 0;
    for (let p = 0; p < F.length; p++) { a[p] -= b[p]; sum += Math.abs(a[p]); }
    const g = F.length / Math.max(1e-9, sum);
    for (let p = 0; p < F.length; p++) F[p] = clamp(a[p] * g, -1.5, 1.5);
  }
  const O = blur(F, w, h, 1);
  for (let p = 0; p < O.length; p++) O[p] = -O[p];
  return O;
}

////////////////////////////////////////////////////////////////////////////////////////
// The balls

let VIEW = { s: 1, cx: 0, cy: 0, dx: 0, dy: 0 };
let BALLS = [];              // { cx, cy, R, col, row, i, pat, dmg, … } on the sheet
let GRID = null;             // the sheet as pixels: { W, H, px, x0, y0, G }

function viewTo(x, y) { return [VIEW.cx + (x - VIEW.cx) * VIEW.s + VIEW.dx, VIEW.cy + (y - VIEW.cy) * VIEW.s + VIEW.dy]; }

function picksParsed() {
  const out = {};
  for (const part of String(settings.picks || '').split(',')) {
    const m = /^\s*(\d+)\s*:\s*([a-z]+)\s*$/.exec(part);
    if (m && PATTERNS[m[2]]) out[Number(m[1]) - 1] = m[2];
  }
  return out;
}

function deck() {
  const list = PATTERN_NAMES.slice(), rnd = rng(3);
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

// How far along the table a ball stands, 0…1, for what grows from ball to ball.
function along(how, c, r, m, n, i) {
  const x = m > 1 ? c / (m - 1) : 0.5, y = n > 1 ? r / (n - 1) : 0.5;
  switch (how) {
    case 'ball by ball': return m * n > 1 ? (r * m + c) / (m * n - 1) : 1;
    case 'left to right': return m > 1 ? x : 1;
    case 'top to bottom': return n > 1 ? y : 1;
    case 'from the middle out': return m * n > 1 ? Math.hypot(x - 0.5, y - 0.5) / Math.hypot(m > 1 ? 0.5 : 0, n > 1 ? 0.5 : 0) : 1;
    case 'by the seed': return hash01(i, 11, 41);
    default: return 1;
  }
}

function layoutBalls() {
  const s = settings, m = Math.max(1, Math.round(s.cols)), n = Math.max(1, Math.round(s.rows));
  const wide = m + (s.stagger && n > 1 ? 0.5 : 0);
  const gx = Math.min(s.gapX, area.w / wide * 0.8), gy = Math.min(s.gapY, area.h / n * 0.8);
  let pw = (area.w + gx) / wide, ph = (area.h + gy) / n;
  const D = Math.min(pw - gx, ph - gy);
  if (!s.spread) { pw = D + gx; ph = D + gy; }
  const W = pw * wide - gx, H = ph * n - gy, list = deck(), picks = picksParsed();
  const first = Math.max(0, PATTERN_NAMES.indexOf(s.pattern));
  const fromFirst = k => PATTERN_NAMES[(first + k) % PATTERN_NAMES.length];
  BALLS = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < m; c++) {
    const i = r * m + c;
    const x = FR.cx - W / 2 + (c + (s.stagger && r & 1 ? 0.5 : 0)) * pw + (pw - gx) / 2, y = FR.cy - H / 2 + r * ph + (ph - gy) / 2;
    const [cx, cy] = viewTo(x, y);
    const pat = picks[i] || (s.deal === 'one' ? s.pattern : s.deal === 'a row each' ? fromFirst(r) : s.deal === 'a column each' ? fromFirst(c)
      : s.deal === 'shuffled' ? list[i % list.length] : fromFirst(i));
    const v = s.varyLight / 100, t = along('ball by ball', c, r, m, n, i);
    BALLS.push({
      cx, cy, i, col: c, row: r, pat: PATTERNS[pat] ? pat : 'stipple',
      // a little less than its place: the middle moves to the nearest pixel
      R: Math.max(0, D / 2 * s.ballSize / 100 * (1 - s.sizeVary / 100 * hash01(i, 1, 21)) * VIEW.s - 0.6 * GRID.px),
      angle: s.lightAngle + s.turn * i + v * 180 * (hash01(i, 2, 22) - 0.5),
      horizon: s.horizon / 100 + s.phase / 100 * (2 * t - 1) + v * 0.9 * (hash01(i, 3, 23) - 0.5),
      dmg: s.dmg / 100 * mix(1, along(s.dmgTable, c, r, m, n, i), s.dmgRise / 100),
      second: hash01(i, 4, 24) < s.secondShare / 100,
    });
  }
}

// How much ink a place of the ball wants, 0…1.
function toneMaker(b) {
  const s = settings, a = rad(b.angle), dx = Math.cos(a), dy = Math.sin(a), soft = Math.max(0.02, s.soft / 100);
  const rimW = Math.max(0.01, s.rimW / 100), rim = s.rim / 100, lo = s.toneMin / 100, hi = Math.max(lo, s.toneMax / 100);
  const el = 0.5, le = Math.cos(el), lz = Math.sin(el);
  return (X, Y, r) => {
    const z = Math.sqrt(Math.max(0, 1 - r * r)), d = X * dx + Y * dy;
    let t;
    switch (s.shade) {
      case 'lit ball': t = 0.5 + ((d * le + z * lz) - 0.35 - b.horizon) / soft; break;
      case 'crescent': t = 0.5 + (Math.hypot(X + dx * 0.45, Y + dy * 0.45) - 0.95 - b.horizon * 0.6) / soft; break;
      case 'hollow': t = 0.5 + (r - 0.6 - b.horizon * 0.5) / soft; break;
      case 'core': t = 0.5 + (0.55 - r - b.horizon * 0.5) / soft; break;
      case 'even': t = 0.5 - b.horizon; break;
      default: t = 0.5 + (d - b.horizon) / soft;
    }
    t = s.shade === 'even' ? clamp(t, 0, 1) : sstep(0, 1, t);
    if (rim > 0) t = 1 - (1 - t) * (1 - rim * sstep(1 - rimW, 1, r) * (0.75 + 0.25 * d));
    if (s.clouds > 0) t += (lumps(X * 2.6 + 9, Y * 2.6 + 4, b.i * 7 + 300) - 0.5) * s.clouds / 50 * Math.min(1, 4 * t * (1 - t) + 0.05);
    t = clamp(t, 0, 1);
    if (s.inkSide === 'the shadow') t = 1 - t;
    return mix(lo, hi, t);
  };
}

// The bitmap of one ball, whole, then what the damage makes of it, put on the sheet.
function drawBall(b, coarse) {
  const s = settings, { W, H, px, x0, y0, G } = GRID, n = b.R / px;
  if (n < 2) return;
  const gx = Math.round((b.cx - x0) / px - 0.5), gy = Math.round((b.cy - y0) / px - 0.5);
  b.gx = gx; b.gy = gy; b.px0 = x0 + (gx + 0.5) * px; b.py0 = y0 + (gy + 0.5) * px;
  const pad = b.dmg > 0 ? Math.ceil(n * (0.1 + (s.spill ? s.tearMax / 100 : 0))) : 0, e = Math.ceil(n) + pad;
  const i0 = Math.max(-e, -gx), i1 = Math.min(e, W - 1 - gx), j0 = Math.max(-e, -gy), j1 = Math.min(e, H - 1 - gy);
  const w = i1 - i0 + 1, h = j1 - j0 + 1;
  if (w < 1 || h < 1) return;

  const P = PATTERNS[b.pat], tone = toneMaker(b), pen = b.second ? penIdx(s.secondPen) : penIdx(s.ballPen);
  const cell = Math.max(2 * px, s.cell * VIEW.s * (1 - s.cellVary / 100 * (hash01(b.i, 5, 25) - 0.3)));
  const ringW = s.outline ? penW(penIdx(s.outlinePen)) : 0, rIn = (b.R - penW(pen) / 2 - ringW * 0.3) / px, rRing = (b.R - ringW / 2) / px;
  const pa = rad(s.patAngle + s.patTurn * b.i), ca = Math.cos(pa), sa = Math.sin(pa), wrap = s.wrap / 100;
  const oi = Math.floor(hash01(b.i, 6, 26) * BN), oj = Math.floor(hash01(b.i, 7, 27) * BN);
  const C = { i: 0, j: 0, X: 0, Y: 0, r: 0, n: b.i * 13 + 100, S: b.R / cell, w: 0, cellPx: cell / px };
  const K = { w, h, oi: oi + i0, oj: oj + j0, C };
  const T = new Float32Array(w * h).fill(-1), V = P.whole ? null : new Float32Array(w * h);
  const F = P.field ? P.field(K, coarse) : null, grit = s.grit / 100, vals = [], every = Math.max(1, Math.floor(w * h / 6000)) | 1;
  for (let p = 0, j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++, p++) {
    const rp = Math.hypot(i, j);
    if (rp > rIn) continue;
    const X = i / n, Y = j / n, r = rp / n;
    const f = wrap > 0 && r > 1e-6 ? mix(1, Math.asin(Math.min(1, r)) / r, wrap) : 1;
    const x = X * f * C.S, y = Y * f * C.S;
    C.i = i + oi; C.j = j + oj; C.X = X * f; C.Y = Y * f; C.r = r * f;
    const u = x * ca + y * sa, v = -x * sa + y * ca;
    let t = tone(X, Y, r);
    if (P.tone) { C.w = Math.min(1, 5 * t * (1 - t)); t = clamp(P.tone(t, u, v, C), 0, 1); }
    T[p] = t;
    if (V) { V[p] = F ? F[p] : P.th(u, v, C); if (p % every === 0) vals.push(V[p]); }
  }
  let B;
  if (P.whole) B = P.whole(K, T);
  else {
    // ranked over the ball: a tone of 30 % is 30 % of the pixels, whatever the pattern
    const Q = Float32Array.from(vals).sort(), nq = Math.max(1, Q.length);
    B = new Uint8Array(w * h);
    for (let p = 0, j = 0; j < h; j++) for (let i = 0; i < w; i++, p++) {
      const t = T[p];
      if (t <= 0.004) continue;
      if (t >= 0.992) { B[p] = 1; continue; }
      let lo = 0, hi = nq;
      while (lo < hi) { const m = (lo + hi) >> 1; if (Q[m] < V[p]) lo = m + 1; else hi = m; }
      let lo2 = lo, hi2 = nq;
      while (lo2 < hi2) { const m = (lo2 + hi2) >> 1; if (Q[m] <= V[p]) lo2 = m + 1; else hi2 = m; }
      // places that rank the same are told apart by the mask
      const blue = blueAt(i + K.oi, j + K.oj), rank = (lo + (lo2 - lo) * blue) / nq;
      if (t > rank + grit * (blue - 0.5) * Math.min(1, 8 * Math.min(t, 1 - t))) B[p] = 1;
    }
  }
  if (s.grain > 1 && !coarse) sweep(B, w, h, Math.round(s.grain));

  const DM = b.dmg > 0 ? damage(b, w, h, i0, j0, n) : null;
  const code = b.second ? 2 : 1, framed = s.frame !== 'rectangle', half = penW(pen) / 2;
  const ringAt = q => { const i = q % w + i0, j = ((q / w) | 0) + j0; return s.outline && Math.abs(Math.hypot(i, j) - rRing) < 0.6; };
  for (let p = 0, j = 0; j < h; j++) for (let i = 0; i < w; i++, p++) {
    let on, c = code;
    if (!DM) on = B[p];
    else {
      const f = DM.flag[p], q = f & 1 ? DM.src[p] : p;
      on = q >= 0 && (B[q] || (f & 1 && ringAt(q))) ? 1 : 0;
      if (f & 8) on = Math.hypot(i + i0, j + j0) <= rIn ? 1 - on : 0;
      if (f & 2) on = 0;
      if (f & 4) on = 1;
      if (on && f & 16) c = 3;
    }
    if (!on) continue;
    const g = (j + j0 + gy) * W + i + i0 + gx;
    if (G[g] || (framed && inFrame(x0 + (i + i0 + gx + 0.5) * px, y0 + (j + j0 + gy + 0.5) * px) < half)) continue;
    G[g] = c;
    NOTES.pixels++;
  }
  if (s.outline) outlineOf(b, DM, w, h, i0, j0, px);
}

// The edge of a ball is a true circle wherever the damage has left it in its place.
function outlineOf(b, DM, w, h, i0, j0, px) {
  const s = settings;
  PEN = penIdx(s.outlinePen); LAY = L_RIM;
  const R = b.R - penW(PEN) / 2, n = Math.max(60, Math.ceil(2 * Math.PI * R / 0.6)), framed = s.frame !== 'rectangle';
  if (R <= 0) return;
  const ok = [], at = k => { const a = 2 * Math.PI * k / n; return [b.px0 + R * Math.cos(a), b.py0 + R * Math.sin(a)]; };
  for (let k = 0; k < n; k++) {
    const [x, y] = at(k);
    let good = !framed || inFrame(x, y) >= penW(PEN) / 2;
    if (DM && good) {
      const i = Math.round((x - b.px0) / px) - i0, j = Math.round((y - b.py0) / px) - j0;
      if (i >= 0 && j >= 0 && i < w && j < h && DM.flag[j * w + i] & 3) good = false;
    }
    ok.push(good);
  }
  const gap = ok.indexOf(false), arc = (a, e) => {
    const xs = [], ys = [];
    for (let k = a; k <= e; k++) { const [x, y] = at(k); xs.push(x); ys.push(y); }
    emit(xs, ys, simplify(xs, ys, xs.length, 0.004));
  };
  if (gap < 0) { arc(0, n / 2 | 0); const m = SINK.ink.length; arc(n / 2 | 0, n); joinLast(m); return; }
  for (let k = 0; k < n;) {
    if (!ok[(gap + k) % n]) { k++; continue; }
    let e = k;
    while (e + 1 < n && ok[(gap + e + 1) % n]) e++;
    if (e > k) arc(gap + k, gap + e);
    k = e + 1;
  }
}

// Two halves of a circle, thinned apart so that both keep their ends, are one stroke.
function joinLast(m) {
  const S2 = SINK, a = m - 1;
  if (S2.ink.length !== m + 1 || a < 0) return;
  const cut = S2.off[m], same = Math.abs(S2.pts[cut * 2 - 2] - S2.pts[cut * 2]) + Math.abs(S2.pts[cut * 2 - 1] - S2.pts[cut * 2 + 1]);
  if (same > 1e-6) return;
  S2.pts.splice(cut * 2, 2);
  S2.off.splice(m, 1);
  S2.off[m] -= 1;
  S2.ink.pop(); S2.lay.pop();
}

////////////////////////////////////////////////////////////////////////////////////////
// Damage
//
// Every place has an amount of damage, 0…1: how far the ball is along the table, times how
// far the place is along the ball. Each kind of damage has a threshold of its own drawn from
// the seed, so as the amount rises more of it breaks, and what is broken stays broken. For
// each pixel: where its ink comes from (src), and flags — 1 moved, 2 lost, 4 dirt, 8 turned
// inside out, 16 in the damage's pen.

function damage(b, w, h, i0, j0, n) {
  const s = settings, rnd = rng(1000 + b.i * 17), N = w * h;
  const src = new Int32Array(N), flag = new Uint8Array(N);
  const a = rad(s.dmgAngle), dx = Math.cos(a), dy = Math.sin(a), g = s.dmgGrad / 100;
  const at = (i, j) => {
    const X = i / n, Y = j / n;
    let t;
    switch (s.dmgBall) {
      case 'toward the edge': t = Math.min(1, Math.hypot(X, Y)); break;
      case 'toward the middle': t = 1 - Math.min(1, Math.hypot(X, Y)); break;
      case 'in lumps': t = lumps(X * 1.7 + 3, Y * 1.7 + 8, b.i * 5 + 500); break;
      default: t = clamp((X * dx + Y * dy + 1) / 2, 0, 1);
    }
    return b.dmg * (1 - g + g * t * t * (3 - 2 * t));
  };
  const red = () => (rnd() < s.dmgRed / 100 ? 16 : 0), U = VIEW.s / GRID.px, inBox = (i, j) => i >= 0 && j >= 0 && i < w && j < h;
  const D = new Float32Array(N);
  for (let p = 0, j = 0; j < h; j++) for (let i = 0; i < w; i++, p++) D[p] = at(i + i0, j + j0);

  // strips torn sideways, or downwards
  const tear = s.tear / 100, far = s.tearMax / 100 * n, down = s.tearWay === 'down';
  if (tear > 0 && far >= 1) {
    const e = Math.ceil(n * 1.2), hMax = Math.max(1, s.tearH * U);
    for (let c = -e; c <= e;) {
      const th = Math.max(1, Math.round(hMax * Math.pow(rnd(), 1.7) * 1.6)), lim = rnd(), k = (rnd() + rnd() - 1) * 1.6, r = red();
      const slow = rnd() < 0.3 ? (rnd() - 0.5) * 1.2 : 0;            // some lean: a slipped scan line
      for (let q = c; q < c + th; q++) {
        const o = q - (down ? i0 : j0);
        if (o < 0 || o >= (down ? w : h)) continue;
        for (let t = 0; t < (down ? h : w); t++) {
          const p = down ? t * w + o : o * w + t, d = D[p];
          if (d * tear <= lim * 0.9) continue;
          const mv = Math.round(clamp(k * far * Math.min(1, 0.35 + d) + slow * (q - c), -far, far));
          if (!mv) continue;
          const f = t - mv;
          src[p] = f < 0 || f >= (down ? h : w) ? -1 : down ? f * w + o : o * w + f;
          flag[p] |= 1 | r;
        }
      }
      c += th;
    }
  }

  // blocks: copied from elsewhere, coarse, stuck, inside out
  const block = (amount, kind) => {
    const tries = Math.round(amount / 100 * 22);
    for (let t = 0; t < tries; t++) {
      const bw = Math.max(2, Math.round(s.blockSize * U * (0.4 + 1.8 * rnd() * rnd()) * (kind === 'stuck' ? 1.8 : 1)));
      const bh = Math.max(2, Math.round(s.blockSize * U * (0.2 + 0.9 * rnd() * rnd())));
      const ci = Math.round((rnd() * 2 - 1) * n), cj = Math.round((rnd() * 2 - 1) * n), lim = rnd(), r = red();
      const mi = Math.round((rnd() - 0.5) * 1.4 * n), mj = Math.round((rnd() - 0.5) * 1.4 * n), m = Math.max(2, Math.round((1.2 + 3 * rnd()) * U));
      if (at(ci, cj) <= lim * 0.95 || Math.hypot(ci, cj) > n * 1.05) continue;
      const a0 = ci - (bw >> 1) - i0, b0 = cj - (bh >> 1) - j0;
      for (let y = Math.max(0, b0); y < Math.min(h, b0 + bh); y++) for (let x = Math.max(0, a0); x < Math.min(w, a0 + bw); x++) {
        const p = y * w + x;
        if (kind === 'invert') { flag[p] ^= 8; flag[p] |= r; continue; }
        const u = kind === 'copy' ? x + mi : kind === 'stuck' ? a0 : a0 + Math.floor((x - a0) / m) * m;
        const v = kind === 'copy' ? y + mj : kind === 'stuck' ? y : b0 + Math.floor((y - b0) / m) * m;
        src[p] = inBox(u, v) ? v * w + u : -1;
        flag[p] = (flag[p] & 8) | 1 | r;
      }
    }
  };
  block(s.blocks, 'copy');
  block(s.mosaic, 'mosaic');
  block(s.stuck, 'stuck');
  block(s.invert, 'invert');

  // flakes come off, and dirt settles in clumps, a little past the edge too
  const fl = s.flakes / 100, dirt = s.dirt / 100, fs = Math.max(1, s.flakeSize * U), sp = Math.max(2, Math.round(1.1 * U));
  if (fl > 0 || dirt > 0) {
    for (let p = 0, j = 0; j < h; j++) for (let i = 0; i < w; i++, p++) {
      const d = D[p];
      if (d < 0.01) continue;
      const x = i + i0, y = j + j0, blue = blueAt(x + 31, y + 17);
      if (fl > 0 && lumps(x / fs, y / fs, b.i * 3 + 700) + 0.12 * (blue - 0.5) < fl * d * 0.85) flag[p] |= 2;
      if (dirt > 0) {
        const r = Math.hypot(x, y) / n;
        if (r > 1 + 0.09 * d) continue;
        const speck = hash01(Math.floor(x / sp), Math.floor(y / sp), b.i + 800);
        if (speck < dirt * d * 0.22 * sstep(0.35, 0.8, lumps(x / fs * 0.7 + 40, y / fs * 0.7, b.i * 3 + 900))) flag[p] = (flag[p] & ~2) | 4 | (hash01(Math.floor(x / sp), Math.floor(y / sp), 801) < s.dmgRed / 100 ? 16 : 0);
      }
    }
  }

  // scratches across it
  const lines = Math.round(s.scratches / 100 * 16);
  for (let t = 0; t < lines; t++) {
    const an = rad(s.scratchAngle) + (rnd() - 0.5) * 0.7, o = (rnd() * 2 - 1) * n, lim = rnd() * 0.8, wd = Math.round((0.5 + 0.7 * rnd()) * U) - 1;
    const ux = Math.cos(an), uy = Math.sin(an), l0 = (rnd() * 2 - 1.4) * n, l1 = l0 + (0.3 + rnd()) * n, bend = (rnd() - 0.5) * 0.3 / n;
    for (let l = l0; l < l1; l += 0.5) {
      const q = o + bend * l * l, x = Math.round(ux * l - uy * q) - i0, y = Math.round(uy * l + ux * q) - j0;
      for (let z = 0; z <= wd; z++) if (inBox(x, y + z) && D[(y + z) * w + x] > lim) flag[(y + z) * w + x] = flag[(y + z) * w + x] & ~4 | 2;
    }
  }
  return { src, flag };
}

////////////////////////////////////////////////////////////////////////////////////////
// Fewest strokes
//
// What costs time is not ink but putting the pen down: 0.3 s a time, as long as 18 mm of
// line. So the bitmap is not plotted as dots. The pixels of ink are places the pen has to
// pass, two of them that touch — by a side or a corner — can be passed without a lift, and
// the question is how few paths go through every place once: a path cover. Downs are places
// less links, so as many links as can be are wanted, at most two to a place and no rings.
//
// The links along the longest runs come first, so black is ruled in long passes and a worm
// is followed along; then the ends are mended. An end next to the middle of a path may take
// it over: the path is cut there, and if the end that makes meets the end of another path
// they join, and a stroke is saved (one step of an augmenting path).

// Marks of less than `least` pixels are swept up: each goes to the nearest ink within reach
// and lies down beside it, on the side it came from. As much ink, fewer strokes.
function sweep(B, w, h, least) {
  const N = w * h, id = new Int32Array(N), list = [], stack = new Int32Array(N);
  let n = 0;
  for (let s0 = 0; s0 < N; s0++) {
    if (!B[s0] || id[s0]) continue;
    n++;
    let sp = 0, at = [];
    stack[sp++] = s0; id[s0] = n;
    let size = 0;
    while (sp) {
      const p = stack[--sp], x = p % w, y = (p / w) | 0;
      if (++size < least) at.push(p);
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const X = x + a, Y = y + b, q = Y * w + X;
        if (X >= 0 && Y >= 0 && X < w && Y < h && B[q] && !id[q]) { id[q] = n; stack[sp++] = q; }
      }
    }
    if (size < least) list.push(at);
  }
  const reach = 7, ring = [];
  for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) if (x || y) ring.push([x, y, x * x + y * y]);
  ring.sort((p, q) => p[2] - q[2]);
  const size = new Int32Array(n + 1);
  for (let p = 0; p < N; p++) if (id[p]) size[id[p]]++;
  list.sort((p, q) => p.length - q.length);
  for (const at of list) {
    const me = id[at[0]];
    if (size[me] >= least) continue;                  // others have joined it since
    for (const p of at) if (id[p] === me) {
      const x = p % w, y = (p / w) | 0;
      let hit = null;
      for (const r of ring) {
        const X = x + r[0], Y = y + r[1];
        if (r[2] > reach * reach) break;
        if (X >= 0 && Y >= 0 && X < w && Y < h && B[Y * w + X] && id[Y * w + X] !== me) { hit = r; break; }
      }
      if (!hit) break;
      const l = Math.max(Math.abs(hit[0]), Math.abs(hit[1]));
      const X = x + hit[0] - Math.round(hit[0] / l), Y = y + hit[1] - Math.round(hit[1] / l), q = Y * w + X, to = id[(y + hit[1]) * w + x + hit[0]];
      if (q !== p && B[q]) continue;
      B[p] = 0; id[p] = 0; size[me]--;
      B[q] = 1; id[q] = to; size[to]++;
    }
  }
}

// M: w × h places, non-zero where the pen has to pass. Returns the paths, each a list of
// places in the order they are passed.
function pathCover(M, w, h, diagonal, mend) {
  const id = new Int32Array(w * h).fill(-1);
  let n = 0;
  for (let p = 0; p < M.length; p++) if (M[p]) id[p] = n++;
  if (!n) return [];
  const cell = new Int32Array(n);
  for (let p = 0; p < M.length; p++) if (id[p] >= 0) cell[id[p]] = p;
  const A = new Int32Array(n).fill(-1), B = new Int32Array(n).fill(-1);      // the links of a place
  const up = new Int32Array(n);
  for (let i = 0; i < n; i++) up[i] = i;
  const find = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  const tie = (u, v) => {
    if (B[u] >= 0 || B[v] >= 0) return;
    const a = find(u), b = find(v);
    if (a === b) return;
    up[a] = b;
    if (A[u] < 0) A[u] = v; else B[u] = v;
    if (A[v] < 0) A[v] = u; else B[v] = u;
  };
  const DX = [1, 0, 1, -1, -1, 0, -1, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1], nd = 8;
  const nb = (i, d) => {
    if (!diagonal && (DX[d] && DY[d])) return -1;
    const p = cell[i], x = p % w + DX[d], y = ((p / w) | 0) + DY[d];
    return x < 0 || y < 0 || x >= w || y >= h ? -1 : id[y * w + x];
  };
  // a place with one way out must take it
  for (let i = 0; i < n; i++) {
    let c = 0, v = -1;
    for (let d = 0; d < nd && c < 2; d++) { const q = nb(i, d); if (q >= 0) { c++; v = q; } }
    if (c === 1) tie(i, v);
  }
  // the runs each place lies in, across and down
  const CAP = 1023, hr = new Uint16Array(n), vr = new Uint16Array(n);
  for (let i = 0; i < n;) {
    let e = i + 1;
    while (e < n && cell[e] === cell[e - 1] + 1 && cell[e] % w) e++;
    for (let k = i; k < e; k++) hr[k] = Math.min(CAP, (e - i) * 1.5);
    i = e;
  }
  for (let i = 0; i < n; i++) {
    const p = cell[i];
    if (p >= w && id[p - w] >= 0) continue;
    let l = 0;
    for (let q = p; q < id.length && id[q] >= 0; q += w) l++;
    for (let q = p, k = 0; k < l; q += w, k++) vr[id[q]] = Math.min(CAP, l);
  }
  const count = new Int32Array(CAP + 2);
  let ne = 0;
  const edges = f => { for (let i = 0; i < n; i++) { if (nb(i, 0) >= 0) f(i, 0, hr[i]); if (nb(i, 1) >= 0) f(i, 1, vr[i]); } };
  edges((i, d, l) => { count[CAP - l + 1]++; ne++; });
  for (let k = 0; k <= CAP; k++) count[k + 1] += count[k];
  const E = new Int32Array(ne);
  edges((i, d, l) => { E[count[CAP - l]++] = i * 2 + d; });
  for (let k = 0; k < ne; k++) { const i = E[k] >> 1; tie(i, nb(i, E[k] & 1)); }
  if (diagonal) for (let i = 0; i < n; i++) { for (const d of [2, 3]) { const v = nb(i, d); if (v >= 0) tie(i, v); } }

  // the paths by number, each place with its position along its path
  const pid = new Int32Array(n).fill(-1), pos = new Int32Array(n), lo = [], hi = [];
  for (let i = 0; i < n; i++) {
    if (pid[i] >= 0 || (A[i] >= 0 && B[i] >= 0)) continue;
    const P = lo.length;
    let prev = -1, u = i, k = 0;
    lo.push(i);
    for (;;) {
      pid[u] = P; pos[u] = k++;
      const nx = A[u] !== prev && A[u] >= 0 ? A[u] : B[u] !== prev && B[u] >= 0 ? B[u] : -1;
      if (nx < 0) break;
      prev = u; u = nx;
    }
    hi.push(u);
  }
  const size = P => pos[hi[P]] - pos[lo[P]] + 1;
  const isEnd = u => B[u] < 0 || A[u] < 0;
  // relabel from e, away from `from`, as path P with positions k, k + s, …
  const walk = (e, from, P, k, s) => {
    let prev = from, u = e;
    for (;;) {
      pid[u] = P; pos[u] = k; k += s;
      const a = A[u], b = B[u], nx = a >= 0 && a !== prev ? a : b >= 0 && b !== prev ? b : -1;
      if (nx < 0) return u;
      prev = u; u = nx;
    }
  };
  const link = (u, v) => {
    if (size(pid[u]) < size(pid[v])) { const t = u; u = v; v = t; }
    const P = pid[u], atHi = u === hi[P], k = atHi ? pos[u] + 1 : pos[u] - 1;
    const e = walk(v, -1, P, k, atHi ? 1 : -1);
    if (atHi) hi[P] = e; else lo[P] = e;
    if (A[u] < 0) A[u] = v; else B[u] = v;
    if (A[v] < 0) A[v] = u; else B[v] = u;
  };
  const cut = (v, b) => {
    const P = pid[v];
    if (pos[v] > pos[b]) { const t = v; v = b; b = t; }                      // v is on the low side
    if (A[v] === b) A[v] = -1; else B[v] = -1;
    if (A[b] === v) A[b] = -1; else B[b] = -1;
    const Q = lo.length;
    if (pos[v] - pos[lo[P]] < pos[hi[P]] - pos[b]) {
      const e = lo[P];
      lo.push(e); hi.push(v); lo[P] = b;
      walk(e, -1, Q, 0, 1);
    } else {
      const e = hi[P];
      lo.push(b); hi.push(e); hi[P] = v;
      walk(b, -1, Q, 0, 1);
    }
  };
  const better = u => {
    for (let d = 0; d < nd; d++) {
      const v = nb(u, d);
      if (v >= 0 && isEnd(v) && pid[v] !== pid[u]) { link(u, v); return true; }
    }
    const alone = A[u] < 0 && B[u] < 0;
    for (let d = 0; d < nd; d++) {
      const v = nb(u, d);
      if (v < 0 || isEnd(v) || A[u] === v || B[u] === v) continue;
      const same = pid[v] === pid[u];
      for (const b of [A[v], B[v]]) {
        if (same && (u === lo[pid[u]] ? pos[b] > pos[v] : pos[b] < pos[v])) continue;
        if (b === u) continue;
        const Q = pid[v], far = same ? (u === lo[Q] ? hi[Q] : lo[Q]) : pos[b] > pos[v] ? hi[Q] : lo[Q];
        for (let f = 0; f < nd; f++) {
          const x = nb(b, f);
          if (x < 0 || x === v || x === far || !isEnd(x) || (x === u && !alone)) continue;
          if (x === b) continue;
          cut(v, b); link(u, v); link(b, x);
          return true;
        }
      }
    }
    return false;
  };
  for (let round = 0; round < (mend ? 8 : 0); round++) {
    let won = 0;
    for (let i = 0; i < n; i++) if (isEnd(i) && better(i)) won++;
    if (!won) break;
  }

  const out = [], seen = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (seen[i] || !isEnd(i)) continue;
    const path = [];
    let prev = -1, u = i;
    while (u >= 0) {
      seen[u] = 1; path.push(cell[u]);
      const a = A[u], b = B[u], nx = a >= 0 && a !== prev ? a : b >= 0 && b !== prev ? b : -1;
      prev = u; u = nx;
    }
    out.push(path);
  }
  return out;
}

// All the pixels of one code, plotted with one pen. A pixel wider than the pen is passed
// several times: the pixels are split into places no further apart than asked.
function inkPixels(code, pen, layer, coarse) {
  const s = settings, { W, H, px, x0, y0, G } = GRID, nib = penW(pen);
  const k = clamp(Math.ceil(px / (nib * s.fillPct / 100) - 1e-6), 1, 12), q = px / k, w = W * k, h = H * k;
  if (w * h > 40e6) { NOTES.huge = true; return; }
  const M = new Uint8Array(w * h);
  let any = 0;
  for (let p = 0, j = 0; j < H; j++) for (let i = 0; i < W; i++, p++) {
    if (G[p] !== code) continue;
    any++;
    for (let b = 0; b < k; b++) M.fill(1, (j * k + b) * w + i * k, (j * k + b) * w + i * k + k);
  }
  if (!any) return;
  if (s.bulk && !coarse && penW(penIdx(s.bulkPen)) > nib * 1.4 && code !== 3) wideBlack(M, w, h, q);
  PEN = pen; LAY = layer;
  const X = p => x0 + (p % w + 0.5) * q, Y = p => y0 + (((p / w) | 0) + 0.5) * q;
  let paths;
  if (s.drawAs === 'rows') {
    paths = [];
    for (let p = 0; p < M.length; p++) {
      if (!M[p]) continue;
      let e = p;
      while ((e + 1) % w && M[e + 1]) e++;
      paths.push(e > p ? [p, e] : [p]);
      p = e;
    }
  } else if (s.drawAs === 'a dot a pixel') {
    paths = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (!M[j * k * w + i * k]) continue;
      const path = [];
      for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) path.push((j * k + b) * w + i * k + (b & 1 ? k - 1 - a : a));
      paths.push(path);
    }
  } else paths = pathCover(M, w, h, s.diagonal, !coarse);
  const most = s.trainMax >= 50 ? Infinity : Math.max(2, Math.floor(s.trainMax * 1000 / q));
  for (const path of paths) {
    for (let a = 0; a < path.length; a += most) {
      const e = Math.min(path.length, a + most);
      if (e - a === 1) { emitDot(X(path[a]), Y(path[a])); continue; }
      const xs = [], ys = [];
      for (let t = a; t < e; t++) { xs.push(X(path[t])); ys.push(Y(path[t])); }
      if (s.slants) slant(xs, ys);
      emit(xs, ys, simplify(xs, ys, xs.length, q * 0.02));
    }
  }
}

// A stair of single steps is drawn as the slant it stands for: every corner that is one of a
// run of left-right-left goes to the middle of its step. The plotter slows at each corner.
function slant(xs, ys) {
  const n = xs.length;
  if (n < 4) return;
  const turn = new Int8Array(n);
  for (let i = 1; i < n - 1; i++) {
    const c = (xs[i] - xs[i - 1]) * (ys[i + 1] - ys[i]) - (ys[i] - ys[i - 1]) * (xs[i + 1] - xs[i]);
    // steps straight across and down only: a saw of slants inks two rows, and must go on doing so
    const straight = k => Math.abs(xs[k + 1] - xs[k]) < 1e-6 || Math.abs(ys[k + 1] - ys[k]) < 1e-6;
    turn[i] = !straight(i - 1) || !straight(i) ? 0 : c > 1e-9 ? 1 : c < -1e-9 ? -1 : 0;
  }
  // only runs of three corners or more: two are the turn of a path that goes to and fro
  // across a ribbon, and halving that would halve the ribbon
  const X = [xs[0]], Y = [ys[0]];
  for (let i = 1; i < n - 1;) {
    let e = i;
    while (turn[i] && e + 1 < n - 1 && turn[e + 1] === -turn[e]) e++;
    if (e - i < 2) { X.push(xs[i]); Y.push(ys[i]); i++; continue; }
    for (let k = i; k < e; k++) { X.push((xs[k] + xs[k + 1]) / 2); Y.push((ys[k] + ys[k + 1]) / 2); }
    i = e + 1;
  }
  X.push(xs[n - 1]); Y.push(ys[n - 1]);
  xs.length = ys.length = X.length;
  for (let i = 0; i < X.length; i++) { xs[i] = X[i]; ys[i] = Y[i]; }
}

// Black wide enough for the wide pen is ruled with it, and taken out of what the fine pen has
// to pass. How far each place is from the nearest paper comes from two sweeps (chamfer 3-4).
function wideBlack(M, w, h, q) {
  const s = settings, pen = penIdx(s.bulkPen), nib = penW(pen), D = new Uint16Array(w * h), FAR = 60000;
  const get = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : D[y * w + x]);
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++)
    D[p] = M[p] ? Math.min(FAR, get(x - 1, y) + 3, get(x, y - 1) + 3, get(x - 1, y - 1) + 4, get(x + 1, y - 1) + 4) : 0;
  for (let y = h - 1, p = w * h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, p--)
    if (M[p]) D[p] = Math.min(D[p], get(x + 1, y) + 3, get(x, y + 1) + 3, get(x + 1, y + 1) + 4, get(x - 1, y + 1) + 4);
  const need = 3 * (nib / 2 / q + 0.5), step = Math.max(1, Math.floor(nib * 0.85 / q)), least = Math.ceil(1.5 * nib / q), reach = nib / 2 / q - 0.35;
  const most = s.trainMax >= 50 ? Infinity : Math.max(20, s.trainMax * 1000), ok = (x, y) => D[y * w + x] >= need;
  let open = [];
  const runs = [], done = c => { PEN = pen; LAY = L_BULK; emit(c.xs, c.ys, c.xs.length); };
  for (let y = step >> 1; y < h; y += step) {
    const still = [];
    for (let x = 0; x < w; x++) {
      if (!ok(x, y)) continue;
      let e = x;
      while (e + 1 < w && ok(e + 1, y)) e++;
      if (e - x >= least) {
        runs.push([x, e, y]);
        const a = GRID.x0 + (x + 0.5) * q, b = GRID.x0 + (e + 0.5) * q, Y = GRID.y0 + (y + 0.5) * q;
        // on from the pass above if its end is close by
        let c = null, d0 = 1.6 * nib;
        for (const o of open) for (const back of [0, 1]) {
          const d = Math.hypot(o.xs[o.xs.length - 1] - (back ? b : a), step * q);
          if (!o.used && d < d0 && o.len < most) { c = o; d0 = d; c.back = back; }
        }
        if (c) { c.used = true; c.xs.push(c.back ? b : a, c.back ? a : b); c.ys.push(Y, Y); c.len += b - a; }
        else c = { xs: [a, b], ys: [Y, Y], len: b - a };
        still.push({ xs: c.xs, ys: c.ys, len: c.len, used: false });
      }
      x = e;
    }
    for (const o of open) if (!o.used) done(o);
    open = still;
  }
  open.forEach(done);
  const R = Math.floor(reach);
  for (const [a, b, y] of runs) for (let d = -R; d <= R; d++) {
    const Y = y + d, half = Math.floor(Math.sqrt(Math.max(0, reach * reach - d * d)));
    if (Y >= 0 && Y < h) M.fill(0, Y * w + Math.max(0, a - half), Y * w + Math.min(w, b + half + 1));
  }
}

////////////////////////////////////////////////////////////////////////////////////////
// Everything, in order

function buildShapes() {
  area = drawArea();
  NOTES = { pixels: 0, spots: 0, balls: 0, px: settings.px, huge: false };
  BALLS = [];
  if (area.w < 2 || area.h < 2) return null;
  const s = settings, coarse = !!drag || busy;
  FR.cx = (area.x0 + area.x1) / 2; FR.cy = (area.y0 + area.y1) / 2;
  FR.hw = area.w / 2; FR.hh = area.h / 2; FR.S = Math.min(FR.hw, FR.hh);
  AREAS = [];
  for (let i = 0; i < SLOTS; i++) AREAS.push(penArea(i));
  SINK = makeSink();
  SEED_MIX = Math.imul((s.seed | 0) + 1, 0x2c1b3c6d);
  VIEW = { s: s.zoom / 100, cx: FR.cx, cy: FR.cy, dx: s.moveX, dy: s.moveY };
  if (!BLUE) BLUE = makeBlue();

  const m = Math.max(penW(penIdx(s.ballPen)), penW(penIdx(s.secondPen)), penW(penIdx(s.dmgPen))) / 2;
  const px = Math.max(s.px, Math.sqrt(area.w * area.h / MAX_PIXELS));
  NOTES.px = px;
  GRID = { px, x0: area.x0 + m, y0: area.y0 + m, W: Math.max(1, Math.floor((area.w - 2 * m) / px)), H: Math.max(1, Math.floor((area.h - 2 * m) / px)) };
  GRID.G = new Uint8Array(GRID.W * GRID.H);
  layoutBalls();
  for (const b of BALLS) drawBall(b, coarse);
  NOTES.balls = BALLS.length;
  inkPixels(1, penIdx(s.ballPen), L_BALL, coarse);
  inkPixels(2, penIdx(s.secondPen), L_BALL, coarse);
  inkPixels(3, penIdx(s.dmgPen), L_DMG, coarse);
  borderLines();
  cropMarkDots();

  const ns0 = SINK.ink.length;
  if (!ns0) return null;
  let out = { pts: Float64Array.from(SINK.pts), off: Int32Array.from(SINK.off), ink: Int32Array.from(SINK.ink), lay: Int32Array.from(SINK.lay) };
  out = dropShort(out);
  if (s.joinStrokes && !coarse && out.ink.length <= MAX_STROKES) out = joinStrokes(out, penW, wetOn());
  const ns = out.ink.length;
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

function dropShort(sh) {
  const min = settings.minPiece, n = sh.ink.length;
  if (!(min > 0)) return sh;
  const keep = [];
  for (let i = 0; i < n; i++) {
    if (sh.lay[i] === L_GUIDES || sh.off[i + 1] - sh.off[i] === 2 && Math.hypot(sh.pts[sh.off[i] * 2 + 2] - sh.pts[sh.off[i] * 2], sh.pts[sh.off[i] * 2 + 3] - sh.pts[sh.off[i] * 2 + 1]) < 1.5 * EPS) { keep.push(i); continue; }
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
  PEN = first === undefined ? penIdx(settings.ballPen) : first; LAY = L_GUIDES;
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
  // it when a place across its own width falls on them: out to the nib's half plus the wet
// zone's half — the zone `V.zone` lines wide, so at 1 two lines may just touch.
  const step = c * 0.9, reachW = (V.zone + 1) / 2 * nib, m = Math.ceil(reachW / Math.min(0.45 * nib, c)), A = [];
  for (let j = -m; j <= m; j++) A.push(reachW * j / m);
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
          for (let a = 0; a < A.length; a++) {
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
                cells: WET_CELLS, coats: WET_COATS, zone: settings.wetZone } };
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

// The margin, the balls and where the cut guides stand. Never plotted.
let OVERLAY = null, TOOLBAR = null, toolSel = null, toolDoes = null;

function makeOverlay() {
  OVERLAY = document.createElement('canvas');
  OVERLAY.className = 'overlay';
  document.getElementById('sheet').appendChild(OVERLAY);
}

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
// While a slider or the mouse is busy the ends of the strokes are not mended.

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
  try { return new Set(JSON.parse(localStorage.getItem('p5js32-folded') || '[]')); }
  catch (e) { return new Set(); }
}

function saveFolded(set) {
  try { localStorage.setItem('p5js32-folded', JSON.stringify([...set])); } catch (e) { /* no storage */ }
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
