////////////////////////////////////////////////////////////////////////////////////////
// Datamosh — a photograph broken the way a video codec breaks, for a black and a red pen
//
// A video keeps a whole picture only now and then. In between it keeps motion: which way each
// block of the picture went. Lose the whole picture and the motion goes on, and pushes the
// wrong pixels. This sketch does the same to a photograph (or to a picture of its own): it
// cuts it into blocks, gives each a motion, and plays it for some frames. Other accidents
// follow: slipped bytes, copied blocks, torn strips, teeth, sorted pixels, coarse pixels.
//
// What is left is a tone for the black pen and a tone for the red one. Patterns cut the tones
// into pixels, and the pixels that touch are passed in one go (see "Fewest strokes").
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
const PICTURES = ['bust', 'eye', 'sun and sea', 'rose', 'mountains', 'test card', 'tunnel', 'checkers', 'bars', 'word'];
const PICTURE_1 = PICTURES.concat('photo');
const PICTURE_2 = ['none'].concat(PICTURES, 'photo 2');
const FITS = ['cover', 'whole'];
const MOTIONS = ['flow', 'drift', 'fall', 'zoom', 'swirl', 'wave', 'apart', 'second picture'];
const WHERES = ['everywhere', 'toward an angle', 'in lumps', 'in bands', 'from the middle out', 'in the shadows', 'in the lights', 'on the edges of things'];
const TEETH = ['comb', 'saw', 'steps'];
const WAYS = ['across', 'down'];
const PIX_HOW = ['even', 'finer where there is detail'];
const REDS = ['none', 'ghost', 'reds of the picture', 'mid-tones', 'second picture'];
const DRAW_AS = ['fewest strokes', 'rows', 'a dot a pixel'];
const BORDERS = ['none', 'line', 'double'];
const FRAMES = ['rectangle', 'rounded', 'disc', 'ellipse', 'hexagon', 'octagon', 'diamond', 'arch'];
const MARK_AT = ['sheet', 'picture'];

// What goes on the sheet.
const LAYERS = [
  { id: 'black', label: 'black' },
  { id: 'red', label: 'red' },
  { id: 'wide', label: 'black in the wide pen' },
  { id: 'border', label: 'border' },
  { id: 'guides', label: 'cut guides' },
];
const L_BLACK = 0, L_RED = 1, L_BULK = 2, L_BORDER = 3, L_GUIDES = 4;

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
const WORK_MM        = 0.62;       // mm — a pixel of the picture while it is being broken
const MAX_PUSHES     = 600;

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
  blackPen: 1,
  redPen: 2,
  bulkPen: 3,
  borderPen: 1,
  inkMix: true,            // the preview shows inks through one another

  seed: 7,

  // the picture
  picture: 'bust',
  picture2: 'none',
  word: 'NO|SIGNAL',
  fit: 'cover',
  zoom: 100,               // % — of the picture, not of the damage
  moveX: 0,                // mm
  moveY: 0,
  tilt: 0,                 // °
  mirror: false,
  negative: false,
  autoLevels: true,        // the darkest place is black and the lightest is paper
  bright: 0,               // %
  contrast: 15,            // %
  detail: 40,              // % — what is finer than detailR is made stronger
  detailR: 5,              // mm
  soften: 0,               // mm
  levels: 0,               // tones left; 0 all of them
  toneMin: 0,              // % ink
  toneMax: 94,

  // where it breaks
  dmg: 100,                // % — all of it together
  where: 'in lumps',
  whereAngle: 0,           // °
  whereGrad: 85,           // % — how much of it comes that way
  whereSize: 90,           // mm — lumps and bands

  // the lost key frame
  mosh: 70,                // % of the blocks that move
  frames: 22,
  motion: 'flow',
  speed: 1.9,              // mm a frame
  moshAngle: 0,            // °
  jitter: 25,              // % — each block a little its own way
  block: 9,                // mm
  split: 35,               // % of the blocks cut in four
  refresh: 1,              // % of the blocks, each frame, that come back whole
  residual: 30,            // % — edges that go on being drawn in their place
  pushes: '',              // by hand: x,y,dx,dy;… in mm from the middle
  brush: 26,               // mm

  // broken data
  slip: 25,                // % — bytes lost: all that follows moves along
  copied: 15,              // %
  stuck: 20,
  inverted: 8,
  mosaic: 0,

  // broken signal
  tear: 25,                // % — strips slipped
  tearMax: 45,             // mm
  tearH: 7,                // mm
  teeth: 0,                // mm — how long the teeth are
  teethKind: 'comb',
  teethH: 1.9,             // mm
  wobble: 0,               // mm
  lost: 0,                 // % of the lines
  lostH: 1.2,              // mm
  signalWay: 'across',

  // sorted pixels
  sort: 25,                // %
  sortWay: 'down',
  sortLo: 6,               // % ink — what is sorted lies between these
  sortHi: 100,
  sortLen: 70,             // mm
  sortGap: 10,             // mm — other tones it goes on through
  sortBack: false,

  // coarse pixels
  pix: 0,                  // %
  pixSize: 12,             // mm
  pixHow: 'finer where there is detail',
  pixMin: 3,               // mm
  pixGap: false,           // paper between them

  // the red
  red: 'ghost',
  redX: 3.5,               // mm
  redY: 0,
  redTear: 40,             // % — the ghost slips by strips too
  redTone: 85,             // %
  dmgRed: 22,              // % of what is broken goes to the red pen

  // the pattern
  pattern: 'worms',
  moshPattern: 'the same', // where the picture has moved
  redPattern: 'the same',
  patMix: 0,               // % of the blocks with a pattern of their own
  cell: 3.6,               // mm
  patAngle: 0,             // °
  carry: true,             // the pattern moves with the blocks
  grit: 0,                 // % — the edges of the pattern dissolved in noise

  // the strokes
  px: 0.31,                // mm — one pixel: just under the nib, so one pass inks it
  drawAs: 'fewest strokes',
  diagonal: true,          // pixels that touch by a corner are passed in one go
  grain: 4,                // pixels — a smaller mark is swept up to the next one
  slants: true,
  fillPct: 90,             // % of the nib from one pass to the next
  bulk: false,             // wide black goes to a wide pen
  trainMax: 2,             // m — the longest stroke without a lift; 50 no end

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
// A scene is the whole picture, but the sheet and the pens stay as they are, and so does a
// photograph and the way it lies.

const WHOLE = { mosh: 0, slip: 0, copied: 0, stuck: 0, inverted: 0, mosaic: 0, tear: 0, sort: 0, pix: 0, teeth: 0, wobble: 0, lost: 0, dmgRed: 0, red: 'none' };
const SCENES = [
  { label: '— select a scene —' },
  { label: 'The key frame is lost', s: {} },
  { label: 'Melted', s: { ...WHOLE, mosh: 100, motion: 'fall', frames: 40, speed: 2.4, jitter: 60, block: 6, where: 'toward an angle', whereAngle: 90, residual: 45, red: 'ghost', redX: 0, redY: 5, dmgRed: 12 } },
  { label: 'Bloom: one motion, played again and again', s: { ...WHOLE, mosh: 100, motion: 'zoom', frames: 34, speed: 2.6, jitter: 10, block: 11, split: 20, where: 'from the middle out', residual: 20, dmgRed: 25 } },
  { label: 'Whirlpool', s: { ...WHOLE, mosh: 100, motion: 'swirl', frames: 36, speed: 2.6, jitter: 8, block: 7, where: 'from the middle out', whereGrad: 70, residual: 15, refresh: 0, red: 'ghost', redX: 4, redY: 2 } },
  { label: 'One film through another', s: { ...WHOLE, picture2: 'eye', mosh: 100, motion: 'second picture', frames: 26, speed: 2.2, refresh: 2.5, residual: 70, block: 8, red: 'second picture', redTone: 45, where: 'in lumps', dmgRed: 0 } },
  { label: 'Sorted pixels, falling', s: { ...WHOLE, sort: 100, sortWay: 'down', sortLo: 4, sortLen: 260, sortGap: 25, where: 'in lumps', whereSize: 70, red: 'ghost', redX: 3, redTear: 0, dmgRed: 0 } },
  { label: 'Sorted pixels, blown sideways', s: { ...WHOLE, sort: 100, sortWay: 'across', sortLo: 3, sortLen: 190, sortGap: 20, where: 'toward an angle', whereAngle: 0, red: 'mid-tones', dmgRed: 0, tear: 20, tearMax: 20 } },
  { label: 'Big pixels, small pixels', s: { ...WHOLE, pix: 100, pixSize: 26, pixMin: 3.2, where: 'everywhere', levels: 7, pattern: 'halftone', cell: 2.4, red: 'ghost', redX: 5, redTear: 0 } },
  { label: 'Censored', s: { ...WHOLE, pix: 100, pixSize: 15, pixHow: 'even', where: 'in bands', whereSize: 80, whereAngle: 90, whereGrad: 100, levels: 6, moshPattern: 'the same', dmgRed: 45 } },
  { label: 'Teeth of a comb', s: { ...WHOLE, teeth: 11, teethH: 2.5, teethKind: 'comb', where: 'in lumps', whereSize: 110, wobble: 14, red: 'ghost', redX: 6, redTear: 0, pattern: 'scanlines', cell: 1.25, grain: 2 } },
  { label: 'Saw-toothed', s: { ...WHOLE, teeth: 26, teethH: 13, teethKind: 'saw', where: 'toward an angle', whereAngle: 90, tear: 15, red: 'ghost', redX: 4, redY: 0 } },
  { label: 'No sync', s: { ...WHOLE, wobble: 32, tear: 60, tearMax: 60, tearH: 12, lost: 14, lostH: 1.6, where: 'in bands', whereAngle: 90, whereSize: 60, pattern: 'scanlines', cell: 1.6, red: 'ghost', redX: 5, grain: 3 } },
  { label: 'Bytes lost in the middle of a file', s: { ...WHOLE, slip: 100, block: 7, where: 'toward an angle', whereAngle: 90, whereGrad: 60, stuck: 40, inverted: 10, dmgRed: 30 } },
  { label: 'A pattern a block', s: { ...WHOLE, mosh: 60, motion: 'drift', moshAngle: 0, frames: 18, block: 14, split: 40, patMix: 100, where: 'everywhere', red: 'none', dmgRed: 25, residual: 10, cell: 3.2 } },
  { label: 'Terminal', s: { ...WHOLE, pattern: 'text', cell: 3.4, grit: 0, mosh: 60, motion: 'drift', frames: 14, block: 10.2, slip: 40, red: 'none', dmgRed: 40, grain: 1, contrast: 30 } },
  { label: 'Two halves', s: { ...WHOLE, mosh: 100, motion: 'apart', moshAngle: 0, frames: 30, speed: 2.2, jitter: 30, block: 5, split: 10, where: 'from the middle out', whereGrad: 40, residual: 0, red: 'ghost', redX: 8 } },
  { label: 'The bars, moshed', s: { ...WHOLE, picture: 'bars', mosh: 100, motion: 'flow', frames: 45, speed: 2.4, block: 8, split: 30, jitter: 10, refresh: 0, where: 'everywhere', whereSize: 140, pattern: 'lines', cell: 2.2, patAngle: 28, dmgRed: 25, residual: 0, autoLevels: false, detail: 0 } },
  { label: 'Checkers in a current', s: { ...WHOLE, picture: 'checkers', mosh: 100, motion: 'wave', frames: 40, speed: 2.2, block: 6, split: 0, jitter: 0, refresh: 0, where: 'everywhere', residual: 0, dmgRed: 18, toneMax: 100, detail: 0 } },
  { label: 'Test card, last seen 1986', s: { picture: 'test card', red: 'reds of the picture', redTone: 100, detail: 0, contrast: 0, dmgRed: 10, pattern: 'scanlines', cell: 1.6, grain: 2 } },
  { label: 'Rose, corrupted', s: { picture: 'rose', red: 'reds of the picture', redTone: 100, motion: 'fall', frames: 30, sort: 50, dmgRed: 0, detail: 20, slip: 0, tear: 15, pattern: 'floyd', grain: 3 } },
  { label: 'The picture, unharmed', s: { ...WHOLE } },
  { label: 'Everything at once', s: { mosh: 80, frames: 26, slip: 35, copied: 40, stuck: 40, inverted: 20, mosaic: 30, tear: 45, teeth: 4, wobble: 6, lost: 5, sort: 45, pix: 25, patMix: 25, dmgRed: 14, where: 'in lumps', whereSize: 130, whereGrad: 70 } },
];

const SCENE_KEEPS = ['paper', 'orientation', 'customUnit', 'customW', 'customH', 'margin', 'paperTone', 'paperColor', 'cropMarks', 'cropMarkAt',
  'cropMarkGap', 'inkMix', 'optimiseOrder', 'joinStrokes', 'wetSafe', 'dryTime', 'wetZone', 'trainMax', 'liveUpdate', 'showGuides', 'pngDpi', 'seed',
  'blackPen', 'redPen', 'bulkPen', 'bulk', 'borderPen', 'border', 'px', 'drawAs', 'fillPct', 'word'];
for (let i = 1; i <= SLOTS; i++) SCENE_KEEPS.push(`pen${i}Kind`, `pen${i}W`, `pen${i}Col`);
// how a photograph was laid and developed by hand is not a scene's to change
const PHOTO_KEEPS = ['picture', 'fit', 'zoom', 'moveX', 'moveY', 'tilt', 'mirror', 'negative', 'autoLevels', 'bright', 'contrast', 'detail', 'detailR', 'soften'];

function keptKeys() {
  const kept = {}, own = settings.picture === 'photo' && PHOTOS[0];
  for (const k of SCENE_KEEPS.concat(own ? PHOTO_KEEPS : [])) kept[k] = settings[k];
  return kept;
}

function applyScene(sc) {
  Object.assign(settings, DEFAULTS, sc.s || {}, keptKeys());
  if (settings.picture2 !== 'none' && PHOTOS[1]) settings.picture2 = 'photo 2';
  lastScene = sc.label;
  refreshControls();
  resizeForPaper();
}

// A sheet rolled at random: one or two accidents that lead, some that follow.
function surprise() {
  const s = settings, R = Math.random, pick = l => l[Math.floor(R() * l.length)], int = (a, b) => Math.round(a + (b - a) * R());
  const was = { picture: s.picture, picture2: s.picture2 };
  Object.assign(s, DEFAULTS, WHOLE, keptKeys());
  s.seed = int(0, 99999);
  if (!PHOTOS[0]) s.picture = pick(PICTURES);
  if (PHOTOS[1] && was.picture2 === 'photo 2') s.picture2 = 'photo 2';
  s.where = pick(WHERES);
  s.whereAngle = pick([0, 90, 180, -90, int(-180, 180)]);
  s.whereGrad = int(40, 100);
  s.whereSize = int(35, 150);
  s.block = int(4, 18);
  const lead = {
    mosh: () => {
      s.mosh = int(60, 100); s.frames = int(12, 45); s.speed = +(1 + 2 * R()).toFixed(1);
      s.motion = pick(MOTIONS.slice(0, s.picture2 === 'none' ? -1 : undefined));
      s.moshAngle = pick([0, 90, int(-180, 180)]); s.jitter = int(0, 60); s.split = int(0, 60); s.refresh = pick([0, 1, 2]); s.residual = int(0, 60);
    },
    slip: () => { s.slip = int(30, 100); },
    blocks: () => { s.copied = int(0, 70); s.stuck = int(0, 70); s.inverted = int(0, 35); },
    tear: () => { s.tear = int(20, 90); s.tearMax = int(10, 80); s.tearH = int(2, 20); },
    teeth: () => { s.teeth = int(3, 25); s.teethKind = pick(TEETH); s.teethH = int(2, 14); s.wobble = R() < 0.5 ? int(4, 30) : 0; },
    sort: () => { s.sort = int(40, 100); s.sortWay = pick(WAYS); s.sortLo = int(10, 45); s.sortLen = int(30, 200); s.sortBack = R() < 0.3; },
    pix: () => { s.pix = int(30, 100); s.pixSize = int(8, 30); s.pixHow = pick(PIX_HOW); if (R() < 0.5) s.levels = int(4, 9); },
  };
  const all = Object.keys(lead).sort(() => R() - 0.5);
  if (R() < 0.6) lead.mosh();
  for (const k of all.slice(0, int(1, 3))) lead[k]();
  s.red = pick(REDS.slice(0, s.picture2 === 'none' ? -1 : undefined));
  s.redX = int(-9, 9); s.redY = R() < 0.4 ? int(-6, 6) : 0;
  s.dmgRed = R() < 0.6 ? int(8, 45) : 0;
  s.pattern = pick(['worms', 'worms', 'scanlines', 'halftone', 'lines', 'floyd', 'fingerprints', 'text', 'honeycomb', 'crosshatch', 'waves']);
  s.moshPattern = R() < 0.3 ? pick(['scanlines', 'grid', 'lines', 'worms', 'halftone']) : 'the same';
  s.patMix = R() < 0.15 ? int(10, 70) : 0;
  s.cell = +(1.8 + 2.4 * R()).toFixed(1);
  s.patAngle = R() < 0.6 ? 0 : int(-90, 90);
  lastScene = '';
  refreshControls();
  update();
}

const setters   = {};
const fieldDivs = {};
let statsDiv, linkDiv, penListDiv, layerButtons = {}, penSelects = [], slotSwatches = [];
const PHOTOS = [null, null]; // { img, name, w, h } — the photographs loaded
const photoNotes = [];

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
  attachPhotoInput();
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
  createDiv('What breaks, where and how. ' +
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
  createSpan('<kbd>ctrl</kbd>+<kbd>V</kbd> or drop a photo · <kbd>drag</kbd> pushes the pixels (<kbd>backspace</kbd> takes a push back) · ' +
    '<kbd>wheel</kbd> frames · <kbd>shift</kbd>+<kbd>wheel</kbd> damage · <kbd>ctrl</kbd>+<kbd>drag</kbd> moves the photo, <kbd>ctrl</kbd>+<kbd>wheel</kbd> zooms it')
    .parent(TOOLBAR).class('does');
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
  // the way each block goes in five frames
  ctx.beginPath();
  for (const [x, y, dx, dy] of ARROWS) {
    const l = Math.hypot(dx, dy);
    if (l < 0.3) continue;
    const ux = dx / l, uy = dy / l, h = Math.min(1.4, l * 0.4);
    ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy);
    ctx.moveTo(x + dx - h * (ux + uy * 0.6), y + dy - h * (uy - ux * 0.6)); ctx.lineTo(x + dx, y + dy);
    ctx.lineTo(x + dx - h * (ux - uy * 0.6), y + dy - h * (uy + ux * 0.6));
  }
  ctx.stroke();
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
// A drag is a motion by hand: every few millimetres of it are a frame in which the blocks
// under the brush go the way of the mouse. The wheel plays more frames or fewer, shift-wheel
// sets the damage; ctrl-drag and ctrl-wheel move and zoom the picture under it.

function pushList() {
  return String(settings.pushes || '').split(';').map(p => p.split(',').map(Number))
    .filter(p => p.length === 4 && p.every(Number.isFinite)).slice(0, MAX_PUSHES);
}

// The pushes of one drag end with an empty one, so that a drag is taken back whole.
function dropPush() {
  const l = String(settings.pushes || '').replace(/;+$/, '').split(';;');
  l.pop();
  settings.pushes = l.length ? l.join(';;') + ';;' : '';
  showKeys(['pushes']);
  update();
}

function attachPointer() {
  const c = canvasEl();
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.button !== 1) return;
    const s = settings, p = paperPoint(e);
    drag = { pan: e.button === 1 || e.ctrlKey || e.metaKey, x: e.clientX, y: e.clientY, p, at: p, moved: false, vx: s.moveX, vy: s.moveY };
    try { c.setPointerCapture(e.pointerId); } catch (err) { /* not a live pointer */ }
    c.classList.add('dragging');
    e.preventDefault();
  });
  c.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
  c.addEventListener('pointermove', e => {
    if (!drag) return;
    const s = settings, p = paperPoint(e);
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
    if (drag.pan) {
      drag.moved = true;
      s.moveX = +clamp(drag.vx + p[0] - drag.p[0], -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
      s.moveY = +clamp(drag.vy + p[1] - drag.p[1], -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
      showKeys(ZOOM_KEYS);
    } else {
      const dx = p[0] - drag.at[0], dy = p[1] - drag.at[1];
      if (Math.hypot(dx, dy) < Math.max(2, s.brush * 0.12)) return;
      drag.moved = true;
      if (pushList().length >= MAX_PUSHES) return;
      s.pushes += [drag.at[0] - FR.cx, drag.at[1] - FR.cy, dx, dy].map(v => +v.toFixed(1)).join(',') + ';';
      drag.at = p;
      showKeys(['pushes']);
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
    if (!d.moved) return;
    if (!d.pan) { settings.pushes += ';'; showKeys(['pushes']); }
    update();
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
      s.frames = clamp(s.frames - Math.sign(delta), 0, 150);
      showKeys(['frames']);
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
        (t.tagName === 'INPUT' && !['checkbox', 'button', 'color', 'range', 'file'].includes(t.type)))) return;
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
      case 'i': case 'I': stepOf('picture', PHOTOS[0] ? PICTURE_1 : PICTURES, dir); break;
      case 'm': case 'M': stepOf('motion', MOTIONS, dir); break;
      case 'w': case 'W': stepOf('where', WHERES, dir); break;
      case 'p': case 'P': stepOf('pattern', PATTERN_NAMES, dir); break;
      case 'c': case 'C': stepOf('red', REDS, dir); break;
      case 'n': case 'N': change('negative', !s.negative); break;
      case 'Backspace': dropPush(); break;
      case '0': change('pushes', ''); break;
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
// Photographs
//
// Loaded from a file, pasted or dropped. A photograph never leaves the browser: it is kept in
// the browser's own database, so that the sheet is still there after a reload, and it is not
// in the link.

function photoStore(mode, fn) {
  try {
    const rq = indexedDB.open('p5js33-photos', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('photos');
    rq.onsuccess = () => {
      const db = rq.result, tx = db.transaction('photos', mode);
      fn(tx.objectStore('photos'));
      tx.oncomplete = () => db.close();
    };
    rq.onerror = e => e.preventDefault();
  } catch (e) { /* no storage */ }
}

// Small enough to work with, by halves so that nothing is skipped, and on white where it is
// see-through.
function shrinkPhoto(img) {
  const most = 1800;
  let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, from = img;
  if (!w || !h) return null;
  for (;;) {
    const k = Math.max(0.5, Math.min(1, most / Math.max(w, h)));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(from, 0, 0, c.width, c.height);
    from = c; w = c.width; h = c.height;
    if (Math.max(w, h) <= most) return c;
  }
}

function loadPhotoFile(file, slot, fresh) {
  if (!file) return;
  const name = file.name && file.name !== 'image.png' ? file.name : 'pasted image', url = URL.createObjectURL(file), img = new Image();
  img.onerror = () => { URL.revokeObjectURL(url); if (photoNotes[slot]) photoNotes[slot].html(`<b>${escapeHtml(name)}</b> could not be read as a picture.`); };
  img.onload = () => {
    const c = shrinkPhoto(img);
    URL.revokeObjectURL(url);
    if (!c) { img.onerror(); return; }
    PHOTOS[slot] = { img: c, name, w: c.width, h: c.height };
    PIC_CACHE.clear();
    if (photoNotes[slot]) photoNotes[slot].html(`<b>${escapeHtml(name)}</b> — kept in this browser, not in the link.`);
    if (fresh) {
      photoStore('readwrite', st => st.put(file, slot));
      settings[slot ? 'picture2' : 'picture'] = slot ? 'photo 2' : 'photo';
      if (!slot) {
        for (const k of ['zoom', 'moveX', 'moveY', 'tilt']) settings[k] = DEFAULTS[k];
        // the sheet turned the way the photograph is, so that as little as possible is cut off
        if (settings.paper !== 'custom') settings.orientation = c.height >= c.width ? 'portrait' : 'landscape';
      }
    }
    // one that was kept but is not on this sheet waits until it is chosen
    if (!fresh && settings[slot ? 'picture2' : 'picture'] !== (slot ? 'photo 2' : 'photo')) return;
    refreshControls();
    resizeForPaper();
  };
  img.src = url;
}

function escapeHtml(t) { return String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]); }

function imagesOf(items) {
  const out = [];
  for (const it of items || []) {
    const f = it.getAsFile ? (it.kind === 'file' ? it.getAsFile() : null) : it;
    if (f && /^image\//.test(f.type)) out.push(f);
  }
  return out;
}

let shiftHeld = false;

function attachPhotoInput() {
  for (const ev of ['keydown', 'keyup']) window.addEventListener(ev, e => { shiftHeld = e.shiftKey; }, true);
  const take = (files, second) => {
    if (files.length > 1) { loadPhotoFile(files[0], 0, true); loadPhotoFile(files[1], 1, true); }
    else loadPhotoFile(files[0], second ? 1 : 0, true);
  };
  window.addEventListener('paste', e => {
    const cd = e.clipboardData, f = cd ? imagesOf(cd.items) : [];
    if (!f.length) return;
    e.preventDefault();
    take(f.slice(0, 1), shiftHeld);
  });
  window.addEventListener('dragover', e => {
    if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault();
  });
  window.addEventListener('drop', e => {
    if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault();
    const f = imagesOf(e.dataTransfer && e.dataTransfer.files);
    if (f.length) take(f, e.shiftKey);
  });
  photoStore('readonly', st => {
    for (const slot of [0, 1]) {
      const rq = st.get(slot);
      rq.onsuccess = () => { if (rq.result && !PHOTOS[slot]) loadPhotoFile(rq.result, slot, false); };
    }
  });
}

function addPhotoField(parent, slot) {
  const field = createDiv('').parent(parent).class('field');
  createSpan(slot ? 'Load the second photo' : 'Load a photo').parent(field).class('label');
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.style.maxWidth = '100%';
  field.elt.appendChild(inp);
  inp.addEventListener('change', () => { loadPhotoFile(inp.files && inp.files[0], slot, true); inp.value = ''; });
  photoNotes[slot] = createDiv(slot ? 'Or drop two photos at once, or hold <b>shift</b> while you paste or drop.'
    : 'Or paste one (<b>ctrl+V</b>), or drop it on the page.').parent(field).class('note');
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
  setVisible('word', s.picture === 'word' || s.picture2 === 'word');
  setVisible('fit', s.picture === 'photo' || s.picture2 === 'photo 2');
  setVisible('detailR', s.detail > 0);
  show(['whereGrad'], s.where !== 'everywhere');
  setVisible('whereAngle', s.where === 'toward an angle' || s.where === 'in bands');
  setVisible('whereSize', s.where === 'in lumps' || s.where === 'in bands');
  show(['frames', 'motion', 'speed', 'jitter', 'split', 'refresh', 'residual'], s.mosh > 0);
  setVisible('moshAngle', s.mosh > 0 && ['drift', 'wave', 'apart'].includes(s.motion));
  show(['tearMax', 'tearH'], s.tear > 0);
  show(['teethKind', 'teethH'], s.teeth > 0);
  setVisible('lostH', s.lost > 0);
  show(['sortWay', 'sortLo', 'sortHi', 'sortLen', 'sortGap', 'sortBack'], s.sort > 0);
  show(['pixSize', 'pixHow', 'pixGap'], s.pix > 0);
  setVisible('pixMin', s.pix > 0 && s.pixHow !== 'even');
  show(['redX', 'redY', 'redTear'], s.red === 'ghost');
  setVisible('redTone', s.red !== 'none');
  setVisible('redPattern', s.red !== 'none');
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

  sec = addSection(root, 'Keys and mouse', true);
  createDiv('').parent(sec).class('note keys').html(
    '<div><kbd>ctrl</kbd>+<kbd>V</kbd> or drop: a photo (with <kbd>shift</kbd> the second one)</div>' +
    '<div><kbd>drag</kbd> pushes the pixels · <kbd>backspace</kbd> takes the last push back · <kbd>0</kbd> all of them</div>' +
    '<div><kbd>wheel</kbd> frames · <kbd>shift</kbd>+<kbd>wheel</kbd> or <kbd>+</kbd><kbd>−</kbd> all the damage</div>' +
    '<div><kbd>I</kbd> the picture · <kbd>M</kbd> the motion · <kbd>W</kbd> where it breaks · <kbd>C</kbd> the red · <kbd>P</kbd> the pattern (with <kbd>shift</kbd> back) · <kbd>N</kbd> negative</div>' +
    '<div><kbd>ctrl</kbd>+<kbd>wheel</kbd> zoom the picture · <kbd>ctrl</kbd>+<kbd>drag</kbd> or the middle button move it · <kbd>Z</kbd> in, <kbd>shift</kbd>+<kbd>Z</kbd> out · <kbd>V</kbd> all of it</div>' +
    '<div><kbd>S</kbd> next scene, <kbd>shift</kbd>+<kbd>S</kbd> back · <kbd>D</kbd> the dice · <kbd>R</kbd> new seed · <kbd>[</kbd> <kbd>]</kbd> step it · <kbd>X</kbd> cut guides · <kbd>G</kbd> guides</div>');

  sec = addSection(root, 'Picture');
  addPhotoField(sec, 0);
  addSelect(sec, 'Picture', 'picture', PICTURE_1, resync, '<b>I</b>.');
  addTextField(sec, 'Word', 'word', 'A bar | starts a new line.');
  addSelect(sec, 'Laid', 'fit', FITS, resync, '<b>cover</b> — fills the frame; <b>whole</b> — nothing is cut off.');
  addSlider(sec, 'Zoom (%)', 'zoom', MIN_VIEW, 1000, 1, '<b>ctrl</b>+wheel zooms about the cursor, <b>ctrl</b>+drag moves the picture.');
  addSlider(sec, 'Moved across (mm)', 'moveX', -1000, 1000, 0.5);
  addSlider(sec, 'Moved down (mm)', 'moveY', -1000, 1000, 0.5);
  addSlider(sec, 'Turned (°)', 'tilt', -180, 180, 1);
  addCheckbox(sec, 'Mirror', 'mirror');
  createButton('Straight and whole').parent(sec).mousePressed(resetZoom);
  addSub(sec, 'Developed');
  addCheckbox(sec, 'Stretch the tones from paper to black', 'autoLevels');
  addCheckbox(sec, 'Negative', 'negative');
  addSlider(sec, 'Lighter (%)', 'bright', -100, 100, 1);
  addSlider(sec, 'Contrast (%)', 'contrast', -100, 100, 1);
  addSlider(sec, 'Detail (%)', 'detail', 0, 200, 1, 'Faces and folds stand out more.');
  addSlider(sec, 'Detail finer than (mm)', 'detailR', 0.6, 40, 0.1);
  addSlider(sec, 'Soften (mm)', 'soften', 0, 15, 0.1);
  addSlider(sec, 'Tones left (0 — all)', 'levels', 0, 16, 1);
  addSlider(sec, 'Lightest (% ink)', 'toneMin', 0, 100, 1);
  addSlider(sec, 'Darkest (% ink)', 'toneMax', 0, 100, 1);
  addSub(sec, 'The second one');
  addSelect(sec, 'Second picture', 'picture2', PICTURE_2, resync,
    'It gives its motion (<b>Motion</b>: second picture), its edges, the blocks that come back whole, or the red.');
  addPhotoField(sec, 1);

  sec = addSection(root, 'Scene');
  const sceneSel = createSelect().parent(createDiv('').parent(sec).class('field'));
  for (const sc of SCENES) sceneSel.option(sc.label);
  sceneSel.changed(() => {
    const sc = SCENES[sceneSel.elt.selectedIndex];
    if (sc && sc.s) applyScene(sc);
    sceneSel.elt.selectedIndex = 0;
    sceneSel.elt.blur();
  });
  addNote(sec, '<b>S</b> steps through them. Your photo, the sheet, the pens and the seed stay as they are.');
  createButton('Roll the dice').parent(sec).mousePressed(surprise);
  addSeedField(sec);

  sec = addSection(root, 'Where it breaks');
  addSlider(sec, 'Damage (%)', 'dmg', 0, 100, 1, 'All of it together. <b>shift</b>+wheel over the sheet.');
  addSelect(sec, 'Where', 'where', WHERES, resync, '<b>W</b>.');
  addSlider(sec, 'Toward (°)', 'whereAngle', -180, 180, 1, '0 — the right; 90 — the bottom.');
  addSlider(sec, 'How much of it comes that way (%)', 'whereGrad', 0, 100, 1, '100 — some places stay whole; 0 — all alike.');
  addSlider(sec, 'Lumps and bands (mm)', 'whereSize', 5, 400, 1);

  sec = addSection(root, 'Datamosh');
  addSlider(sec, 'Blocks that move (%)', 'mosh', 0, 100, 1);
  addSlider(sec, 'Frames', 'frames', 0, 150, 1, 'How long the film goes on without a key frame. The <b>wheel</b> over the sheet.');
  addSelect(sec, 'Motion', 'motion', MOTIONS, resync,
    '<b>second picture</b> — looks for each block of the picture in the second one, as a codec does. <b>M</b>.');
  addSlider(sec, 'Speed (mm a frame)', 'speed', -10, 10, 0.1);
  addSlider(sec, 'Toward (°)', 'moshAngle', -180, 180, 1);
  addSlider(sec, 'Each its own way (%)', 'jitter', 0, 200, 1);
  addSlider(sec, 'Block (mm)', 'block', 1.5, 80, 0.1);
  addSlider(sec, 'Cut in four (%)', 'split', 0, 100, 1);
  addSlider(sec, 'Come back whole (% a frame)', 'refresh', 0, 20, 0.1, 'From the second picture, if there is one.');
  addSlider(sec, 'Edges left in their place (%)', 'residual', 0, 200, 1);
  addSub(sec, 'By hand');
  addSlider(sec, 'Brush (mm)', 'brush', 3, 200, 1, 'A <b>drag</b> over the sheet pushes the blocks under it.');
  addTextField(sec, 'Pushes', 'pushes', 'x, y and how far, in mm from the middle.');
  const pr = createDiv('').parent(sec).class('btn-row');
  createButton('Take one back').parent(pr).mousePressed(dropPush);
  createButton('Clear').parent(pr).mousePressed(() => { settings.pushes = ''; showKeys(['pushes']); update(); });

  sec = addSection(root, 'Broken data');
  addSlider(sec, 'Bytes lost (%)', 'slip', 0, 100, 1, 'All that follows moves along by some blocks, and gets darker or lighter.');
  addSlider(sec, 'Copied from elsewhere (%)', 'copied', 0, 100, 1);
  addSlider(sec, 'Stuck: one column drawn out (%)', 'stuck', 0, 100, 1);
  addSlider(sec, 'Inside out (%)', 'inverted', 0, 100, 1);
  addSlider(sec, 'Coarse (%)', 'mosaic', 0, 100, 1);

  sec = addSection(root, 'Broken signal');
  addSelect(sec, 'Lines run', 'signalWay', WAYS, resync);
  addSlider(sec, 'Strips slipped (%)', 'tear', 0, 100, 1);
  addSlider(sec, 'As far as (mm)', 'tearMax', 1, 300, 1);
  addSlider(sec, 'Strips, high (mm)', 'tearH', 0.6, 80, 0.1);
  addSlider(sec, 'Teeth, long (mm)', 'teeth', 0, 80, 0.5, 'Serrated edges, as in interlaced video.');
  addSelect(sec, 'Teeth', 'teethKind', TEETH, resync);
  addSlider(sec, 'Teeth, high (mm)', 'teethH', 0.6, 60, 0.1);
  addSlider(sec, 'Lines waver (mm)', 'wobble', 0, 100, 0.5);
  addSlider(sec, 'Lines lost (%)', 'lost', 0, 90, 1);
  addSlider(sec, 'Lost, high (mm)', 'lostH', 0.6, 30, 0.1);

  sec = addSection(root, 'Sorted pixels');
  addSlider(sec, 'Sorted (%)', 'sort', 0, 100, 1);
  addSelect(sec, 'Along', 'sortWay', WAYS, resync);
  addSlider(sec, 'From (% ink)', 'sortLo', 0, 100, 1, 'Only tones between these two are sorted.');
  addSlider(sec, 'To (% ink)', 'sortHi', 0, 100, 1);
  addSlider(sec, 'Longest run (mm)', 'sortLen', 2, 500, 1);
  addSlider(sec, 'On through other tones (mm)', 'sortGap', 0, 200, 1, 'More — longer, calmer streaks.');
  addCheckbox(sec, 'Dark first', 'sortBack');

  sec = addSection(root, 'Coarse pixels');
  addSlider(sec, 'Pixelated (%)', 'pix', 0, 100, 1);
  addSelect(sec, 'Pixels', 'pixHow', PIX_HOW, resync);
  addSlider(sec, 'Largest (mm)', 'pixSize', 1.5, 100, 0.5);
  addSlider(sec, 'Smallest (mm)', 'pixMin', 1, 50, 0.1);
  addCheckbox(sec, 'Paper between them', 'pixGap');

  sec = addSection(root, 'Red');
  addSelect(sec, 'The red pen draws', 'red', REDS, resync,
    '<b>ghost</b> — the picture once more, slipped aside; <b>reds of the picture</b> — what is red in it; <b>mid-tones</b> — black keeps the shadows. <b>C</b>.');
  addSlider(sec, 'Ghost across (mm)', 'redX', -60, 60, 0.5);
  addSlider(sec, 'Ghost down (mm)', 'redY', -60, 60, 0.5);
  addSlider(sec, 'Ghost torn (%)', 'redTear', 0, 100, 1);
  addSlider(sec, 'Red, strong (%)', 'redTone', 0, 100, 1);
  addSlider(sec, 'Broken pieces in red (%)', 'dmgRed', 0, 100, 1);
  addPenSelect(sec, 'Black pen', 'blackPen');
  addPenSelect(sec, 'Red pen', 'redPen');

  sec = addSection(root, 'Pattern');
  addSelect(sec, 'Pattern', 'pattern', PATTERN_NAMES, resync,
    '<b>worms</b> and <b>scanlines</b> need the fewest strokes; <b>floyd</b> and <b>stipple</b> show the most detail. <b>P</b>.');
  addSelect(sec, 'Where the picture has moved', 'moshPattern', ['the same'].concat(PATTERN_NAMES), resync);
  addSelect(sec, 'In red', 'redPattern', ['the same'].concat(PATTERN_NAMES), resync);
  addSlider(sec, 'Blocks with one of their own (%)', 'patMix', 0, 100, 1);
  addSlider(sec, 'Size (mm)', 'cell', 0.9, 40, 0.05);
  addSlider(sec, 'Turned (°)', 'patAngle', -180, 180, 1);
  addCheckbox(sec, 'The pattern moves with the blocks', 'carry');
  addSlider(sec, 'Dissolved in noise (%)', 'grit', 0, 150, 1, '0 — clean edges and fewer strokes.');

  sec = addSection(root, 'Pixels and strokes', true);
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
  addPenSelect(sec, 'Wide pen', 'bulkPen', 'It rules what it fits into; the black pen does the rest.');

  sec = addSection(root, 'Pens', true);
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
  addCheckbox(sec, 'Show the margin, the motion and the cut guides', 'showGuides', () => { drawOverlay(); syncUrl(); });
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
  const lack = (s.picture === 'photo' && !PHOTOS[0]) || (s.picture2 === 'photo 2' && !PHOTOS[1])
    ? '<div class="warn">This sheet has a photo that is not in the link. Load it under <b>Picture</b>; until then a bust stands in for it.</div>' : '';
  if (!shapes && !strokes) {
    statsDiv.html(lack + '<div class="warn">There is nothing to draw: the margin or the tones leave no ink.</div>');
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
  let html = lack +
    `<div class="big"><b>${groupNum(strokes)}</b> strokes, ` +
    `<b>${(plan.ink / 1000).toFixed(1)}</b> m of line</div>` +
    `<div>The pen goes down <b>${groupNum(plan.downs)}</b> times, ` +
    `${(plan.travel / 1000).toFixed(1)} m in the air</div>` +
    `<div>Roughly <b>${formatDuration(time(plan.downs, plan.ink, plan.travel))}</b> to plot · ${lastMs.toFixed(0)} ms to build</div>` +
    `<div><b>${groupNum(N.pixels)}</b> pixels of ink, <b>${(N.pixels / Math.max(1, plan.downs)).toFixed(1)}</b> to a stroke, ` +
    `<b>${Math.round(100 * N.reds / Math.max(1, N.pixels))}</b> % of them red</div>`;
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
  if (s.motion === 'second picture' && s.mosh > 0 && s.picture2 === 'none') html += '<div class="warn">There is no second picture to take the motion from; the blocks flow instead.</div>';
  if (s.red === 'second picture' && s.picture2 === 'none') html += '<div class="warn">There is no second picture for the red pen.</div>';
  if (N.px > s.px + 1e-6) html += `<div class="warn">The sheet is too large for this pixel; it is ${N.px.toFixed(2)} mm.</div>`;
  if (N.huge) html += '<div class="warn">The pixel is too large for so fine a pen on this sheet, so some ink was left out. A wider pen or a smaller sheet.</div>';
  const w = penW(penIdx(s.blackPen));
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
  const on = ['mosh', 'slip', 'copied', 'stuck', 'inverted', 'mosaic', 'tear', 'teeth', 'wobble', 'lost', 'sort', 'pix'].filter(k => s[k] > 0).map(k => `${k}=${s[k]}`);
  return `datamosh — picture=${s.picture}${s.picture2 === 'none' ? '' : ` + ${s.picture2}`} damage=${s.dmg}% ${s.where} [${on.join(' ')}] ` +
    `frames=${s.frames} motion=${s.motion} red=${s.red} pattern=${s.pattern} ${s.cell}mm pixel=${s.px}mm drawn as ${s.drawAs} ` +
    `${s.cropMarks ? `cutguides=${s.cropMarkAt}<=${s.cropMarkGap}mm ` : ''}seed=${s.seed} pens=[${pens.join('; ')}] strokes=${strokes}`;
}

function fileStem() {
  const s = settings;
  const paper = s.paper === 'custom' ? `${s.customW}x${s.customH}mm` : `${s.paper}-${s.orientation}`;
  return `datamosh ${s.picture} ${s.pattern} seed${s.seed} ${paper}`;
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
// Each gives a number for a place of the sheet: where the number is smallest the ink comes
// first. (u, v) is the place in units of the pattern's size, turned and wrapped; C has the
// place in pixels (i, j), from the middle in radii (X, Y, r) and a salt (n).
// How the numbers are spread is nobody's business here: they are ranked over the sheet
// afterwards, so any pattern gives exactly the tone asked for. `tone` bends the shade first;
// `field` makes the numbers for a whole sheet at once, `whole` its bitmap.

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
  'scanlines': { th: (u, v) => near(v) },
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
  'text': { letters: true },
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
// The pictures
//
// Each is painted on a canvas in colour, so a picture of the sketch's own and a photograph go
// the same way from there. A painter gets a context with its origin in the middle of the
// frame, `S` half the shorter side of the frame, and `B` how far it has to paint to fill it.

const CLOTH = '#ffffff';
const PAINT = {
  'bust': (ctx, S, B, hw, hh) => {
    const c = bustPicture(), h = Math.min(2.06 * hh, 3.1 * hw), w = h * c.width / c.height;
    ctx.drawImage(c, -w * 0.5, hh - h + 1, w, h);
  },
  'eye': (ctx, S, B) => {
    const sk = ctx.createRadialGradient(0, 0, S * 0.3, 0, 0, S * 1.7);
    sk.addColorStop(0, '#d8d8d8'); sk.addColorStop(1, '#f6f6f6');
    ctx.fillStyle = sk; ctx.fillRect(-B, -B, 2 * B, 2 * B);
    const lid = k => { ctx.beginPath(); ctx.moveTo(-0.95 * S, 0.1 * S); ctx.quadraticCurveTo(-0.1 * S, -0.88 * S * k, 0.95 * S, 0.02 * S); ctx.quadraticCurveTo(0.05 * S, 0.8 * S * k, -0.95 * S, 0.1 * S); };
    ctx.save(); lid(1); ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
    const R = 0.43 * S, ir = ctx.createRadialGradient(0, 0, R * 0.3, 0, 0, R);
    ir.addColorStop(0, '#d9a08f'); ir.addColorStop(0.55, '#c23a2a'); ir.addColorStop(0.9, '#7a1a14'); ir.addColorStop(1, '#200');
    ctx.fillStyle = ir; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(30,0,0,0.55)'; ctx.lineWidth = S * 0.008;
    for (let k = 0; k < 90; k++) {
      const a = k * 0.0698, r0 = R * (0.4 + 0.12 * hash01(k, 1, 3)), r1 = R * (0.7 + 0.25 * hash01(k, 2, 3));
      ctx.beginPath(); ctx.moveTo(r0 * Math.cos(a), r0 * Math.sin(a)); ctx.lineTo(r1 * Math.cos(a + 0.03), r1 * Math.sin(a + 0.03)); ctx.stroke();
    }
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-R * 0.3, -R * 0.35, R * 0.17, 0, 7); ctx.fill();
    const sh = ctx.createLinearGradient(0, -0.5 * S, 0, 0.1 * S);
    sh.addColorStop(0, 'rgba(0,0,0,0.75)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh; ctx.fillRect(-S, -S, 2 * S, 2 * S);
    ctx.restore();
    ctx.strokeStyle = '#111'; ctx.lineWidth = S * 0.035; lid(1); ctx.stroke();
    ctx.lineWidth = S * 0.018; ctx.lineCap = 'round';
    const at = (t, up) => { const a = 1 - t, y = up ? -0.88 : 0.8; return [(up ? -0.95 : 0.95) * a * a * S + 2 * a * t * (up ? -0.1 : 0.05) * S + (up ? 0.95 : -0.95) * t * t * S, (up ? 0.1 : 0.02) * a * a * S + 2 * a * t * y * S + (up ? 0.02 : 0.1) * t * t * S]; };
    for (let k = 0; k <= 26; k++) {
      const t = 0.06 + 0.88 * k / 26, [x, y] = at(t, true), l = S * (0.17 + 0.1 * Math.sin(t * 3.1)), d = (t - 0.5) * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l * d * 0.3, y - l * 0.7, x + l * d, y - l); ctx.stroke();
      if (k % 2) { const [u, v] = at(t, false); ctx.beginPath(); ctx.moveTo(u, v); ctx.lineTo(u + (0.5 - t) * S * 0.14, v + S * 0.09); ctx.stroke(); }
    }
    ctx.lineWidth = S * 0.03; ctx.strokeStyle = '#555';
    ctx.beginPath(); ctx.moveTo(-0.92 * S, -0.18 * S); ctx.quadraticCurveTo(-0.1 * S, -1.02 * S, 0.95 * S, -0.2 * S); ctx.stroke();
    ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.moveTo(-S, -0.62 * S); ctx.quadraticCurveTo(-0.2 * S, -1.28 * S, 1.05 * S, -0.6 * S); ctx.quadraticCurveTo(-0.1 * S, -1.02 * S, -S, -0.62 * S); ctx.fill();
  },
  'sun and sea': (ctx, S, B) => {
    const sky = ctx.createLinearGradient(0, -B, 0, 0.25 * S);
    sky.addColorStop(0, '#4a4a4a'); sky.addColorStop(0.6, '#b9b2ac'); sky.addColorStop(1, '#fff');
    ctx.fillStyle = sky; ctx.fillRect(-B, -B, 2 * B, 2 * B);
    ctx.fillStyle = '#d02a1c'; ctx.beginPath(); ctx.arc(0, -0.2 * S, 0.56 * S, 0, 7); ctx.fill();
    const sea = ctx.createLinearGradient(0, 0.25 * S, 0, B);
    sea.addColorStop(0, '#777'); sea.addColorStop(1, '#0c0c0c');
    ctx.fillStyle = sea; ctx.fillRect(-B, 0.25 * S, 2 * B, B);
    for (let k = 0; k < 240; k++) {
      const t = hash01(k, 1, 9), y = (0.27 + 1.5 * t * t) * S, w = (0.05 + 0.4 * t) * S * hash01(k, 2, 9), sun = hash01(k, 4, 9) < 0.6;
      const x = (hash01(k, 3, 9) - 0.5) * (sun ? 1 : 4) * S;
      ctx.fillStyle = sun ? '#e8543c' : '#e8e8e8'; ctx.fillRect(x - w / 2, y, w, S * (0.006 + 0.022 * t));
    }
    ctx.fillStyle = '#151515';
    ctx.beginPath(); ctx.moveTo(-B, 0.26 * S);
    for (let x = -B; x <= -0.25 * S; x += 0.03 * S) ctx.lineTo(x, (0.25 - 0.42 * noise2(x / S * 3 + 20, 2, 5) * sstep(-0.25 * S, -1.1 * S, x)) * S);
    ctx.lineTo(-0.25 * S, 0.26 * S); ctx.fill();
  },
  'rose': (ctx, S, B) => {
    ctx.fillStyle = '#fff'; ctx.fillRect(-B, -B, 2 * B, 2 * B);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 0.055 * S; ctx.beginPath(); ctx.moveTo(0, 0.2 * S); ctx.bezierCurveTo(0.12 * S, 0.8 * S, -0.1 * S, 1.1 * S, 0.05 * S, B); ctx.stroke();
    for (const [x, y, a, l] of [[0.05, 0.95, -0.5, 0.75], [0.01, 1.1, 3.7, 0.7]]) {
      ctx.save(); ctx.translate(x * S, y * S); ctx.rotate(a);
      const g = ctx.createLinearGradient(0, -0.2 * S, 0, 0.2 * S); g.addColorStop(0, '#777'); g.addColorStop(0.5, '#1c1c1c'); g.addColorStop(1, '#555');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.45 * S, -0.32 * S, l * S, 0); ctx.quadraticCurveTo(l * 0.45 * S, 0.32 * S, 0, 0); ctx.fill();
      ctx.strokeStyle = '#eee'; ctx.lineWidth = 0.012 * S; ctx.beginPath(); ctx.moveTo(0.04 * S, 0); ctx.lineTo(l * 0.92 * S, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.translate(0, -0.2 * S);
    // petals from the outside in, each darker at its foot
    for (let k = 0; k < 34; k++) {
      const t = k / 34, r = 0.62 * S * Math.pow(1 - t, 0.75) + 0.02 * S, a = k * 2.399963 + 0.4, w = r * 0.95 + 0.05 * S;
      ctx.save(); ctx.rotate(a); ctx.translate(r * 0.55, 0);
      const g = ctx.createRadialGradient(-w * 0.5, 0, w * 0.1, 0, 0, w * 1.05);
      g.addColorStop(0, '#3a0503'); g.addColorStop(0.65, t < 0.5 ? '#c62a1c' : '#a81d13'); g.addColorStop(0.97, '#f0907c'); g.addColorStop(1, '#5a0a06');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.82, w, 0, 0, 7); ctx.fill();
      ctx.restore();
    }
  },
  'mountains': (ctx, S, B) => {
    ctx.fillStyle = '#fff'; ctx.fillRect(-B, -B, 2 * B, 2 * B);
    ctx.fillStyle = '#cf3022'; ctx.beginPath(); ctx.arc(0.35 * S, -0.62 * S, 0.24 * S, 0, 7); ctx.fill();
    for (let k = 0; k < 6; k++) {
      const y0 = (-0.45 + 0.34 * k) * S, amp = (0.75 - 0.07 * k) * S, v = 215 - k * 40;
      const ridge = x => { let a = 0, f = 1.1 + k * 0.25, w = 1; for (let o = 0; o < 5; o++) { a += w * (1 - Math.abs(2 * noise2(x / S * f + 13 * k + 50, o * 7 + k, 21) - 1)); f *= 2.05; w *= 0.48; } return y0 - amp * (a / 1.9 - 0.5); };
      const g = ctx.createLinearGradient(0, y0 - amp * 0.5, 0, y0 + 0.5 * S);
      g.addColorStop(0, `rgb(${v * 0.55},${v * 0.55},${v * 0.55})`); g.addColorStop(1, `rgb(${Math.min(255, v + 40)},${Math.min(255, v + 40)},${Math.min(255, v + 40)})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-B, B);
      for (let x = -B; x <= B; x += 0.012 * S) ctx.lineTo(x, ridge(x));
      ctx.lineTo(B, B); ctx.fill();
    }
  },
  'test card': (ctx, S, B) => {
    ctx.fillStyle = '#9a9a9a'; ctx.fillRect(-B, -B, 2 * B, 2 * B);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.014 * S;
    const g = S / 5;
    for (let k = -20; k <= 20; k++) { ctx.beginPath(); ctx.moveTo((k + 0.5) * g, -B); ctx.lineTo((k + 0.5) * g, B); ctx.moveTo(-B, (k + 0.5) * g); ctx.lineTo(B, (k + 0.5) * g); ctx.stroke(); }
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 0.9 * S, 0, 7); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.fillRect(-S, -S, 2 * S, 2 * S);
    ctx.fillStyle = '#111'; ctx.fillRect(-S, -S, 2 * S, 0.3 * S);
    ctx.fillStyle = '#fff'; ctx.fillRect(-0.34 * S, -0.84 * S, 0.68 * S, 0.11 * S);
    ['#fff', '#ddd', '#f2b8ae', '#d8382a', '#a01c12', '#444', '#000'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect((-0.9 + i * 1.8 / 7) * S, -0.7 * S, 1.8 / 7 * S + 1, 0.42 * S); });
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i & 1 ? '#fff' : '#000'; ctx.fillRect((-0.9 + i * 0.15) * S, -0.28 * S, 0.15 * S + 1, 0.14 * S); }
    let x = -0.9 * S;
    for (let i = 0; x < 0.9 * S; i++) { const w = S * 0.05 * Math.pow(0.955, i) + 0.006 * S; ctx.fillStyle = i & 1 ? '#fff' : '#000'; ctx.fillRect(x, -0.14 * S, w + 1, 0.36 * S); x += w; }
    for (let i = 0; i < 6; i++) { const v = i * 51; ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect((-0.9 + i * 0.3) * S, 0.22 * S, 0.3 * S + 1, 0.24 * S); }
    ctx.fillStyle = '#d8382a'; ctx.fillRect(-S, 0.46 * S, 2 * S, 0.2 * S);
    ctx.fillStyle = '#000'; ctx.fillRect(-0.45 * S, 0.66 * S, 0.9 * S, 0.3 * S);
    ctx.fillStyle = '#fff'; ctx.fillRect(-0.012 * S, -0.28 * S, 0.024 * S, 0.5 * S);
    ctx.restore();
    ctx.lineWidth = 0.02 * S; ctx.beginPath(); ctx.arc(0, 0, 0.9 * S, 0, 7); ctx.stroke();
  },
  'tunnel': (ctx, S, B) => {
    ctx.fillStyle = '#000'; ctx.fillRect(-B, -B, 2 * B, 2 * B);
    for (let k = 0; k < 26; k++) {
      const r = 2.6 * S * Math.pow(0.84, k), n = 14;
      for (let q = 0; q < n; q++) {
        ctx.fillStyle = (q + k) & 1 ? '#fff' : k % 5 === 2 ? '#c22a1e' : '#161616';
        const a = (q + k * 0.22) * 2 * Math.PI / n, x = 0.22 * S * (1 - Math.pow(0.84, k)), y = -0.18 * S * (1 - Math.pow(0.84, k));
        ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a, a + 2 * Math.PI / n + 0.01); ctx.fill();
      }
    }
  },
  'checkers': (ctx, S, B) => {
    ctx.fillStyle = '#fff'; ctx.fillRect(-B, -B, 2 * B, 2 * B);
    const g = S / 4;
    for (let j = -Math.ceil(B / g); j < B / g; j++) for (let i = -Math.ceil(B / g); i < B / g; i++) if ((i + j) & 1) { ctx.fillStyle = '#101010'; ctx.fillRect(i * g, j * g, g, g); }
  },
  'bars': (ctx, S, B) => {
    ctx.fillStyle = '#fff'; ctx.fillRect(-B, -B, 2 * B, 2 * B);
    let x = -B;
    for (let i = 0; x < B; i++) {
      const w = S * (0.03 + 0.22 * Math.pow(hash01(i, 1, 33), 2)), v = Math.round(255 * hash01(i, 2, 33));
      ctx.fillStyle = i & 1 ? '#fff' : hash01(i, 3, 33) < 0.18 ? '#d02a1c' : `rgb(${v * 0.6},${v * 0.6},${v * 0.6})`;
      ctx.fillRect(x, -B, w + 0.5, 2 * B); x += w;
    }
  },
  'word': (ctx, S, B, hw, hh) => {
    ctx.fillStyle = '#fff'; ctx.fillRect(-B, -B, 2 * B, 2 * B);
    const L = String(settings.word || ' ').split('|');
    ctx.font = '900 100px "Arial Black", "Helvetica Neue", Impact, Arial, sans-serif';
    const wide = Math.max(1, ...L.map(t => ctx.measureText(t).width)), z = Math.min(1.8 * hw / wide, 1.8 * hh / (L.length * 92));
    ctx.fillStyle = '#0c0c0c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.scale(z, z);
    L.forEach((t, i) => ctx.fillText(t, 0, (i - (L.length - 1) / 2) * 92 + 5));
  },
};

// A plaster head, so that there is something to break before a photograph is loaded: a few
// rounded solids melted together, seen by marching along the line of sight.
let BUST = null;

function bustPicture() {
  if (BUST) return BUST;
  const W = 300, H = 400, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d'), im = ctx.createImageData(W, H), D = im.data;
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
  const ell = (x, y, z, a, b, d) => { const k = Math.hypot(x / a, y / b, z / d), g = Math.hypot(x / (a * a), y / (b * b), z / (d * d)); return g < 1e-9 ? -Math.min(a, b, d) : k * (k - 1) / g; };
  const cap = (x, y, z, ax, ay, az, bx, by, bz, r0, r1) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
    return Math.hypot(x - ax - t * dx, y - ay - t * dy, z - az - t * dz) - r0 - (r1 - r0) * t;
  };
  const yaw = -0.5, cy = Math.cos(yaw), sy = Math.sin(yaw), pitch = 0.1, cp = Math.cos(pitch), sp = Math.sin(pitch);
  const f = (X, Y, Z) => {
    // the head is turned on the neck, the shoulders are not
    const y1 = Y * cp - Z * sp, z1 = Y * sp + Z * cp, x = X * cy - z1 * sy, z = X * sy + z1 * cy, y = y1, ax = Math.abs(x);
    let d = ell(x, y - 0.27, z + 0.1, 0.74, 0.83, 0.92);
    d = smin(d, ell(x, y + 0.27, z - 0.2, 0.5, 0.52, 0.56), 0.35);
    d = smin(d, cap(ax, y, z, 0.47, -0.3, 0.02, 0.15, -0.63, 0.52, 0.12, 0.13), 0.22);
    d = smin(d, ell(ax - 0.36, y + 0.16, z - 0.53, 0.2, 0.22, 0.2), 0.25);
    d = smin(d, cap(ax, y, z, 0.1, 0.23, 0.79, 0.46, 0.2, 0.58, 0.075, 0.07), 0.2);
    d = -smin(-d, ell(ax - 0.27, y - 0.06, z - 0.93, 0.19, 0.12, 0.2), 0.12);
    d = smin(d, ell(ax - 0.27, y - 0.05, z - 0.62, 0.155, 0.125, 0.145), 0.03);
    d = smin(d, cap(ax, y, z, 0.27 - 0.13, 0.12, 0.71, 0.27 + 0.13, 0.1, 0.65, 0.025, 0.025), 0.05);
    d = smin(d, cap(x, y, z, 0, 0.2, 0.8, 0, -0.16, 0.99, 0.065, 0.1), 0.12);
    d = smin(d, ell(ax - 0.1, y + 0.19, z - 0.86, 0.075, 0.065, 0.1), 0.09);
    d = smin(d, ell(x, y + 0.385, z - 0.74, 0.21, 0.045, 0.11), 0.05);
    d = smin(d, ell(x, y + 0.475, z - 0.72, 0.17, 0.052, 0.11), 0.04);
    d = Math.max(d, -(Math.max(ell(x, y + 0.428, z - 0.84, 0.22, 0.012, 0.1), -9)));
    d = smin(d, ell(x, y + 0.67, z - 0.6, 0.2, 0.14, 0.16), 0.16);
    d = smin(d, ell(ax - 0.71, y + 0.02, z + 0.05, 0.07, 0.19, 0.13), 0.06);
    // hair in curls
    const hair = ell(x, y - 0.38, z + 0.2, 0.85, 0.84, 0.95);
    if (hair < 0.3) {
      const line = y - 0.52 + 0.75 * Math.max(0, 0.45 - z) * 0.9 + 0.12 * ax;
      const curl = 0.055 * Math.sin(x * 15 + 2 * Math.sin(y * 7)) * Math.sin(y * 15 + 2 * Math.sin(z * 6)) + 0.03 * Math.sin(z * 17 + x * 6);
      d = smin(d, Math.max(hair + curl, -line * 0.8), 0.05);
    }
    d = smin(d, cap(X, Y, Z, 0, -0.5, -0.14, 0.03, -1.5, -0.3, 0.43, 0.48), 0.12);
    return smin(d, ell(X, Y + 2.12, Z + 0.3, 2.05, 0.8, 0.75), 0.4);
  };
  const lx = -0.62, ly = 0.6, lz = 0.5, top = 1.42, unit = 3.2 / H;
  for (let j = 0, p = 0; j < H; j++) for (let i = 0; i < W; i++, p += 4) {
    const X = (i - W / 2) * unit, Y = top - j * unit;
    let z = 1.6, hit = false;
    for (let k = 0; k < 140 && z > -1.5; k++) { const d = f(X, Y, z); if (d < 0.003) { hit = true; break; } z -= d * 0.75; }
    let v = 1;
    if (hit) {
      const e = 0.006, nx = f(X + e, Y, z) - f(X - e, Y, z), ny = f(X, Y + e, z) - f(X, Y - e, z), nz = f(X, Y, z + e) - f(X, Y, z - e), l = Math.hypot(nx, ny, nz) || 1;
      const a = nx / l, b = ny / l, g = nz / l, dif = Math.max(0, a * lx + b * ly + g * lz);
      let sh = 1, ao = 0;
      for (let t = 0.05; t < 1.3 && sh > 0;) { const d = f(X + lx * t, Y + ly * t, z + lz * t); sh = Math.min(sh, 9 * d / t); if (d < 0.004) { sh = 0; break; } t += Math.max(0.03, d); }
      for (const t of [0.05, 0.12, 0.25]) ao += Math.max(0, t - f(X + a * t, Y + b * t, z + g * t)) / t;
      v = (0.1 + 0.95 * dif * Math.max(0, sh) + 0.16 * Math.max(0, a * 0.8 + g * 0.2)) * (1 - 0.28 * Math.min(3, ao)) + 0.05;
    }
    D[p] = D[p + 1] = D[p + 2] = 255 * Math.pow(clamp(v, 0, 1), 0.85); D[p + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  return (BUST = c);
}

// A picture in the working pixels: how dark each is (K, 0 paper … 1 black) and how red (C).
const PIC_CACHE = new Map();

function readPicture(name, w, h) {
  const s = settings, wp = WORK.wpx, slot = name === 'photo' ? 0 : name === 'photo 2' ? 1 : -1;
  const ph = slot >= 0 ? PHOTOS[slot] : null;
  if (slot >= 0 && !ph) name = 'bust';
  const key = [name, w, h, wp, s.fit, s.zoom, s.moveX, s.moveY, s.tilt, s.mirror, s.negative, s.autoLevels, s.bright, s.contrast, s.detail, s.detailR,
    s.soften, name === 'word' ? s.word : '', name === 'bars' ? s.seed : ''].join('|');
  if (PIC_CACHE.has(key)) { const v = PIC_CACHE.get(key); PIC_CACHE.delete(key); PIC_CACHE.set(key, v); return v; }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true }), z = s.zoom / 100;
  ctx.fillStyle = CLOTH;
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w / 2 + s.moveX / wp, h / 2 + s.moveY / wp);
  ctx.rotate(rad(s.tilt));
  ctx.scale(z * (s.mirror ? -1 : 1), z);
  ctx.imageSmoothingQuality = 'high';
  if (ph) {
    const k = s.fit === 'whole' ? Math.min(w / ph.w, h / ph.h) : Math.max(w / ph.w, h / ph.h);
    ctx.drawImage(ph.img, -ph.w * k / 2, -ph.h * k / 2, ph.w * k, ph.h * k);
  } else PAINT[name](ctx, Math.min(w, h) / 2, Math.hypot(w, h) * Math.max(0.6, 0.6 / z), w / 2, h / 2);
  const d = ctx.getImageData(0, 0, w, h).data, N = w * h;
  let K = new Float32Array(N), C = new Float32Array(N), lift = 1;
  for (let p = 0, q = 0; p < N; p++, q += 4) {
    const r = d[q] / 255, g = d[q + 1] / 255, b = d[q + 2] / 255, m = Math.max(r, g, b);
    K[p] = 1 - (0.299 * r + 0.587 * g + 0.114 * b);
    // red as a pen has it: past skin and wood, which are red too, but only a little
    C[p] = m > 0.04 ? clamp((r - Math.max(g, b * 0.9)) / m * 1.7 - 0.45, 0, 1) : 0;
  }
  if (s.soften > 0) { const r = Math.max(1, Math.round(s.soften / wp / 1.6)); K = blur(K, w, h, r); C = blur(C, w, h, r); }
  if (s.autoLevels) {
    const H = new Int32Array(256);
    for (let p = 0; p < N; p++) H[Math.min(255, (K[p] * 256) | 0)]++;
    let lo = 0, hi = 255;
    for (let a = 0; lo < 255 && (a += H[lo]) < N * 0.005;) lo++;
    for (let a = 0; hi > 0 && (a += H[hi]) < N * 0.005;) hi--;
    if (hi - lo > 12) for (let p = 0; p < N; p++) K[p] = (K[p] * 256 - lo) / (hi - lo);
    // a photograph darker than a pen likes is lifted, so that its shadows do not run together
    if (ph) {
      let m = 0;
      for (let p = 0; p < N; p++) m += clamp(K[p], 0, 1);
      lift = clamp(Math.log(0.4) / Math.log(clamp(m / N, 0.05, 0.95)), 1, 2.4);
    }
  }
  if (s.detail > 0) {
    const F = blur(K, w, h, Math.max(1, Math.round(s.detailR / wp / 1.6))), k = s.detail / 100 * 1.6;
    for (let p = 0; p < N; p++) K[p] += k * (K[p] - F[p]);
  }
  const con = s.contrast >= 0 ? 1 + s.contrast / 100 * 3 : 1 + s.contrast / 100, gam = lift * Math.pow(2, s.bright / 50);
  for (let p = 0; p < N; p++) {
    let v = Math.pow(clamp(K[p], 0, 1), gam);
    v = clamp(0.5 + (v - 0.5) * con, 0, 1);
    K[p] = s.negative ? 1 - v : v;
  }
  const out = { K, C };
  if (PIC_CACHE.size > 5) PIC_CACHE.delete(PIC_CACHE.keys().next().value);
  PIC_CACHE.set(key, out);
  return out;
}

////////////////////////////////////////////////////////////////////////////////////////
// The damage
//
// The picture is broken in pixels of its own, a little larger than the pen's. Every pixel
// carries with it how dark it is (K), how red (C), where it came from (S, for a pattern that
// moves with the blocks), whether it has moved (M) and whether it is for the red pen (R).
// An accident is a rule for which pixel to take instead; it is taken with all that it carries.
//
// Every place has an amount of damage, 0…1. Each thing that may break has a threshold of its
// own drawn from the seed, so as the amount rises more of it breaks and what is broken stays.

let WORK = null;             // { w, h, wpx } — the picture in working pixels
let ST = null;               // { K, C, S, M, R }
let ARROWS = [];

function noState(N) { return { K: new Float32Array(N), C: new Float32Array(N), S: new Int32Array(N), M: new Uint8Array(N), R: new Uint8Array(N) }; }
function copyState(from, to) { for (const k of ['K', 'C', 'S', 'M', 'R']) to[k].set(from[k]); }

function damageMap(A) {
  const s = settings, { w, h, wpx } = WORK, N = w * h, D = new Float32Array(N), g = s.where === 'everywhere' ? 0 : s.whereGrad / 100, all = s.dmg / 100;
  const a = rad(s.whereAngle), dx = Math.cos(a), dy = Math.sin(a), ext = Math.abs(dx) * w / 2 + Math.abs(dy) * h / 2, R = Math.hypot(w, h) / 2, sz = Math.max(2, s.whereSize / wpx);
  let F = null;
  const r = Math.max(1, Math.round(4 / wpx));
  if (s.where === 'in the shadows' || s.where === 'in the lights') F = blur(A.K, w, h, r);
  else if (s.where === 'on the edges of things') {
    const B = blur(A.K, w, h, 1), E = new Float32Array(N);
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const p = j * w + i; E[p] = Math.min(1, 3 * Math.hypot(B[p + 1] - B[p - 1], B[p + w] - B[p - w])); }
    F = blur(E, w, h, r);
  }
  for (let p = 0, j = 0; j < h; j++) for (let i = 0; i < w; i++, p++) {
    const x = i - w / 2, y = j - h / 2;
    let t = 1;
    switch (s.where) {
      case 'toward an angle': t = sstep(0.05, 0.95, ((x * dx + y * dy) / ext + 1) / 2); break;
      case 'in lumps': t = sstep(0.32, 0.7, lumps(x / sz * 1.6 + 40, y / sz * 1.6 + 40, 61)); break;
      case 'in bands': t = sstep(0.35, 0.62, noise2((x * dx + y * dy) / sz * 2 + 90, 3, 62)); break;
      case 'from the middle out': t = sstep(0.05, 0.8, Math.hypot(x, y) / R); break;
      case 'in the shadows': t = sstep(0.3, 0.7, F[p]); break;
      case 'in the lights': t = 1 - sstep(0.3, 0.7, F[p]); break;
      case 'on the edges of things': t = Math.min(1, F[p] * 2.2); break;
      default: t = 1;
    }
    D[p] = all * (1 - g + g * t);
  }
  return D;
}

// The film without its key frame. Each block of the picture has a motion, and in every frame
// it is filled with what lies one step back along it — so the picture is drawn out into
// trails that break at the edges of the blocks. Edges of the film that still plays (the
// second picture, or this one in its place) are added again in every frame; now and then a
// block comes back whole.
function moshPart(A, B, D) {
  const s = settings, { w, h, wpx } = WORK, N = w * h, b = Math.max(2, Math.round(s.block / wpx)), nx = Math.ceil(w / b), ny = Math.ceil(h / b);
  const F = Math.round(s.frames), am = s.mosh / 100, v = s.speed / wpx, J = s.jitter / 100, a = rad(s.moshAngle), ca = Math.cos(a), sa = Math.sin(a), R0 = Math.min(w, h) / 2;
  const back = B || A, match = s.motion === 'second picture' && B ? matchBlocks(A.K, B.K, b, nx, ny) : null;
  const way = (x, y, bi, bj) => {
    const X = (x - w / 2) / R0, Y = (y - h / 2) / R0;
    switch (s.motion) {
      case 'drift': return [ca, sa];
      case 'fall': return [0, 0.25 + 1.5 * noise2(x / b * 0.45, 5, 71)];
      case 'zoom': return [X, Y];
      case 'swirl': return [-Y * 1.2 - X * 0.12, X * 1.2 - Y * 0.12];
      case 'wave': { const t = 1.3 * Math.sin((-X * sa + Y * ca) * 5 + 1); return [ca * t, sa * t]; }
      case 'apart': { const t = (X * ca + Y * sa) < 0 ? -1 : 1, k = 0.3 + 1.2 * noise2((-X * sa + Y * ca) * 6 + 30, 1, 72); return [ca * t * k, sa * t * k]; }
      case 'second picture': if (match) return match[bj * nx + bi];                     // falls through
      default: { const t = noise2(X * 1.25 + 20, Y * 1.25 + 20, 73) * 4 * Math.PI, k = 0.4 + 1.2 * noise2(X * 1.7 + 50, Y * 1.7, 74); return [Math.cos(t) * k, Math.sin(t) * k]; }
    }
  };
  const blocks = [];
  const add = (x, y, bw, bh, i, j, salt) => {
    if (x >= w || y >= h) return;
    const cx = Math.min(w - 1, x + (bw >> 1)), cy = Math.min(h - 1, y + (bh >> 1)), d = D[cy * w + cx] * am, lim = hash01(i, j, salt);
    if (d <= lim * 0.98 || d <= 0) return;
    const [ux, uy] = way(cx, cy, i, j), t = hash01(i, j, salt + 1) * 2 * Math.PI, m = J * hash01(i, j, salt + 2);
    const vx = (ux + m * Math.cos(t)) * v, vy = (uy + m * Math.sin(t)) * v;
    if (Math.hypot(vx, vy) * F < 0.5) return;
    blocks.push({ x, y, x1: Math.min(w, x + bw), y1: Math.min(h, y + bh), vx, vy, from: Math.floor(hash01(i, j, salt + 3) * F * 0.35), i, j, salt, red: hash01(i, j, salt + 4) < s.dmgRed / 100 });
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (b >= 4 && hash01(i, j, 81) < s.split / 100) {
      const q = b >> 1;
      for (let k = 0; k < 4; k++) add(i * b + (k & 1) * q, j * b + (k >> 1) * q, k & 1 ? b - q : q, k >> 1 ? b - q : q, i, j, 90 + 10 * k);
    } else add(i * b, j * b, b, b, i, j, 82);
  }
  for (const q of blocks) {
    const x = WORK.x0 + (q.x + q.x1) / 2 * wpx, y = WORK.y0 + (q.y + q.y1) / 2 * wpx;
    ARROWS.push([x, y, q.vx * wpx * 5, q.vy * wpx * 5]);
  }
  if (!blocks.length) return;

  const res = s.residual / 100 * 0.28, soft = res > 0 ? blur(back.K, w, h, Math.max(1, Math.round(1.6 / wpx))) : null, ref = s.refresh / 100;
  const O = noState(N);
  for (let f = 0; f < F; f++) {
    copyState(ST, O);
    for (const q of blocks) {
      if (f < q.from) continue;
      if (ref > 0 && hash01(q.i * 4099 + f, q.j, q.salt + 5) < ref) {
        for (let y = q.y; y < q.y1; y++) for (let x = q.x; x < q.x1; x++) { const p = y * w + x; ST.K[p] = back.K[p]; ST.C[p] = back.C[p]; ST.S[p] = p; ST.M[p] = ST.R[p] = 0; }
        continue;
      }
      const n = f - q.from, mx = Math.round(q.vx * (n + 1)) - Math.round(q.vx * n), my = Math.round(q.vy * (n + 1)) - Math.round(q.vy * n);
      for (let y = q.y; y < q.y1; y++) {
        const fy = clamp(y - my, 0, h - 1) * w;
        for (let x = q.x; x < q.x1; x++) {
          const p = y * w + x, o = fy + clamp(x - mx, 0, w - 1);
          let k = O.K[o];
          if (soft) k = clamp(k + res * (back.K[p] - soft[p]), 0, 1);
          ST.K[p] = k; ST.C[p] = O.C[o]; ST.S[p] = O.S[o]; ST.M[p] = 1;
          ST.R[p] = q.red && n === 0 ? 1 : O.R[o];
        }
      }
    }
  }
}

// Where in the second picture each block of the first is found — what an encoder does between
// two frames. Few places of a block are compared, over a neighbourhood of a block and a half.
function matchBlocks(A, B, b, nx, ny) {
  const { w, h } = WORK, out = [], reach = Math.max(2, Math.round(b * 1.5)), st = Math.max(1, Math.round(b / 5)), sm = Math.max(1, Math.floor(b / 6));
  const a = blur(A, w, h, 1), c = blur(B, w, h, 1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let best = Infinity, bx = 0, by = 0;
    for (let v = -reach; v <= reach; v += st) for (let u = -reach; u <= reach; u += st) {
      let e = 0.0004 * (u * u + v * v) / (b * b);
      for (let y = j * b; y < (j + 1) * b && e < best; y += sm) for (let x = i * b; x < (i + 1) * b; x += sm) {
        const d = a[Math.min(h - 1, y) * w + Math.min(w - 1, x)] - c[clamp(y + v, 0, h - 1) * w + clamp(x + u, 0, w - 1)];
        e += d * d;
      }
      if (e < best) { best = e; bx = u; by = v; }
    }
    out.push([bx / reach * 1.6, by / reach * 1.6]);
  }
  return out;
}

// The same by hand: every step of a drag is a frame for the blocks under the brush.
function pushPart() {
  const s = settings, { w, h, wpx } = WORK, list = pushList();
  if (!list.length) return;
  const b = Math.max(2, Math.round(s.block / wpx / 2)), r = s.brush / 2, O = noState(w * h);
  copyState(ST, O);
  const row = (from, to, a, e) => { for (const k of ['K', 'C', 'S', 'M', 'R']) to[k].set(from[k].subarray(a, e), a); };
  for (const [x, y, dx, dy] of list) {
    const cx = (x + dx / 2 + FR.cx - WORK.x0) / wpx, cy = (y + dy / 2 + FR.cy - WORK.y0) / wpx, q = r / wpx;
    const i0 = Math.max(0, Math.floor((cx - q) / b)), i1 = Math.min(Math.ceil(w / b) - 1, Math.floor((cx + q) / b));
    const j0 = Math.max(0, Math.floor((cy - q) / b)), j1 = Math.min(Math.ceil(h / b) - 1, Math.floor((cy + q) / b));
    if (i0 > i1 || j0 > j1) continue;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot((i + 0.5) * b - cx, (j + 0.5) * b - cy) / Math.max(1, q);
      if (d > 1) continue;
      const k = Math.min(1, 1.5 * (1 - d) + 0.25), mx = Math.round(dx / wpx * k), my = Math.round(dy / wpx * k);
      if (!mx && !my) continue;
      for (let Y = j * b; Y < Math.min(h, j * b + b); Y++) for (let X = i * b; X < Math.min(w, i * b + b); X++) take(Y * w + X, O, clamp(Y - my, 0, h - 1) * w + clamp(X - mx, 0, w - 1));
    }
    const a = i0 * b, e = Math.min(w, i1 * b + b);
    for (let Y = j0 * b; Y < Math.min(h, j1 * b + b); Y++) row(ST, O, Y * w + a, Y * w + e);
  }
}

function take(p, O, o) { ST.K[p] = O.K[o]; ST.C[p] = O.C[o]; ST.S[p] = O.S[o]; ST.R[p] = O.R[o]; ST.M[p] = 1; }

// Bytes lost in a file written block after block, row after row: from there on every block
// lands some places along, and is darker or lighter, until the reader finds its feet again.
function slipPart(D) {
  const s = settings, { w, h, wpx } = WORK, b = Math.max(2, Math.round(s.block / wpx)), nx = Math.ceil(w / b), ny = Math.ceil(h / b), am = s.slip / 100;
  if (!(am > 0)) return;
  const O = noState(w * h);
  copyState(ST, O);
  let left = 0, k = 0, dc = 0, red = false;
  for (let t = 0; t < nx * ny; t++) {
    const i = t % nx, j = (t / nx) | 0, d = D[Math.min(h - 1, j * b + (b >> 1)) * w + Math.min(w - 1, i * b + (b >> 1))] * am;
    if (left <= 0) {
      if (hash01(t, 1, 101) >= d * d * 0.05) continue;
      left = Math.round(nx * (0.4 + 5 * hash01(t, 2, 101) * am));
      k = Math.round((hash01(t, 3, 101) - 0.5) * nx * 1.4) || 1;
      dc = (hash01(t, 4, 101) - 0.5) * 0.55;
      red = hash01(t, 5, 101) < s.dmgRed / 100;
    }
    left--;
    const src = ((t - k) % (nx * ny) + nx * ny) % (nx * ny), si = src % nx, sj = (src / nx) | 0;
    for (let y = 0; y < b && j * b + y < h; y++) for (let x = 0; x < b && i * b + x < w; x++) {
      const p = (j * b + y) * w + i * b + x;
      take(p, O, Math.min(h - 1, sj * b + y) * w + Math.min(w - 1, si * b + x));
      ST.K[p] = clamp(ST.K[p] + dc, 0, 1);
      if (red) ST.R[p] = 1;
    }
  }
}

function blockPart(D) {
  const s = settings, { w, h, wpx } = WORK, b = s.block / wpx, O = noState(w * h), dense = w * h / (b * b);
  const run = (amount, kind, salt) => {
    if (!(amount > 0)) return;
    copyState(ST, O);
    const rnd = rng(salt), tries = Math.round(amount / 100 * Math.min(900, dense * 0.16) + 2);
    for (let t = 0; t < tries; t++) {
      const long = kind === 'stuck' ? 5 : 2.6;
      const bw = Math.max(2, Math.round(b * Math.max(1, Math.round(0.4 + long * rnd() * rnd() * 1.6)))), bh = Math.max(2, Math.round(b * (rnd() < 0.4 ? 0.5 : Math.max(1, Math.round(1.8 * rnd() * rnd() + 0.4)))));
      const ci = Math.floor(rnd() * w), cj = Math.floor(rnd() * h), lim = rnd(), red = rnd() < s.dmgRed / 100, g = Math.max(2, Math.round(b * (0.18 + 0.4 * rnd())));
      const mi = Math.round((rnd() - 0.5) * 0.7 * w), mj = Math.round((rnd() - 0.5) * 0.5 * h);
      if (D[cj * w + ci] <= lim * 0.95) continue;
      const q = Math.max(1, Math.round(b)), a0 = Math.floor((ci - bw / 2) / q) * q, b0 = Math.floor((cj - bh / 2) / q * 2) * q / 2 | 0;
      for (let y = Math.max(0, b0); y < Math.min(h, b0 + bh); y++) for (let x = Math.max(0, a0); x < Math.min(w, a0 + bw); x++) {
        const p = y * w + x;
        if (kind === 'invert') { ST.K[p] = 1 - ST.K[p]; ST.C[p] = 0; ST.M[p] = 1; if (red) ST.R[p] = 1; continue; }
        const u = kind === 'copy' ? x + mi : kind === 'stuck' ? a0 : a0 + Math.floor((x - a0) / g) * g, v = kind === 'copy' ? y + mj : kind === 'stuck' ? y : b0 + Math.floor((y - b0) / g) * g;
        const own = ST.S[p];
        take(p, O, clamp(v, 0, h - 1) * w + clamp(u, 0, w - 1));
        if (kind !== 'copy') ST.S[p] = own;           // one tone over a stretch: the pattern goes on under it
        if (red) ST.R[p] = 1;
      }
    }
  };
  run(s.copied, 'copy', 111);
  run(s.mosaic, 'mosaic', 112);
  run(s.stuck, 'stuck', 113);
  run(s.inverted, 'invert', 114);
}

// What happens to whole lines of the picture: strips slip, every other line lags, lines waver.
function signalPart(D) {
  const s = settings, { w, h, wpx } = WORK, tear = s.tear / 100;
  if (!(tear > 0 || s.teeth > 0 || s.wobble > 0 || s.lost > 0)) return;
  const down = s.signalWay === 'down', n = down ? w : h, len = down ? h : w, O = noState(w * h), rnd = rng(121);
  copyState(ST, O);
  const off = new Float32Array(n), lim = new Float32Array(n).fill(2), red = new Uint8Array(n);
  if (tear > 0) {
    const hi = Math.max(1, s.tearH / wpx), far = s.tearMax / wpx;
    for (let c = 0; c < n;) {
      const th = Math.max(1, Math.round(hi * Math.pow(rnd(), 1.5) * 1.8)), l = rnd() / tear, k = (rnd() + rnd() - 1) * 1.7 * far, r = rnd() < s.dmgRed / 100, lean = rnd() < 0.25 ? (rnd() - 0.5) * 1.5 : 0;
      for (let q = c; q < Math.min(n, c + th); q++) { off[q] = clamp(k, -far, far) + lean * (q - c); lim[q] = l; red[q] = r ? 1 : 0; }
      c += th;
    }
  }
  const tooth = Math.max(2, 2 * Math.round(s.teethH / wpx)), am = s.teeth / wpx, wob = s.wobble / wpx;
  for (let q = 0; q < n; q++) {
    const u = (q % tooth) / tooth, step = s.teethKind === 'comb' ? (u < 0.5 ? 1 : 0) : s.teethKind === 'saw' ? u : [0, 0.5, 1, 0.5][Math.floor(u * 4)];
    const sway = wob > 0 ? wob * 2 * ((noise2(q * wpx / 28 + 9, 1, 122) - 0.5) * 1.5 + (noise2(q * wpx / 7 + 9, 2, 122) - 0.5) * 0.5) : 0;
    const along = am * (step - 0.5) + sway, gone = s.lost > 0 && hash01(Math.floor(q * wpx / Math.max(wpx, s.lostH)), 1, 123) < s.lost / 100;
    for (let t = 0; t < len; t++) {
      const p = down ? t * w + q : q * w + t, d = D[p];
      if (d <= 0) continue;
      const torn = d > lim[q], mv = Math.round((torn ? off[q] : 0) + along * d);
      if (mv) {
        const f = clamp(t - mv, 0, len - 1);
        take(p, O, down ? f * w + q : q * w + f);
        if (torn && red[q]) ST.R[p] = 1;
      }
      if (gone && d > hash01(Math.floor(q * wpx / Math.max(wpx, s.lostH)), 2 + Math.floor(t * wpx / 45), 124)) ST.K[p] = 0;
    }
  }
}

// Along a line, every run of tones between two limits is put in order. The runs of lines side
// by side break where their neighbours do, more or less, so they hang down as a fringe.
function sortPart(D) {
  const s = settings, { w, h, wpx } = WORK, am = s.sort / 100;
  if (!(am > 0)) return;
  const down = s.sortWay === 'down', n = down ? w : h, len = down ? h : w, lo = s.sortLo / 100, hi = Math.max(lo, s.sortHi / 100), most = Math.max(2, s.sortLen / wpx), jump = s.sortGap / wpx;
  const run = [];
  for (let q = 0; q < n; q++) {
    const at = t => (down ? t * w + q : q * w + t), few = hash01(q >> 1, 1, 131);
    for (let t = 0; t < len;) {
      const p = at(t), k = ST.K[p];
      if (k < lo || k > hi || D[p] * am <= few * 0.9) { t++; continue; }
      const cap = Math.max(3, Math.round(most * (0.25 + 0.75 * hash01(q, t >> 5, 132))));
      let e = t, last = t;
      run.length = 0;
      // a short way through other tones does not end a run; a long one does, and is left out
      while (e < len && e - t < cap && e - last <= jump) {
        const o = at(e), v = ST.K[o];
        run.push([v, ST.C[o]]);
        e++;
        if (v >= lo * 0.8 && v <= hi) last = e;
      }
      e = last;
      run.length = e - t;
      if (e - t > 3) {
        run.sort((a, b) => a[0] - b[0]);
        if (s.sortBack) run.reverse();
        for (let i = 0; i < run.length; i++) { const o = at(t + i); ST.K[o] = run[i][0]; ST.C[o] = run[i][1]; ST.M[o] = 1; ST.S[o] = o; }
      }
      t = Math.max(e, t + 1);
    }
  }
}

function pixPart(D) {
  const s = settings, { w, h, wpx } = WORK, am = s.pix / 100;
  if (!(am > 0)) return;
  const even = s.pixHow === 'even', least = Math.max(1, Math.round(s.pixMin / wpx));
  let big = Math.max(2, Math.round(s.pixSize / wpx));
  if (!even) { let q = least; while (q * 2 <= big * 1.2) q *= 2; big = Math.max(2, q); }
  const cell = (x, y, b, red) => {
    const x1 = Math.min(w, x + b), y1 = Math.min(h, y + b), n = (x1 - x) * (y1 - y);
    if (n <= 0) return;
    let k = 0, kk = 0, c = 0;
    for (let j = y; j < y1; j++) for (let i = x; i < x1; i++) { const p = j * w + i, v = ST.K[p]; k += v; kk += v * v; c += ST.C[p]; }
    k /= n;
    if (!even && b >= 2 * least && b > 1 && Math.sqrt(Math.max(0, kk / n - k * k)) > 0.13) {
      const q = b >> 1;
      cell(x, y, q, red); cell(x + q, y, q, red); cell(x, y + q, q, red); cell(x + q, y + q, q, red);
      return;
    }
    c /= n;
    for (let j = y; j < y1; j++) for (let i = x; i < x1; i++) {
      const p = j * w + i, gap = s.pixGap && (i === x || j === y);
      ST.K[p] = gap ? 0 : k; ST.C[p] = c; ST.M[p] = 1; ST.S[p] = p;
      if (red) ST.R[p] = 1;
    }
  };
  const ox = ((w % big) >> 1) - (w % big ? big : 0), oy = ((h % big) >> 1) - (h % big ? big : 0);
  for (let y = oy, j = 0; y < h; y += big, j++) for (let x = ox, i = 0; x < w; x += big, i++) {
    const cx = clamp(x + (big >> 1), 0, w - 1), cy = clamp(y + (big >> 1), 0, h - 1);
    if (D[cy * w + cx] * am <= hash01(i, j, 141) * 0.98) continue;
    const X = Math.max(0, x), Y = Math.max(0, y);
    if (X === x && Y === y) cell(x, y, big, hash01(i, j, 142) < s.dmgRed / 100);
    else {                                              // a cell cut by the edge is not split
      const x1 = Math.min(w, x + big), y1 = Math.min(h, y + big);
      let k = 0, n = 0;
      for (let v = Y; v < y1; v++) for (let u = X; u < x1; u++) { k += ST.K[v * w + u]; n++; }
      for (let v = Y; v < y1; v++) for (let u = X; u < x1; u++) { const p = v * w + u; ST.K[p] = s.pixGap && (u === x || v === y) ? 0 : k / n; ST.M[p] = 1; ST.S[p] = p; }
    }
  }
}

// What each pen gets: K for the black one, and on top of it Q for the red one.
function parting(B) {
  const s = settings, { w, h, wpx } = WORK, N = w * h, Q = new Float32Array(N), K = ST.K, t = s.redTone / 100;
  if (s.levels >= 2) { const l = Math.round(s.levels) - 1; for (let p = 0; p < N; p++) K[p] = Math.round(K[p] * l) / l; }
  if (s.red === 'ghost') {
    const G = K.slice(), dx = s.redX / wpx, dy = Math.round(s.redY / wpx), rnd = rng(151), tr = s.redTear / 100;
    for (let j = 0; j < h;) {
      const th = Math.max(1, Math.round(9 / wpx * Math.pow(rnd(), 1.6) * 1.8)), k = rnd() < tr ? 1 + (rnd() - 0.3) * 4 * tr : 1, mv = Math.round(dx * k);
      for (let y = j; y < Math.min(h, j + th); y++) for (let x = 0; x < w; x++) {
        const p = y * w + x, u = x - mv, v = y - dy;
        if (u >= 0 && v >= 0 && u < w && v < h) Q[p] = Math.max(0, G[v * w + u] - K[p]) * t;
      }
      j += th;
    }
  } else if (s.red === 'reds of the picture') {
    for (let p = 0; p < N; p++) { const c = ST.C[p] * t, k = K[p]; Q[p] = c * Math.min(1, k * 1.25 + 0.1); K[p] = k * (1 - c) + c * Math.max(0, k * 1.6 - 1); }
  } else if (s.red === 'mid-tones') {
    for (let p = 0; p < N; p++) { const k = K[p], c = sstep(0.45, 0.85, k); K[p] = k * mix(1, c, t); Q[p] = k - K[p]; }
  } else if (s.red === 'second picture' && B) {
    for (let p = 0; p < N; p++) Q[p] = Math.min(1 - K[p], B.K[p] * t);
  }
  for (let p = 0; p < N; p++) if (ST.R[p]) { Q[p] = Math.min(1, K[p] + Q[p]); K[p] = 0; }
  return Q;
}

////////////////////////////////////////////////////////////////////////////////////////
// From tones to pixels of ink
//
// A pattern is a number for every pixel of the sheet, ranked over the sheet: where the rank is
// below the tone there is ink, so a tone of 30 % is 30 % of the pixels whatever the pattern.
// Red goes on from where black stops, in the same pattern, so the two never lie on one another.

const TH_CACHE = new Map();

function ranks(name, coarse) {
  const s = settings, { W, H, px } = GRID, cell = Math.max(2 * px, s.cell), P = PATTERNS[name];
  const id = [name, W, H, px, cell, s.patAngle, s.seed].join('|');
  for (const k of coarse && P.field ? [id, id + '~'] : [id]) if (TH_CACHE.has(k)) { const v = TH_CACHE.get(k); TH_CACHE.delete(k); TH_CACHE.set(k, v); return v; }
  const key = coarse && P.field ? id + '~' : id, N = W * H, R = Math.min(W, H) / 2, a = rad(s.patAngle), ca = Math.cos(a), sa = Math.sin(a);
  const C = { i: 0, j: 0, X: 0, Y: 0, r: 0, n: 100, S: R * px / cell, w: 0, cellPx: cell / px }, k = px / cell;
  let V;
  if (P.field) V = P.field({ w: W, h: H, oi: 0, oj: 0, C }, coarse);
  else {
    V = new Float32Array(N);
    for (let p = 0, j = 0; j < H; j++) for (let i = 0; i < W; i++, p++) {
      const x = i - W / 2 + 0.5, y = j - H / 2 + 0.5;
      C.i = i; C.j = j; C.X = x / R; C.Y = y / R; C.r = Math.hypot(C.X, C.Y);
      V[p] = P.th((x * ca + y * sa) * k, (y * ca - x * sa) * k, C);
    }
  }
  const every = Math.max(1, Math.floor(N / 9000)) | 1, vals = [];
  for (let p = 0; p < N; p += every) vals.push(V[p]);
  const Q = Float32Array.from(vals).sort(), nq = Q.length, T = new Float32Array(N);
  for (let p = 0, j = 0; j < H; j++) for (let i = 0; i < W; i++, p++) {
    const v = V[p];
    let lo = 0, hi = nq;
    while (lo < hi) { const m = (lo + hi) >> 1; if (Q[m] < v) lo = m + 1; else hi = m; }
    let e = lo;
    if (e < nq && Q[e] === v) { hi = nq; while (e < hi) { const m = (e + hi) >> 1; if (Q[m] <= v) e = m + 1; else hi = m; } }
    // places that rank the same are told apart by the mask
    T[p] = (lo + (e - lo) * blueAt(i, j)) / nq;
  }
  if (TH_CACHE.size >= (N > 3e6 ? 3 : 8)) TH_CACHE.delete(TH_CACHE.keys().next().value);
  TH_CACHE.set(key, T);
  return T;
}

// The letters of the pattern 'text', each as a small bitmap, from the lightest to the darkest.
const GLYPHS = ' .:-;=+?7crLvJzYxCaotXeZmwK0#QB8@M';
let ATLAS = null;

function glyphs(gw, gh) {
  if (ATLAS && ATLAS.gw === gw && ATLAS.gh === gh) return ATLAS;
  const n = GLYPHS.length, c = document.createElement('canvas');
  c.width = gw * n; c.height = gh;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, gh);
  ctx.fillStyle = '#000'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(gh * 0.95)}px "DejaVu Sans Mono", Menlo, Consolas, monospace`;
  for (let i = 0; i < n; i++) ctx.fillText(GLYPHS[i], (i + 0.5) * gw, gh * 0.54);
  const d = ctx.getImageData(0, 0, c.width, gh).data, list = [];
  for (let i = 0; i < n; i++) {
    const on = new Uint8Array(gw * gh);
    let sum = 0;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (d[(y * c.width + i * gw + x) * 4] < 140) { on[y * gw + x] = 1; sum++; }
    list.push({ on, sum });
  }
  list.sort((a, b) => a.sum - b.sum);
  return (ATLAS = { gw, gh, list });
}

function inkSheet(Q, coarse) {
  const s = settings, { W, H, G, px, x0, y0 } = GRID, { w, h, k } = WORK, K = ST.K, N = W * H, lo = s.toneMin / 100, hi = Math.max(lo, s.toneMax / 100), grit = s.grit / 100;
  const known = (v, or) => (PATTERNS[v] ? v : or), main = known(s.pattern, 'worms');
  const names = [main, known(s.moshPattern, main), known(s.redPattern, '')];
  const ownRed = names[2] !== '' && s.red !== 'none';
  const deck = [names[0], names[1]], mixed = s.patMix > 0, MIX = ['scanlines', 'grid', 'lines', 'worms', 'halftone', 'crosshatch', 'stipple', 'barcode', 'maze', 'checkers', 'waves', 'honeycomb'];
  if (mixed) deck.push(...MIX);
  if (ownRed) deck.push(names[2]);
  const T = deck.map(n => (n === 'floyd' || n === 'atkinson' || n === 'text' ? null : ranks(n, coarse)));
  const b = Math.max(1, Math.round(s.block / WORK.wpx)) * k;
  // which of the deck a pixel is drawn with: by the block it came from
  const pick = (p, s0) => {
    if (mixed) {
      const sx = s0 % w, sy = (s0 / w) | 0, i = Math.floor(sx * k / b), j = Math.floor(sy * k / b);
      if (hash01(i, j, 161) < s.patMix / 100) return 2 + Math.floor(hash01(i, j, 162) * MIX.length);
    }
    return ST.M[p] ? 1 : 0;
  };
  const tone = t => (t <= 0.004 ? 0 : lo + (hi - lo) * t);
  // error diffusion takes the whole sheet at once, both pens together
  const whole = {};
  for (const n of new Set(deck)) {
    if (n !== 'floyd' && n !== 'atkinson') continue;
    const F = new Float32Array(N);
    for (let p = 0, J = 0; J < H; J++) for (let I = 0; I < W; I++, p++) { const q = Math.min(h - 1, (J / k) | 0) * w + Math.min(w - 1, (I / k) | 0); F[p] = Math.min(1, tone(K[q] + Q[q])); }
    whole[n] = diffuse({ w: W, h: H }, F, n === 'atkinson');
  }
  const gh = Math.max(5, Math.round(s.cell / px)), gw = Math.max(3, Math.round(gh * 0.62)), LET = deck.includes('text') ? glyphs(gw, gh) : null;
  const framed = s.frame !== 'rectangle', half = penW(penIdx(s.blackPen)) / 2;
  const ink = (d, p, I, J, sI, sJ, t, q) => {                    // does pattern d ink a tone t here
    if (t <= 0) return false;
    if (t >= 0.985) return true;
    const n = deck[d];
    if (LET && n === 'text') {
      // a letter for the tone in the middle of its place, white on black in the dark
      const gx = sI % gw, gy = sJ % gh, cx = clamp(I - gx + (gw >> 1), 0, W - 1), cy = clamp(J - gy + (gh >> 1), 0, H - 1), c = Math.min(h - 1, (cy / k) | 0) * w + Math.min(w - 1, (cx / k) | 0);
      const v = clamp(tone(q ? K[c] + Q[c] : K[c]), 0, 1), dark = v > 0.55, e = dark ? (1 - v) / 0.45 : v / 0.55, m = LET.list.length;
      const on = LET.list[clamp(Math.round(Math.pow(e, 0.8) * (m - 1) + (hash01((sI / gw) | 0, (sJ / gh) | 0, 163) - 0.5) * 3 * Math.min(1, 4 * e)), 0, m - 1)].on[gy * gw + gx];
      return dark ? !on : !!on;
    }
    if (whole[n]) return whole[n][p] === 1;
    return t > T[d][sJ * W + sI] + (grit > 0 ? grit * (blueAt(I, J) - 0.5) * Math.min(1, 8 * Math.min(t, 1 - t)) : 0);
  };
  const BL = new Uint8Array(N), RE = new Uint8Array(N);
  for (let p = 0, J = 0; J < H; J++) for (let I = 0; I < W; I++, p++) {
    const wi = Math.min(w - 1, (I / k) | 0), wj = Math.min(h - 1, (J / k) | 0), q = wj * w + wi, kt = tone(K[q]), all = Math.min(1, tone(K[q] + Q[q]));
    if (all <= 0) continue;
    if (framed && inFrame(x0 + (I + 0.5) * px, y0 + (J + 0.5) * px) < half) continue;
    const s0 = ST.S[q], d = pick(q, s0), sI = s.carry ? Math.min(W - 1, (s0 % w) * k + I - wi * k) : I, sJ = s.carry ? Math.min(H - 1, ((s0 / w) | 0) * k + J - wj * k) : J;
    if (whole[deck[d]] && !ownRed) {
      if (whole[deck[d]][p]) { if (blueAt(I + 23, J + 41) * all < kt) BL[p] = 1; else RE[p] = 1; }
      continue;
    }
    if (ink(d, p, I, J, sI, sJ, kt, false)) BL[p] = 1;
    else if (Q[q] > 0.004) {
      const g = ownRed ? deck.length - 1 : d, t = ownRed ? Math.min(1, (all - kt) / Math.max(0.05, 1 - kt)) : all;
      if (ink(g, p, I, J, sI, sJ, t, true)) RE[p] = 1;
    }
  }
  if (s.grain > 1 && !coarse) { sweep(BL, W, H, Math.round(s.grain)); sweep(RE, W, H, Math.round(s.grain)); }
  for (let p = 0; p < N; p++) {
    if (BL[p]) { G[p] = 1; NOTES.pixels++; } else if (RE[p]) { G[p] = 2; NOTES.pixels++; NOTES.reds++; }
  }
}

function breakPicture(coarse) {
  const s = settings, { w, h } = WORK, N = w * h;
  const A = readPicture(s.picture, w, h), B = s.picture2 === 'none' ? null : readPicture(s.picture2, w, h);
  ST = noState(N);
  ST.K.set(A.K); ST.C.set(A.C);
  for (let p = 0; p < N; p++) ST.S[p] = p;
  ARROWS = [];
  if (s.dmg > 0) {
    const D = damageMap(A);
    if (s.mosh > 0 && s.frames > 0) moshPart(A, B, D);
    pushPart();
    slipPart(D);
    blockPart(D);
    signalPart(D);
    sortPart(D);
    pixPart(D);
  } else pushPart();
  inkSheet(parting(B), coarse);
}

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
  if (s.bulk && !coarse && penW(penIdx(s.bulkPen)) > nib * 1.4 && code === 1) wideBlack(M, w, h, q);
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
  NOTES = { pixels: 0, reds: 0, px: settings.px, huge: false };
  if (area.w < 2 || area.h < 2) return null;
  const s = settings, coarse = !!drag || busy;
  FR.cx = (area.x0 + area.x1) / 2; FR.cy = (area.y0 + area.y1) / 2;
  FR.hw = area.w / 2; FR.hh = area.h / 2; FR.S = Math.min(FR.hw, FR.hh);
  AREAS = [];
  for (let i = 0; i < SLOTS; i++) AREAS.push(penArea(i));
  SINK = makeSink();
  SEED_MIX = Math.imul((s.seed | 0) + 1, 0x2c1b3c6d);
  if (!BLUE) BLUE = makeBlue();

  const m = Math.max(penW(penIdx(s.blackPen)), penW(penIdx(s.redPen))) / 2;
  const px = Math.max(s.px, Math.sqrt(area.w * area.h / MAX_PIXELS));
  NOTES.px = px;
  GRID = { px, x0: area.x0 + m, y0: area.y0 + m, W: Math.max(1, Math.floor((area.w - 2 * m) / px)), H: Math.max(1, Math.floor((area.h - 2 * m) / px)) };
  GRID.G = new Uint8Array(GRID.W * GRID.H);
  const k = Math.max(1, Math.round(WORK_MM / px));
  WORK = { k, wpx: k * px, w: Math.ceil(GRID.W / k), h: Math.ceil(GRID.H / k), x0: GRID.x0, y0: GRID.y0 };
  breakPicture(coarse);
  inkPixels(1, penIdx(s.blackPen), L_BLACK, coarse);
  inkPixels(2, penIdx(s.redPen), L_RED, coarse);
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
  PEN = first === undefined ? penIdx(settings.blackPen) : first; LAY = L_GUIDES;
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

// The margin, the motion of the blocks and where the cut guides stand. Never plotted.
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
  try { return new Set(JSON.parse(localStorage.getItem('p5js33-folded') || '[]')); }
  catch (e) { return new Set(); }
}

function saveFolded(set) {
  try { localStorage.setItem('p5js33-folded', JSON.stringify([...set])); } catch (e) { /* no storage */ }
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

