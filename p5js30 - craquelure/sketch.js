////////////////////////////////////////////////////////////////////////////////////////
// Craquelure — a glaze, a varnish, a sheet of glass or of mud, cracked
//
// The picture is one plate, and it cracks the way a drying or cooling layer does: the
// largest piece breaks first, across its long way, and every later crack runs from one
// older crack to another and meets both square — the T-junctions every craquelure is made
// of. Where something struck the plate, cracks run out from that point, and the wedges
// between them break across into a web; along a fault the plate is crushed fine. How
// large a piece may grow before it breaks changes over the sheet — finer toward a blow,
// toward one side, in lumps of noise — so no two sheets and no two places on one sheet are
// alike.
//
// A crack is a gap in the ink, narrower with every generation and narrowing to its ends;
// or a line; or a black seam. Some cracks can be mended in gold, as kintsugi mends a bowl —
// in the red pen, wider and wavering, pooling where cracks meet. The pieces are hatched by
// how the light falls on them (each a little tilted), ringed inwards, or crazed again
// finely; some have flaked away and show what lies beneath.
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


const CRACK_STYLES = ['gaps', 'lines', 'black seams'];
const KINTSUGI = ['none', 'the first cracks', 'some cracks', 'every crack'];
const PLATE_FILLS = ['none', 'hatched', 'contours', 'crazed', 'mixed'];
const HATCH_WAYS = ['along the piece', 'across the piece', 'by its tilt', 'one angle'];
const BORDERS = ['none', 'line', 'double'];
const FRAMES = ['rectangle', 'rounded', 'disc', 'ellipse', 'hexagon', 'octagon', 'diamond', 'arch'];
const MARK_AT = ['sheet', 'picture'];

// What goes on the sheet.
const LAYERS = [
  { id: 'cracks', label: 'cracks' },
  { id: 'seams', label: 'black seams' },
  { id: 'gold', label: 'gold' },
  { id: 'pieces', label: 'pieces' },
  { id: 'shadows', label: 'shadows' },
  { id: 'crazing', label: 'crazing' },
  { id: 'ground', label: 'the ground' },
  { id: 'border', label: 'border' },
  { id: 'guides', label: 'cut guides' },
];
const L_CRACK = 0, L_SEAM = 1, L_GOLD = 2, L_PIECE = 3, L_SHADOW = 4, L_CRAZE = 5, L_GROUND = 6, L_BORDER = 7, L_GUIDES = 8;

const CS             = 1000;       // Clipper units to the millimetre: micrometres
const MAX_STROKES    = 400_000;
const BUSY_STROKES   = 60_000;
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


const MAX_PIECES = 12_000;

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
  crackPen: 1,
  seamPen: 3,
  goldPen: 4,
  piecePen: 5,
  shadowPen: 5,
  crazePen: 6,
  groundPen: 6,
  borderPen: 1,
  inkMix: true,            // the preview shows inks through one another

  seed: 11,

  // how large a piece grows before it breaks
  plate: 26,               // mm — the largest pieces, about
  jitter: 45,              // % — how much one piece differs from the next
  gradient: 55,            // % — finer toward one side
  gradAngle: -30,          // ° — toward which
  sizeNoise: 50,           // % — finer and coarser in lumps
  noiseScale: 150,         // mm — the lumps
  aniso: 0,                // % — pieces drawn out along a grain, as on old wood
  anisoAngle: 90,          // °

  // blows and faults
  impacts: '-42:-30',      // where the plate was struck: across:down in % of half the picture, …
  rays: 7,                 // cracks out of a blow
  impactReach: 60,         // % of half the short side — how far the blow breaks it fine
  impactFine: 14,          // % — how fine, at the blow
  faults: 1,               // long cracks right across, made first
  faultReach: 18,          // mm — the plate crushed fine either side of a fault
  faultFine: 45,           // %

  // the cracks
  bend: 70,                // % — how squarely a crack leaves and meets the older ones
  wiggle: 40,              // %
  turn: 14,                // ° — how far a crack strays from straight across its piece
  crackStyle: 'gaps',
  crackW: 1.8,             // mm — the first cracks
  crackDecay: 72,          // % — each generation this much of the last
  crackMin: 0.35,          // mm — no crack narrower
  taper: 45,               // % — narrower toward its ends
  wobble: 35,              // % — wider and narrower along it
  drift: 0,                // mm — the pieces moved a little, as when they were glued back

  // kintsugi
  kintsugi: 'the first cracks',
  kGen: 1,                 // the first cracks — up to this generation
  kShare: 30,              // % — some cracks
  kW: 1.5,                 // mm — the gold seam
  kPool: 60,               // % — gold pooled where cracks meet

  // the pieces
  pieceFill: 'mixed',
  hatchWay: 'along the piece',
  hatchAngle: 30,          // °
  hatchGap: 0.85,          // mm — the darkest piece
  fillGap: 0.5,            // mm — a fill kept off its edge
  tone: 38,                // % — how dark, on the whole
  toneGrad: 45,            // % — darker toward one side
  stain: 45,               // % — darker in lumps
  tilt: 22,                // ° — every piece tilted a little, so the light falls on each its own way
  lightAz: -135,           // ° — where the light comes from
  crossDark: true,         // the darkest pieces cross-hatched
  contourGap: 1.3,         // mm
  contourMax: 7,
  craze: 4,                // mm — the fine crazing inside a piece
  shadows: true,
  shadowW: 1.4,            // mm — the dark edge of a piece away from the light
  shadowGap: 0.45,         // mm
  flake: 10,               // % of the pieces flaked away
  flakeScale: 110,         // mm — they go in patches this large
  grainAngle: 75,          // ° — the ground under them
  grainGap: 2.2,           // mm
  fillPct: 85,             // % of the nib from one pass to the next (solid seams)
  fillAngle: 45,           // °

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
  { label: 'A glaze struck once, mended in gold', s: {} },
  { label: 'Old varnish: fine craquelure, no blow', s: { impacts: '', faults: 0, plate: 14, crackW: 0.9, crackStyle: 'lines', kintsugi: 'none', pieceFill: 'none', shadows: false, gradient: 70, flake: 6 } },
  { label: 'Dried mud', s: { impacts: '', faults: 0, plate: 48, jitter: 60, crackW: 3.6, crackDecay: 60, crackStyle: 'black seams', kintsugi: 'none', pieceFill: 'contours', contourGap: 1.6, contourMax: 4, shadows: true, flake: 4, bend: 85 } },
  { label: 'A windscreen struck twice', s: { impacts: '-30:-35,38:42', rays: 11, impactReach: 75, impactFine: 8, faults: 0, plate: 40, crackStyle: 'lines', kintsugi: 'none', pieceFill: 'none', shadows: false, flake: 0, wiggle: 15, bend: 40 } },
  { label: 'A bowl mended with gold', s: { frame: 'disc', impacts: '18:-12', rays: 5, impactFine: 40, plate: 70, faults: 0, crackW: 1, kintsugi: 'every crack', kW: 2, drift: 0.6, pieceFill: 'hatched', flake: 0, gradient: 0, sizeNoise: 20 } },
  { label: 'Raku: crazing inside the pieces', s: { impacts: '', faults: 0, plate: 34, pieceFill: 'crazed', craze: 3, crazePen: 5, kintsugi: 'some cracks', kShare: 12, shadows: false, flake: 0 } },
  { label: 'Fresco, flaking', s: { impacts: '', faults: 2, plate: 22, flake: 32, flakeScale: 160, pieceFill: 'hatched', kintsugi: 'none' } },
  { label: 'Ice on a pond', s: { impacts: '10:25', rays: 8, impactReach: 70, impactFine: 12, faults: 2, plate: 42, crackStyle: 'lines', crackW: 1, kintsugi: 'none', pieceFill: 'none', shadows: false, flake: 0, wiggle: 70, bend: 30, sizeNoise: 70 } },
  { label: 'Old paint on wood: drawn out along the grain', s: { impacts: '', faults: 0, aniso: 75, anisoAngle: 90, plate: 30, crackW: 1.2, pieceFill: 'hatched', hatchWay: 'along the piece', kintsugi: 'none', flake: 14 } },
  { label: 'A fault across the sheet', s: { impacts: '', faults: 1, faultReach: 40, faultFine: 18, plate: 44, kintsugi: 'the first cracks', kGen: 0, pieceFill: 'contours' } },
  { label: 'Three blows, crushed fine', s: { impacts: '-50:-45,30:-10,-10:60', rays: 6, impactReach: 45, impactFine: 10, plate: 36, kintsugi: 'none', pieceFill: 'hatched', flake: 8 } },
  { label: 'Black seams and gold, no fill', s: { crackStyle: 'black seams', crackW: 2.2, pieceFill: 'none', shadows: false, flake: 0, kintsugi: 'some cracks', kShare: 20 } },
  { label: 'Salt flat: raised rims', s: { impacts: '', faults: 0, plate: 60, jitter: 30, sizeNoise: 30, bend: 90, wiggle: 20, crackW: 2.4, pieceFill: 'contours', contourGap: 1, contourMax: 3, kintsugi: 'none', shadows: true, shadowW: 2.4, flake: 0 } },
  { label: 'Engraved: hatching only, the cracks left white', s: { crackStyle: 'gaps', crackW: 1.2, pieceFill: 'hatched', hatchGap: 0.75, tone: 32, kintsugi: 'none', shadows: true, flake: 0 } },
  { label: 'Gold veins in black', s: { crackStyle: 'black seams', crackW: 1.4, pieceFill: 'none', kintsugi: 'the first cracks', kGen: 2, kW: 1.2, flake: 0, shadows: false, plate: 20 } },
];

const SCENE_KEEPS = ['paper', 'orientation', 'customUnit', 'customW', 'customH', 'margin', 'paperTone', 'paperColor', 'cropMarks', 'cropMarkAt',
  'cropMarkGap', 'inkMix', 'optimiseOrder', 'joinStrokes', 'wetSafe', 'dryTime', 'liveUpdate', 'showGuides', 'pngDpi', 'seed',
  'crackPen', 'seamPen', 'goldPen', 'piecePen', 'shadowPen', 'groundPen', 'borderPen', 'border'];
for (let i = 1; i <= SLOTS; i++) SCENE_KEEPS.push(`pen${i}Kind`, `pen${i}W`, `pen${i}Col`);

function applyScene(sc) {
  const kept = {};
  for (const k of SCENE_KEEPS) kept[k] = settings[k];
  Object.assign(settings, DEFAULTS, sc.s || {}, kept);
  if (sc.s && 'frame' in sc.s) settings.frame = sc.s.frame;
  lastScene = sc.label;
  refreshControls();
  resizeForPaper();
}

// A sheet rolled at random, within what keeps it a sheet of cracks.
function surprise() {
  const s = settings, kept = {};
  for (const k of SCENE_KEEPS) kept[k] = s[k];
  const R = Math.random, pick = l => l[Math.floor(R() * l.length)], between = (a, b) => a + (b - a) * R();
  Object.assign(s, DEFAULTS, kept);
  s.seed = Math.floor(R() * 100000);
  const n = pick([0, 0, 1, 1, 1, 2, 3]), imp = [];
  for (let i = 0; i < n; i++) imp.push(`${Math.round(between(-75, 75))}:${Math.round(between(-75, 75))}`);
  s.impacts = imp.join(',');
  s.rays = Math.round(between(4, 11));
  s.faults = pick([0, 0, 1, 2]);
  s.plate = Math.round(between(14, 60));
  s.gradient = Math.round(between(0, 80));
  s.gradAngle = Math.round(between(-180, 180));
  s.sizeNoise = Math.round(between(10, 80));
  s.aniso = R() < 0.2 ? Math.round(between(30, 80)) : 0;
  s.anisoAngle = Math.round(between(0, 180));
  s.bend = Math.round(between(30, 95));
  s.wiggle = Math.round(between(10, 70));
  s.crackStyle = pick(CRACK_STYLES);
  s.crackW = +between(0.8, 3).toFixed(1);
  s.kintsugi = pick(KINTSUGI);
  s.pieceFill = pick(PLATE_FILLS);
  s.hatchWay = pick(HATCH_WAYS);
  s.shadows = R() < 0.6;
  s.flake = R() < 0.6 ? Math.round(between(0, 30)) : 0;
  s.tone = Math.round(between(20, 55));
  s.toneGrad = Math.round(between(0, 70));
  s.lightAz = Math.round(between(-180, 180));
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
  createSpan('<kbd>click</kbd> strike the plate · <kbd>shift</kbd>+<kbd>click</kbd> take a blow back · <kbd>drag</kbd> a blow to move it · ' +
    '<kbd>wheel</kbd> the pieces · <kbd>shift</kbd>+<kbd>wheel</kbd> the cracks · <kbd>ctrl</kbd>+<kbd>wheel</kbd> zoom').parent(TOOLBAR).class('does');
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
  for (const I of IMPACTS) {
    const [x, y] = viewTo(I.x, I.y);
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, 2 * Math.PI);
    ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y);
    ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7);
    ctx.stroke();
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
// A click strikes the plate where it falls — a new blow, cracks running out of it — and
// shift-click takes the nearest blow back; a blow dragged moves, the cracks following it.
// The wheel sizes the pieces, shift-wheel the cracks; ctrl-drag and ctrl-wheel move and
// zoom the whole drawing.

function impactsParsed() {
  const out = [];
  for (const part of String(settings.impacts || '').split(',')) {
    const m = /^\s*(-?[\d.]+)\s*:\s*(-?[\d.]+)\s*$/.exec(part);
    if (m) out.push([Number(m[1]), Number(m[2])]);
  }
  return out;
}

function impactsWrite(list) {
  settings.impacts = list.map(([a, b]) => `${Math.round(a * 10) / 10}:${Math.round(b * 10) / 10}`).join(',');
  if (setters.impacts) setters.impacts(settings.impacts);
}

function nearestImpact(p, within) {
  let best = -1, bd = within;
  IMPACTS.forEach((I, i) => { const d = Math.hypot(I.x - p[0], I.y - p[1]); if (d < bd) { bd = d; best = i; } });
  return best;
}

function attachPointer() {
  const c = canvasEl();
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.button !== 1) return;
    const s = settings, p = paperPoint(e), q = viewFrom(p[0], p[1]);
    const pan = e.button === 1 || e.ctrlKey || e.metaKey;
    const grab = pan || e.shiftKey ? -1 : nearestImpact(q, 10 / VIEW.s);
    drag = { pan, grab, x: e.clientX, y: e.clientY, p, q, moved: false, vx: s.moveX, vy: s.moveY, shift: e.shiftKey };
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
    } else if (drag.grab >= 0) {
      const list = impactsParsed(), q = viewFrom(p[0], p[1]);
      if (drag.grab < list.length) { list[drag.grab] = toPct(q[0], q[1]); impactsWrite(list); }
    } else return;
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
    if (d.pan) return;
    const list = impactsParsed();
    if (d.shift) {
      const i = nearestImpact(d.q, Infinity);
      if (i >= 0 && i < list.length) list.splice(i, 1);
    } else if (inFrame(...viewTo(d.q[0], d.q[1])) > 0) list.push(toPct(d.q[0], d.q[1]));
    impactsWrite(list);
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
      s.crackW = +clamp(s.crackW * Math.exp(-delta * 0.001), 0.05, 20).toFixed(2);
      showKeys(['crackW']);
      liveUpdate();
    } else {
      s.plate = +clamp(s.plate * Math.exp(-delta * 0.0008), 3, 600).toFixed(1);
      showKeys(['plate']);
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
      case 'c': case 'C': stepOf('crackStyle', CRACK_STYLES, dir); break;
      case 'f': case 'F': stepOf('pieceFill', PLATE_FILLS, dir); break;
      case 'k': case 'K': stepOf('kintsugi', KINTSUGI, dir); break;
      case 'h': case 'H': s.shadows = !s.shadows; refreshControls(); update(); break;
      case '0': impactsWrite([]); update(); break;
      case '+': case '=': s.plate = clamp(Math.round(s.plate / 1.15), 3, 600); refreshControls(); update(); break;
      case '-': case '_': s.plate = clamp(Math.round(s.plate * 1.15), 3, 600); refreshControls(); update(); break;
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
  setVisible('gradAngle', s.gradient > 0);
  setVisible('noiseScale', s.sizeNoise > 0);
  setVisible('anisoAngle', s.aniso > 0);
  show(['rays', 'impactReach', 'impactFine'], impactsParsed().length > 0);
  show(['faultReach', 'faultFine'], s.faults > 0);
  const st = s.crackStyle;
  show(['crackDecay', 'crackMin', 'taper', 'wobble'], st !== 'lines');
  setVisible('drift', st === 'gaps');
  setVisible('seamPen', st === 'black seams');
  setVisible('fillPct', st === 'black seams');
  const k = s.kintsugi;
  setVisible('kGen', k === 'the first cracks');
  setVisible('kShare', k === 'some cracks');
  show(['kW', 'kPool', 'goldPen'], k !== 'none');
  const f = s.pieceFill, hat = f === 'hatched' || f === 'mixed';
  show(['hatchWay', 'hatchGap', 'crossDark'], hat);
  setVisible('hatchAngle', hat && s.hatchWay === 'one angle');
  show(['contourGap', 'contourMax'], f === 'contours' || f === 'mixed');
  show(['craze', 'crazePen'], f === 'crazed' || f === 'mixed');
  show(['fillGap', 'piecePen'], f !== 'none');
  show(['shadowW', 'shadowGap', 'shadowPen'], s.shadows);
  show(['flakeScale', 'grainAngle', 'grainGap', 'groundPen'], s.flake > 0);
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
  createDiv('Every crack, its wavering, the faults, the tilt of every piece, which flake. ' +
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
    '<div><kbd>click</kbd> strike the plate there · <kbd>shift</kbd>+<kbd>click</kbd> take the nearest blow back · <kbd>drag</kbd> a blow to move it · <kbd>0</kbd> no blows</div>' +
    '<div><kbd>wheel</kbd> the pieces · <kbd>shift</kbd>+<kbd>wheel</kbd> the cracks · <kbd>+</kbd><kbd>−</kbd> smaller or larger pieces</div>' +
    '<div><kbd>C</kbd> the cracks · <kbd>F</kbd> the pieces · <kbd>K</kbd> kintsugi (with <kbd>shift</kbd> back) · <kbd>H</kbd> shadows</div>' +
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
  addNote(sec, '<b>S</b> steps through them. The sheet, most pens and the seed stay as they are.');
  createButton('Roll the dice').parent(sec).mousePressed(surprise);
  addSeedField(sec);

  sec = addSection(root, 'How it breaks');
  addSlider(sec, 'Largest pieces (mm)', 'plate', 3, 600, 0.5,
    'A piece larger than this, about, breaks across its long way. The <b>wheel</b> over the sheet.');
  addSlider(sec, 'One piece unlike the next (%)', 'jitter', 0, 100, 1);
  addSlider(sec, 'Finer toward one side (%)', 'gradient', 0, 100, 1, 'At 100 the pieces on that side are a quarter the size.');
  addSlider(sec, 'Toward (°)', 'gradAngle', -180, 180, 1, '0 — the right; 90 — the bottom.');
  addSlider(sec, 'Finer and coarser in lumps (%)', 'sizeNoise', 0, 100, 1);
  addSlider(sec, 'Lumps (mm)', 'noiseScale', 10, 1000, 1);
  addSlider(sec, 'Drawn out along a grain (%)', 'aniso', 0, 95, 1, 'The pieces long one way, as old paint on wood.');
  addSlider(sec, 'Grain at (°)', 'anisoAngle', -90, 90, 1);
  addSub(sec, 'Blows and faults', 'subBlows');
  addTextField(sec, 'Struck at', 'impacts',
    'Across:down in % of half the picture from its middle, a comma between blows. A <b>click</b> on the sheet strikes it, ' +
    '<b>shift</b>+click takes the nearest blow back, a blow can be dragged.');
  addSlider(sec, 'Cracks out of a blow', 'rays', 2, 24, 1, 'Each blow a couple more or fewer, by the seed.');
  addSlider(sec, 'Broken fine to (% of half the short side)', 'impactReach', 5, 300, 1);
  addSlider(sec, 'How fine at the blow (%)', 'impactFine', 2, 100, 1);
  addSlider(sec, 'Faults', 'faults', 0, 6, 1, 'Long cracks right across the plate, the first of all.');
  addSlider(sec, 'Crushed beside a fault (mm)', 'faultReach', 1, 200, 1);
  addSlider(sec, 'How fine beside it (%)', 'faultFine', 2, 100, 1);

  sec = addSection(root, 'Cracks');
  addSelect(sec, 'Drawn as', 'crackStyle', CRACK_STYLES, resync,
    '<b>gaps</b> — every piece outlined, the crack left white between them; <b>lines</b> — one line a crack; ' +
    '<b>black seams</b> — the gaps filled with the pen. <b>C</b>.');
  addSlider(sec, 'First cracks (mm)', 'crackW', 0.05, 20, 0.05, '<b>shift</b>+wheel over the sheet.');
  addSlider(sec, 'Each generation (% of the last)', 'crackDecay', 20, 100, 1);
  addSlider(sec, 'Narrowest (mm)', 'crackMin', 0, 5, 0.05);
  addSlider(sec, 'Narrower toward the ends (%)', 'taper', 0, 100, 1);
  addSlider(sec, 'Wider and narrower along (%)', 'wobble', 0, 100, 1);
  addSlider(sec, 'Meet the older cracks square (%)', 'bend', 0, 100, 1,
    '0 — straight across a piece; 100 — leaving one crack and reaching the next at right angles, as a drying glaze does.');
  addSlider(sec, 'Wavering (%)', 'wiggle', 0, 100, 1);
  addSlider(sec, 'Stray from straight across (°)', 'turn', 0, 60, 1);
  addSlider(sec, 'Pieces moved (mm)', 'drift', 0, 5, 0.05, 'Each a little out of place, as a mended bowl.');
  addPenSelect(sec, 'Crack pen', 'crackPen');
  addPenSelect(sec, 'Seam pen', 'seamPen');
  addSlider(sec, 'Seam passes apart (% of the nib)', 'fillPct', 40, 130, 1);

  sec = addSection(root, 'Kintsugi');
  addSelect(sec, 'Mended in gold', 'kintsugi', KINTSUGI, resync,
    '<b>the first cracks</b> — the oldest generations; <b>some cracks</b> — chosen by the seed; <b>every crack</b>. ' +
    'The gold is filled with the pen. <b>K</b>.');
  addSlider(sec, 'Up to generation', 'kGen', 0, 8, 1, '0 — the faults and the cracks out of a blow only.');
  addSlider(sec, 'Some cracks (%)', 'kShare', 1, 100, 1);
  addSlider(sec, 'Gold seam (mm)', 'kW', 0.3, 8, 0.05);
  addSlider(sec, 'Pooled where cracks meet (%)', 'kPool', 0, 200, 1);
  addPenSelect(sec, 'Gold pen', 'goldPen');

  sec = addSection(root, 'Pieces');
  addSelect(sec, 'Filled', 'pieceFill', PLATE_FILLS, resync,
    '<b>hatched</b> — by how the light falls on each; <b>contours</b> — its outline again, inwards; <b>crazed</b> — cracked again, ' +
    'finely; <b>mixed</b> — all three, in patches. <b>F</b>.');
  addSelect(sec, 'Hatched', 'hatchWay', HATCH_WAYS, resync);
  addSlider(sec, 'At (°)', 'hatchAngle', -90, 90, 1);
  addSlider(sec, 'Darkest piece, lines apart (mm)', 'hatchGap', 0.3, 5, 0.05);
  addCheckbox(sec, 'The darkest cross-hatched', 'crossDark');
  addSlider(sec, 'Contours apart (mm)', 'contourGap', 0.3, 10, 0.05);
  addSlider(sec, 'Contours, at most', 'contourMax', 1, 40, 1);
  addSlider(sec, 'Crazing (mm)', 'craze', 0.8, 30, 0.1);
  addSlider(sec, 'Kept off the edge (mm)', 'fillGap', 0, 5, 0.05);
  addSub(sec, 'Light', 'subLight');
  addSlider(sec, 'Dark, on the whole (%)', 'tone', 0, 100, 1);
  addSlider(sec, 'Darker toward one side (%)', 'toneGrad', 0, 100, 1);
  addSlider(sec, 'Darker in lumps (%)', 'stain', 0, 100, 1);
  addSlider(sec, 'Pieces tilted (°)', 'tilt', 0, 60, 1);
  addSlider(sec, 'Light from (°)', 'lightAz', -180, 180, 1, '0 — the right; −90 — above; ±180 — the left. The darker side lies opposite.');
  addCheckbox(sec, 'Shadows along the edges away from the light', 'shadows', resync);
  addSlider(sec, 'Shadow (mm)', 'shadowW', 0.2, 8, 0.05);
  addSlider(sec, 'Shadow lines apart (mm)', 'shadowGap', 0.2, 3, 0.05);
  addSub(sec, 'Flaked away', 'subFlake');
  addSlider(sec, 'Pieces gone (%)', 'flake', 0, 90, 1, 'In patches; what lies under them shows.');
  addSlider(sec, 'Patches (mm)', 'flakeScale', 10, 1000, 1);
  addSlider(sec, 'The ground: grain at (°)', 'grainAngle', -90, 90, 1);
  addSlider(sec, 'Grain lines apart (mm)', 'grainGap', 0.3, 8, 0.05);
  addPenSelect(sec, 'Piece pen', 'piecePen');
  addPenSelect(sec, 'Shadow pen', 'shadowPen');
  addPenSelect(sec, 'Crazing pen', 'crazePen');
  addPenSelect(sec, 'Ground pen', 'groundPen');

  sec = addSection(root, 'Zoom');
  addSlider(sec, 'Zoom (%)', 'zoom', MIN_VIEW, 2000, 1,
    'The whole drawing enlarged, but not the pen. <b>ctrl</b>+wheel zooms about the cursor, <b>ctrl</b>+drag moves it.');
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
  addSelect(sec, 'Picture cut to', 'frame', FRAMES, resync, 'The plate that breaks: a disc is a dish.');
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
  addCheckbox(sec, 'Show the margin, the blows and the cut guides', 'showGuides', () => { drawOverlay(); syncUrl(); });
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
    statsDiv.html('<div class="warn">The margin leaves nothing to draw on.</div>');
    refreshPenList();
    return;
  }
  if (!plan || !shapes) {
    statsDiv.html(`<div class="warn">${groupNum(strokes)} strokes — past the ` +
      `${groupNum(MAX_STROKES)} limit, so nothing was ordered or drawn. Larger pieces, or less fill.</div>`);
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
  html += `<div>${groupNum(N.pieces)} pieces from ${groupNum(N.cracks)} cracks in ${N.gens + 1} generations` +
    `${N.flaked ? `, ${groupNum(N.flaked)} flaked away` : ''}</div>`;
  if (N.gold) html += `<div>${(N.gold / 1000).toFixed(2)} m of crack mended in gold</div>`;
  if (s.cropMarks && perLayer && perLayer[L_GUIDES].strokes) {
    html += `<div>${perLayer[L_GUIDES].strokes} cut guide dots round the ${s.cropMarkAt}, in the first pen</div>`;
  }
  if (N.capped) html += `<div class="warn">More than ${groupNum(MAX_PIECES)} pieces — the rest left unbroken. Larger pieces.</div>`;
  if (N.stuck > 0) html += `<div class="warn">${N.stuck} pieces too twisted to break straight across were left whole.</div>`;
  if (N.lost > 0.5) html += `<div class="warn">${N.lost.toFixed(0)} mm² of seam narrower than the nib is left out.</div>`;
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
  return `craquelure — plate=${s.plate}mm impacts=[${s.impacts}] faults=${s.faults} cracks=${s.crackStyle} ` +
    `kintsugi=${s.kintsugi} pieces=${s.pieceFill} ${s.cropMarks ? `cutguides=${s.cropMarkAt}<=${s.cropMarkGap}mm ` : ''}seed=${s.seed} ` +
    `pens=[${pens.join('; ')}] strokes=${strokes}`;
}

function fileStem() {
  const s = settings;
  const paper = s.paper === 'custom' ? `${s.customW}x${s.customH}mm` : `${s.paper}-${s.orientation}`;
  return `craquelure ${s.crackStyle} ${s.pieceFill} seed${s.seed} ${paper}`;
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
// Noise

function noise2(x, y, salt) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (i, j) => hash01(i, j, salt);
  return mix(mix(h(xi, yi), h(xi + 1, yi), u), mix(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}

function noise1(u, salt) {
  const i = Math.floor(u), f = u - i, t = f * f * (3 - 2 * f);
  return mix(hash01(i, salt, 991), hash01(i + 1, salt, 991), t);
}

////////////////////////////////////////////////////////////////////////////////////////
// Rings: a piece is a closed polygon X, Y, counter-clockwise, and C[i] is the crack its edge
// from point i to the next lies on (−1: the edge of the picture).

function ringArea(X, Y) {
  let a = 0;
  for (let i = 0, n = X.length; i < n; i++) { const j = (i + 1) % n; a += X[i] * Y[j] - X[j] * Y[i]; }
  return a / 2;
}

function inRing(X, Y, x, y) {
  let inside = false;
  for (let i = 0, n = X.length, j = n - 1; i < n; j = i++) {
    if ((Y[i] > y) !== (Y[j] > y) && x < (X[j] - X[i]) * (y - Y[i]) / (Y[j] - Y[i]) + X[i]) inside = !inside;
  }
  return inside;
}

// Area, middle, and how the area spreads (its variances along x, y and together).
function moments(X, Y) {
  let A = 0, cx = 0, cy = 0, ixx = 0, iyy = 0, ixy = 0;
  const n = X.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, xi = X[i], yi = Y[i], xj = X[j], yj = Y[j], c = xi * yj - xj * yi;
    A += c; cx += (xi + xj) * c; cy += (yi + yj) * c;
    ixx += (yi * yi + yi * yj + yj * yj) * c; iyy += (xi * xi + xi * xj + xj * xj) * c;
    ixy += (xi * yj + 2 * xi * yi + 2 * xj * yj + xj * yi) * c;
  }
  A /= 2;
  if (!(A > 1e-9)) return null;
  cx /= 6 * A; cy /= 6 * A;
  const sxx = iyy / 12 / A - cx * cx, syy = ixx / 12 / A - cy * cy, sxy = ixy / 24 / A - cx * cy;
  return { A, cx, cy, sxx, syy, sxy };
}

// The long way of a piece and its length — measured with the grain shortened, so a piece
// drawn out along the grain counts as less long and is left to grow.
function axesOf(M) {
  const s = settings, k = 1 / (1 + 4 * s.aniso / 100), g = rad(s.anisoAngle), c = Math.cos(g), sn = Math.sin(g);
  const a = c * c * M.sxx + 2 * c * sn * M.sxy + sn * sn * M.syy;
  const b = sn * sn * M.sxx - 2 * c * sn * M.sxy + c * c * M.syy;
  const d = (M.syy - M.sxx) * c * sn + M.sxy * (c * c - sn * sn);
  const a2 = a * k * k, d2 = d * k;
  const ph = 0.5 * Math.atan2(2 * d2, a2 - b);
  const h = Math.sqrt(((a2 - b) / 2) ** 2 + d2 * d2), l1 = (a2 + b) / 2 + h;
  // back to the sheet: the long way and the short way
  const ux = Math.cos(ph) / k, uy = Math.sin(ph), vx = -Math.sin(ph) / k, vy = Math.cos(ph);
  const ul = Math.hypot(ux, uy), vl = Math.hypot(vx, vy);
  const rot = (x, y) => [x * c - y * sn, x * sn + y * c];
  const [Ux, Uy] = rot(ux / ul, uy / ul), [Vx, Vy] = rot(vx / vl, vy / vl);
  const varU = Ux * Ux * M.sxx + 2 * Ux * Uy * M.sxy + Uy * Uy * M.syy;
  return { ux: Ux, uy: Uy, vx: Vx, vy: Vy, long: Math.sqrt(12 * Math.max(l1, 0)), longReal: Math.sqrt(12 * Math.max(varU, 0)), k };
}

////////////////////////////////////////////////////////////////////////////////////////
// How large a piece may grow

let PIC = { cx: 0, cy: 0, hw: 1, hh: 1, S: 1 };
let IMPACTS = [], FAULTS = [], CRACKS = [], PIECES = [];

function toPct(x, y) { return [(x - PIC.cx) / PIC.hw * 100, (y - PIC.cy) / PIC.hh * 100]; }

function distToPolyline(xs, ys, x, y) {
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

function sizeAt(x, y) {
  const s = settings;
  let f = 1;
  if (s.gradient > 0) {
    const a = rad(s.gradAngle), c = Math.cos(a), sn = Math.sin(a), e = PIC.hw * Math.abs(c) + PIC.hh * Math.abs(sn);
    const t = clamp(((x - PIC.cx) * c + (y - PIC.cy) * sn) / e, -1, 1);
    f *= Math.pow(2, -2 * s.gradient / 100 * (t + 1) / 2);
  }
  if (s.sizeNoise > 0) {
    const L = Math.max(5, s.noiseScale);
    const n = 0.65 * noise2(x / L, y / L, 7) + 0.35 * noise2(x / L * 2.2 + 9.1, y / L * 2.2 - 3.3, 8);
    f *= Math.pow(2, (n - 0.5) * 2.6 * s.sizeNoise / 100);
  }
  let near = 1;
  for (const I of IMPACTS) {
    const d = Math.hypot(x - I.x, y - I.y) / Math.max(1, s.impactReach / 100 * PIC.S);
    near = Math.min(near, mix(s.impactFine / 100, 1, sstep(0, 1, d)));
  }
  for (const F of FAULTS) {
    const d = distToPolyline(F.xs, F.ys, x, y);
    near = Math.min(near, mix(s.faultFine / 100, 1, sstep(0, Math.max(0.5, s.faultReach), d)));
  }
  return s.plate * f * near;
}

////////////////////////////////////////////////////////////////////////////////////////
// Breaking
//
// A piece breaks along a crack from one point of its edge to another. The crack runs about
// across the piece's long way, a little off its middle and a little askew; it leaves its
// edge — an older crack — square, and reaches the other square, as a Bézier whose ends
// point straight in, wavering a little on the way. If the curve would leave the piece, the
// crack goes straight instead.

function chordOf(P, qx, qy, dx, dy) {
  const X = P.X, Y = P.Y, n = X.length;
  let pos = null, neg = null, sp = Infinity, sn = -Infinity;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ex = X[j] - X[i], ey = Y[j] - Y[i];
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const wx = X[i] - qx, wy = Y[i] - qy;
    const sv = (wx * ey - wy * ex) / den, t = (wx * dy - wy * dx) / den;
    if (t < 0 || t >= 1) continue;
    if (sv > 0 && sv < sp) { sp = sv; pos = { e: i, t, x: X[i] + ex * t, y: Y[i] + ey * t }; }
    if (sv < 0 && sv > sn) { sn = sv; neg = { e: i, t, x: X[i] + ex * t, y: Y[i] + ey * t }; }
  }
  return pos && neg ? [neg, pos] : null;
}

function inwardAt(P, h) {
  const X = P.X, Y = P.Y, n = X.length, i = h.e, j = (i + 1) % n;
  let tx = X[j] - X[i], ty = Y[j] - Y[i];
  const l = Math.hypot(tx, ty) || 1;
  return [-ty / l, tx / l];
}

function crackPath(A, na, B, nb, salt) {
  const s = settings, L = Math.hypot(B.x - A.x, B.y - A.y), h = L * 0.42 * s.bend / 100;
  const p1x = A.x + na[0] * h, p1y = A.y + na[1] * h, p2x = B.x + nb[0] * h, p2y = B.y + nb[1] * h;
  const n = Math.max(3, Math.ceil(L / 0.8)), xs = [], ys = [];
  const cx = (B.x - A.x) / (L || 1), cy = (B.y - A.y) / (L || 1);
  const amp = s.wiggle / 100 * Math.min(L * 0.07, 4);
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    let x = u * u * u * A.x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * B.x;
    let y = u * u * u * A.y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * B.y;
    if (i > 0 && i < n && amp > 0) {
      const w = amp * Math.sin(Math.PI * t) * (noise1(t * L / 7, salt) - 0.5) * 2;
      x += -cy * w; y += cx * w;
    }
    xs.push(x); ys.push(y);
  }
  return [xs, ys];
}

function segsCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-14) return false;
  const wx = cx - ax, wy = cy - ay, t = (wx * sy - wy * sx) / den, u = (wx * ry - wy * rx) / den;
  return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9;
}

// The path keeps off the piece's edge but at its two ends.
function pathClear(P, xs, ys, A, B) {
  const X = P.X, Y = P.Y, n = X.length, m = xs.length;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let k = 0; k < m; k++) { x0 = Math.min(x0, xs[k]); x1 = Math.max(x1, xs[k]); y0 = Math.min(y0, ys[k]); y1 = Math.max(y1, ys[k]); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (Math.max(X[i], X[j]) < x0 || Math.min(X[i], X[j]) > x1 || Math.max(Y[i], Y[j]) < y0 || Math.min(Y[i], Y[j]) > y1) continue;
    for (let k = 0; k + 1 < m; k++) {
      if (segsCross(xs[k], ys[k], xs[k + 1], ys[k + 1], X[i], Y[i], X[j], Y[j])) return false;
    }
  }
  return inRing(X, Y, xs[m >> 1], ys[m >> 1]);
}

// The piece cut along a path from A to B (each a place on an edge, { e, t, x, y }).
function cutPiece(P, A, B, xs, ys, gen, kind, cracks) {
  const X = P.X.slice(), Y = P.Y.slice(), C = P.C.slice();
  const ins = (e, t, x, y) => {
    if (t <= 1e-9) return [e, false];
    if (t >= 1 - 1e-9) return [(e + 1) % X.length, false];
    X.splice(e + 1, 0, x); Y.splice(e + 1, 0, y); C.splice(e + 1, 0, C[e]);
    return [e + 1, true];
  };
  let [ia, sa] = ins(A.e, A.t, A.x, A.y);
  let be = B.e, bt = B.t;
  if (sa) {
    if (be > A.e) be++;
    else if (be === A.e) {
      if (bt > A.t) { be = ia; bt = (bt - A.t) / (1 - A.t); } else bt = bt / A.t;
    }
  }
  let [ib, sb] = ins(be, bt, B.x, B.y);
  if (sb && ib <= ia) ia++;
  if (ia === ib) return null;
  const id = cracks.length;
  cracks.push({ xs, ys, gen, kind });
  const n = X.length, m = xs.length;
  const walk = (from, to) => {
    const out = { X: [], Y: [], C: [], gen: gen + 1 };
    let k = from;
    for (let g = 0; g <= n; g++) {
      out.X.push(X[k]); out.Y.push(Y[k]);
      if (k === to) { out.C.push(id); break; }
      out.C.push(C[k]);
      k = (k + 1) % n;
    }
    return out;
  };
  const p1 = walk(ia, ib), p2 = walk(ib, ia);
  for (let j = m - 2; j >= 1; j--) { p1.X.push(xs[j]); p1.Y.push(ys[j]); p1.C.push(id); }
  for (let j = 1; j <= m - 2; j++) { p2.X.push(xs[j]); p2.Y.push(ys[j]); p2.C.push(id); }
  if (ringArea(p1.X, p1.Y) <= 1e-6 || ringArea(p2.X, p2.Y) <= 1e-6) { cracks.pop(); return null; }
  return [p1, p2];
}

function tryBreak(P, M, rnd, cracks, salt) {
  const s = settings, ax = axesOf(M);
  for (let tries = 0; tries < 4; tries++) {
    const off = (rnd() - 0.5) * 0.5 * ax.longReal * 0.5;
    const qx = M.cx + ax.ux * off, qy = M.cy + ax.uy * off;
    if (!inRing(P.X, P.Y, qx, qy)) continue;
    const a = rad((rnd() - 0.5) * 2 * s.turn), c = Math.cos(a), sn = Math.sin(a);
    const dx = ax.vx * c - ax.vy * sn, dy = ax.vx * sn + ax.vy * c;
    const ch = chordOf(P, qx, qy, dx, dy);
    if (!ch) continue;
    const [A, B] = ch;
    if (Math.hypot(B.x - A.x, B.y - A.y) < 0.05) continue;
    let [xs, ys] = crackPath(A, inwardAt(P, A), B, inwardAt(P, B), salt + tries * 7919);
    if (!pathClear(P, xs, ys, A, B)) { xs = [A.x, B.x]; ys = [A.y, B.y]; }
    const r = cutPiece(P, A, B, xs, ys, P.gen, 'crack', cracks);
    if (r) return r;
  }
  return null;
}

// A ray out of a point, wavering, until it meets the piece's edge.
function traceRay(P, x, y, ang, salt, skip) {
  const s = settings, X = P.X, Y = P.Y, n = X.length, step = 1.2, xs = [x], ys = [y];
  let a = ang;
  for (let k = 0; k < 6000; k++) {
    a += (noise1(k * 0.11, salt) - 0.5) * 0.1 * s.wiggle / 50;
    const nx = x + Math.cos(a) * step, ny = y + Math.sin(a) * step;
    let best = null, bs = Infinity;
    for (let i = 0; i < n; i++) {
      if (k < 3 && skip >= 0 && (i === skip || (i + 1) % n === skip)) continue;
      const j = (i + 1) % n, ex = X[j] - X[i], ey = Y[j] - Y[i], rx = nx - x, ry = ny - y;
      const den = rx * ey - ry * ex;
      if (Math.abs(den) < 1e-14) continue;
      const wx = X[i] - x, wy = Y[i] - y, sv = (wx * ey - wy * ex) / den, t = (wx * ry - wy * rx) / den;
      if (sv <= 1e-9 || sv > 1 || t < 0 || t >= 1) continue;
      if (sv < bs) { bs = sv; best = { e: i, t, x: X[i] + ex * t, y: Y[i] + ey * t }; }
    }
    if (best) { xs.push(best.x); ys.push(best.y); return { xs, ys, hit: best }; }
    xs.push(nx); ys.push(ny);
    x = nx; y = ny;
  }
  return null;
}

// A crack right through a point inside a piece: two rays, one each way.
function crackThrough(pieces, x, y, a1, a2, kind, salt) {
  const i = pieces.findIndex(P => inRing(P.X, P.Y, x, y));
  if (i < 0) return null;
  const P = pieces[i], r1 = traceRay(P, x, y, a1, salt, -1), r2 = traceRay(P, x, y, a2, salt + 1, -1);
  if (!r1 || !r2) return null;
  const xs = r2.xs.slice().reverse().concat(r1.xs.slice(1)), ys = r2.ys.slice().reverse().concat(r1.ys.slice(1));
  const r = cutPiece(P, r2.hit, r1.hit, xs, ys, 0, kind, CRACKS);
  if (!r) return null;
  pieces.splice(i, 1, r[0], r[1]);
  return CRACKS[CRACKS.length - 1];
}

// A crack out of a point that is already a corner of the pieces.
function crackFrom(pieces, x, y, a, salt) {
  for (let i = 0; i < pieces.length; i++) {
    const P = pieces[i];
    let vi = -1;
    for (let k = 0; k < P.X.length; k++) if (Math.abs(P.X[k] - x) < 1e-7 && Math.abs(P.Y[k] - y) < 1e-7) { vi = k; break; }
    if (vi < 0 || !inRing(P.X, P.Y, x + Math.cos(a) * 0.6, y + Math.sin(a) * 0.6)) continue;
    const r1 = traceRay(P, x, y, a, salt, vi);
    if (!r1) return null;
    const r = cutPiece(P, { e: vi, t: 0, x, y }, r1.hit, r1.xs, r1.ys, 0, 'blow', CRACKS);
    if (!r) return null;
    pieces.splice(i, 1, r[0], r[1]);
    return true;
  }
  return null;
}

// The picture's own outline, on the drawing, counter-clockwise.
function plateRing() {
  let pts;
  if (settings.frame === 'rectangle') pts = [[area.x0, area.y0], [area.x1, area.y0], [area.x1, area.y1], [area.x0, area.y1]];
  else {
    const o = frameOutline(0);
    o.pop();
    const xs = o.map(p => p[0]), ys = o.map(p => p[1]), m = simplify(xs, ys, xs.length, 0.01);
    pts = [];
    for (let i = 0; i < m; i++) pts.push([xs[i], ys[i]]);
  }
  const X = [], Y = [];
  for (const [x, y] of pts) { const q = viewFrom(x, y); X.push(q[0]); Y.push(q[1]); }
  if (ringArea(X, Y) < 0) { X.reverse(); Y.reverse(); }
  return { X, Y, C: X.map(() => -1), gen: 0 };
}

function breakPlate() {
  const s = settings, rnd = rng(17);
  CRACKS = []; FAULTS = []; IMPACTS = [];
  let pieces = [plateRing()];
  // faults first, right across
  for (let f = 0; f < s.faults; f++) {
    const x = PIC.cx + (rnd() - 0.5) * 1.3 * PIC.hw, y = PIC.cy + (rnd() - 0.5) * 1.3 * PIC.hh, a = rnd() * Math.PI;
    const cr = crackThrough(pieces, x, y, a, a + Math.PI, 'fault', 300 + f * 17);
    if (cr) FAULTS.push(cr);
  }
  // then the blows: rays out of every one
  impactsParsed().forEach(([px, py], b) => {
    const x = PIC.cx + px / 100 * PIC.hw, y = PIC.cy + py / 100 * PIC.hh;
    if (!pieces.some(P => inRing(P.X, P.Y, x, y))) return;
    IMPACTS.push({ x, y });
    const r = rng(500 + b * 31);
    const k = Math.max(2, Math.round(s.rays + (r() - 0.5) * 4)), a0 = r() * 2 * Math.PI, angs = [];
    for (let i = 0; i < k; i++) angs.push(a0 + 2 * Math.PI * (i + (r() - 0.5) * 0.6) / k);
    // the two most nearly opposite rays make the first crack through the blow
    let best = 1, bi = 1;
    for (let i = 1; i < k; i++) { const d = Math.abs(Math.cos((angs[i] - angs[0]) / 2)); if (d < best) { best = d; bi = i; } }
    if (!crackThrough(pieces, x, y, angs[0], angs[bi], 'blow', 600 + b * 13)) return;
    for (let i = 1; i < k; i++) if (i !== bi) crackFrom(pieces, x, y, angs[i], 700 + b * 13 + i);
  });
  // then every piece too large breaks, the largest generations first
  const done = [], queue = pieces.map(P => { P.gen = Math.max(P.gen, CRACKS.length ? 1 : 0); return P; });
  let head = 0, stuck = 0;
  while (head < queue.length) {
    const P = queue[head++];
    if (done.length + queue.length - head >= MAX_PIECES) { NOTES.capped = true; done.push(P); continue; }
    const M = moments(P.X, P.Y);
    if (!M) continue;
    const ax = axesOf(M), size = Math.max(Math.sqrt(M.A * ax.k), ax.long / 1.7);
    const want = sizeAt(M.cx, M.cy) * (1 + s.jitter / 100 * (hash01(head, queue.length, 41) - 0.5) * 1.4);
    if (size <= want || size < 0.6) { done.push(P); continue; }
    const r = tryBreak(P, M, rnd, CRACKS, 1000 + head);
    if (r) queue.push(r[0], r[1]); else { stuck++; done.push(P); }
  }
  NOTES.stuck = stuck;
  PIECES = done;
}

////////////////////////////////////////////////////////////////////////////////////////
// Drawing it
//
// Everything is carried onto the sheet first (the view is only a scale and a shift), so the
// pen's own widths need no care. A crack's gap is a band round it, as wide as its generation
// asks, narrowing to its ends and wavering along; a piece is its polygon less the bands of
// the cracks along its edges.

function onSheet() {
  const k = VIEW.s;
  for (const P of PIECES) for (let i = 0; i < P.X.length; i++) { const q = viewTo(P.X[i], P.Y[i]); P.X[i] = q[0]; P.Y[i] = q[1]; }
  for (const c of CRACKS) for (let i = 0; i < c.xs.length; i++) { const q = viewTo(c.xs[i], c.ys[i]); c.xs[i] = q[0]; c.ys[i] = q[1]; }
  for (const I of IMPACTS) { const q = viewTo(I.x, I.y); I.sx = q[0]; I.sy = q[1]; }
  return k;
}

function crackWidth(gen) {
  const s = settings;
  return Math.max(s.crackMin, s.crackW * Math.pow(s.crackDecay / 100, gen));
}

// Half the width of a crack at every point of it, and which way is across.
function halfWidths(c, w, taper, wob, salt, least) {
  const xs = c.xs, ys = c.ys, n = xs.length, U = [0], h = [], nx = [], ny = [];
  for (let i = 1; i < n; i++) U.push(U[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
  const L = U[n - 1] || 1;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let tx = xs[b] - xs[a], ty = ys[b] - ys[a];
    const tl = Math.hypot(tx, ty) || 1;
    nx.push(-ty / tl); ny.push(tx / tl);
    const t = U[i] / L;
    h.push(Math.max(least || 0, w / 2 * (1 - taper * (1 - Math.sin(Math.PI * t))) * (1 + wob * (noise1(U[i] / 6, salt) - 0.5) * 1.2)));
  }
  return { U, h, nx, ny };
}

function bandOf(c, w, taper, wob, salt, least) {
  const xs = c.xs, ys = c.ys, n = xs.length;
  if (n < 2 || !(w > 0.005)) return [];
  const H = halfWidths(c, w, taper, wob, salt, least), left = [], right = [];
  for (let i = 0; i < n; i++) {
    left.push(P(xs[i] + H.nx[i] * H.h[i], ys[i] + H.ny[i] * H.h[i]));
    right.push(P(xs[i] - H.nx[i] * H.h[i], ys[i] - H.ny[i] * H.h[i]));
  }
  // in short lengths, so a piece is cut only by the bits of a long crack that lie near it
  const out = [], K = 24;
  for (let a = 0; a < n - 1; a += K) {
    const b = Math.min(n - 1, a + K);
    out.push(normalise(left.slice(a, b + 1).concat(right.slice(a, b + 1).reverse())));
  }
  return out;
}

// A crack filled with the pen along its length: lines at so many fractions of its half
// width, the outermost half a nib in from its edge, no two further apart than a pass.
function fillAlong(c, w, taper, wob, salt, pen, keep) {
  const nib = penW(pen), pitch = Math.max(0.02, settings.fillPct / 100 * nib);
  const H = halfWidths(c, w, taper, wob, salt, nib * 0.5), n = c.xs.length;
  let hm = 0;
  for (const v of H.h) hm = Math.max(hm, v);
  const m = Math.max(0, Math.ceil(2 * (hm - nib / 2) / pitch));
  for (let j = 0; j <= m; j++) {
    const f = m ? -1 + 2 * j / m : 0, xs = [], ys = [];
    for (let i = 0; i < n; i++) {
      const d = f * Math.max(0, H.h[i] - nib / 2);
      xs.push(c.xs[i] + H.nx[i] * d); ys.push(c.ys[i] + H.ny[i] * d);
    }
    for (const [x, y] of keep(xs, ys)) emit(x, y, x.length);
  }
}

function boxOfP(p) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of p) { if (q.X < x0) x0 = q.X; if (q.X > x1) x1 = q.X; if (q.Y < y0) y0 = q.Y; if (q.Y > y1) y1 = q.Y; }
  return [x0, y0, x1, y1];
}

function pathOf(X, Y) { const p = []; for (let i = 0; i < X.length; i++) p.push(P(X[i], Y[i])); return p; }

function emitRing(p) {
  const n = p.length;
  if (n < 3) return;
  const xs = new Array(n + 1), ys = new Array(n + 1);
  for (let i = 0; i < n; i++) { xs[i] = p[i].X / CS; ys[i] = p[i].Y / CS; }
  xs[n] = xs[0]; ys[n] = ys[0];
  emit(xs, ys, n + 1);
}

// Lines cut to a ring (any shape): every piece of a segment between two crossings of the
// ring is kept if its middle is inside.
function clipToRing(xs, ys, RX, RY) {
  const out = [], n = RX.length;
  let cur = null;
  const flush = () => { if (cur && cur[0].length >= 2) out.push(cur); cur = null; };
  for (let i = 0; i + 1 < xs.length; i++) {
    const ax = xs[i], ay = ys[i], dx = xs[i + 1] - ax, dy = ys[i + 1] - ay;
    const ts = [0, 1];
    for (let e = 0; e < n; e++) {
      const f = (e + 1) % n, ex = RX[f] - RX[e], ey = RY[f] - RY[e], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-14) continue;
      const wx = RX[e] - ax, wy = RY[e] - ay, t = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
      if (t > 0 && t < 1 && u >= 0 && u < 1) ts.push(t);
    }
    ts.sort((p, q) => p - q);
    for (let k = 0; k + 1 < ts.length; k++) {
      const t0 = ts[k], t1 = ts[k + 1];
      if (t1 - t0 < 1e-9) continue;
      const tm = (t0 + t1) / 2;
      if (inRing(RX, RY, ax + dx * tm, ay + dy * tm)) {
        if (cur && t0 === ts[0] && k === 0) { cur[0].push(ax + dx * t1); cur[1].push(ay + dy * t1); }
        else { flush(); cur = [[ax + dx * t0, ax + dx * t1], [ay + dy * t0, ay + dy * t1]]; }
        if (t1 < 1) flush();
      } else flush();
    }
  }
  flush();
  return out;
}

function hatchIn(paths, nib, gap, ang) {
  const inner = offset(paths, -nib / 2);
  if (inner.length) scanFill(inner, Math.max(nib * 0.9, gap), ang, true);
}

function drawPieces(coarse) {
  const s = settings, style = s.crackStyle;
  const crackPen = penIdx(s.crackPen), nibC = penW(crackPen);
  const k = VIEW.s;

  // which cracks are mended in gold
  const goldOf = c => s.kintsugi === 'every crack' || (s.kintsugi === 'the first cracks' && c.gen <= s.kGen) ||
    (s.kintsugi === 'some cracks' && hash01(c.xs.length, Math.round(c.xs[0] * 100), 61) * 100 < s.kShare);
  const golden = CRACKS.map(c => s.kintsugi !== 'none' && goldOf(c));
  // a black seam is never narrower than its pen can fill
  const least = style === 'black seams' ? penW(penIdx(s.seamPen)) * 0.6 : 0;
  const bands = style === 'lines' ? CRACKS.map(() => []) :
    CRACKS.map((c, i) => bandOf(c, crackWidth(c.gen) * k, s.taper / 100, s.wobble / 100, 1500 + i, least));
  // which pieces flaked away: the patchiest places first, until so much of the area is gone
  const flaked = new Uint8Array(PIECES.length);
  if (s.flake > 0) {
    const L = Math.max(5, s.flakeScale), areas = [];
    let total = 0;
    const score = PIECES.map((Pc, i) => {
      const M = moments(Pc.X, Pc.Y);
      areas.push(M ? M.A : 0); total += M ? M.A : 0;
      if (!M) return -1;
      const [x, y] = viewFrom(M.cx, M.cy);
      return noise2(x / L + 40, y / L - 12, 71) * 0.8 + 0.2 * hash01(i, 3, 72);
    });
    const order = score.map((v, i) => i).sort((p, q) => score[q] - score[p]);
    let gone = 0;
    for (const j of order) { if (gone + areas[j] / 2 > total * s.flake / 100) break; flaked[j] = 1; gone += areas[j]; }
  }
  const flakedRings = [], flakedXY = [];
  PIECES.forEach((Pc, i) => { if (flaked[i]) { flakedRings.push(pathOf(Pc.X, Pc.Y)); flakedXY.push({ X: Pc.X, Y: Pc.Y, b: boxOfP(flakedRings[flakedRings.length - 1]) }); } });
  const [FX, FY] = ringXY(), rectFrame = s.frame === 'rectangle';
  // a line along a crack kept inside the picture and off the flaked pieces
  const keep = (xs, ys) => {
    const out = [];
    let cx = null, cy = null;
    const flush = () => { if (cx && cx.length >= 2) out.push([cx, cy]); cx = cy = null; };
    for (let i = 0; i + 1 < xs.length; i++) {
      const mx = (xs[i] + xs[i + 1]) / 2, my = (ys[i] + ys[i + 1]) / 2, X = mx * CS, Y = my * CS;
      let ok = rectFrame || inRing(FX, FY, mx, my);
      if (ok) for (const f of flakedXY) if (X >= f.b[0] && X <= f.b[2] && Y >= f.b[1] && Y <= f.b[3] && inRing(f.X, f.Y, mx, my)) { ok = false; break; }
      if (!ok) { flush(); continue; }
      if (!cx) { cx = [xs[i]]; cy = [ys[i]]; }
      cx.push(xs[i + 1]); cy.push(ys[i + 1]);
    }
    flush();
    return out;
  };
  let gold = [];
  const goldBits = [];
  const bandBits = bands.map(b => b.map(p => ({ p, b: boxOfP(p) })));
  const boxOf = boxOfP;
  if (s.kintsugi !== 'none') {
    const parts = [];
    CRACKS.forEach((c, i) => {
      if (!golden[i]) return;
      for (const p of bandOf(c, s.kW * k, 0.2, 0.6, 2500 + i, penW(penIdx(s.goldPen)) * 0.62)) parts.push(p);
      NOTES.gold += c.xs.reduce((a, x, j) => j ? a + Math.hypot(x - c.xs[j - 1], c.ys[j] - c.ys[j - 1]) : 0, 0);
      if (s.kPool > 0) {
        for (const e of [0, c.xs.length - 1]) {
          if (inFrame(c.xs[e], c.ys[e]) < 0.5) continue;
          const r = s.kW * k * 0.5 * (1 + s.kPool / 100 * (0.4 + hash01(i, e, 62)));
          const cp = circlePath(c.xs[e], c.ys[e], r);
          cp.pool = true;
          parts.push(cp);
        }
      }
    });
    for (const p of parts) goldBits.push({ p, b: boxOf(p) });
    // the gold: along every mended crack, and a pool where it meets another
    PEN = penIdx(s.goldPen); LAY = L_GOLD;
    CRACKS.forEach((c, i) => { if (golden[i]) fillAlong(c, s.kW * k, 0.2, 0.6, 2500 + i, PEN, keep); });
    const pools = [];
    for (const p of parts) if (p.pool) pools.push(p);
    if (pools.length) inkShapes(diff(union(pools), flakedRings), PEN, L_GOLD, 'solid', coarse);
  }

  // the cracks themselves
  if (style === 'lines') {
    PEN = crackPen; LAY = L_CRACK;
    CRACKS.forEach((c, i) => { if (!golden[i]) emit(c.xs.slice(), c.ys.slice(), c.xs.length); });
  } else if (style === 'black seams') {
    PEN = penIdx(s.seamPen); LAY = L_SEAM;
    CRACKS.forEach((c, i) => { if (!golden[i]) fillAlong(c, crackWidth(c.gen) * k, s.taper / 100, s.wobble / 100, 1500 + i, PEN, keep); });
  }

  const piecePen = penIdx(s.piecePen), nibP = penW(piecePen), shadowPen = penIdx(s.shadowPen), nibS = penW(shadowPen);
  const crazePen = penIdx(s.crazePen), groundPen = penIdx(s.groundPen);
  const az = rad(s.lightAz), el = rad(40), Lx = Math.cos(el) * Math.cos(az), Ly = Math.cos(el) * Math.sin(az), Lz = Math.sin(el);
  const ga = rad(s.gradAngle + 180);
  let pieces = 0;
  PIECES.forEach((Pc, pi) => {
    const M = moments(Pc.X, Pc.Y);
    if (!M) return;
    pieces++;
    const ring = [pathOf(Pc.X, Pc.Y)];
    if (flaked[pi]) {
      NOTES.flaked++;
      if (!coarse) groundLines(Pc, groundPen);
      return;
    }
    // the piece less its gaps (and the gold)
    let shape = ring;
    const cut = [];
    const [x0, y0, x1, y1] = boxOf(ring[0]);
    if (style !== 'lines') {
      for (const id of new Set(Pc.C)) if (id >= 0) for (const g of bandBits[id]) if (g.b[0] <= x1 && g.b[2] >= x0 && g.b[1] <= y1 && g.b[3] >= y0) cut.push(g.p);
    }
    if (goldBits.length) {
      for (const g of goldBits) if (g.b[0] <= x1 && g.b[2] >= x0 && g.b[1] <= y1 && g.b[3] >= y0) cut.push(g.p);
    }
    if (cut.length) shape = diff(ring, cut);
    if (!shape.length) return;
    if (style === 'gaps' && s.drift > 0) {
      const r = rng(9000 + pi), a = (r() - 0.5) * s.drift / 25, dx = (r() - 0.5) * s.drift * k, dy = (r() - 0.5) * s.drift * k;
      const c = Math.cos(a), sn = Math.sin(a), mx = M.cx, my = M.cy;
      shape = mapPaths(shape, (x, y) => [mx + (x - mx) * c - (y - my) * sn + dx, my + (x - mx) * sn + (y - my) * c + dy]);
    }
    if (style === 'gaps') {
      PEN = crackPen; LAY = L_CRACK;
      for (const p of offset(shape, -nibC / 2)) emitRing(p);
    }
    if (coarse) return;
    const edge = (style === 'gaps' ? nibC : style === 'lines' ? nibC / 2 : 0) + s.fillGap;
    const inner = edge > 0 ? offset(shape, -edge) : shape;
    if (!inner.length) return;

    // how dark: the sheet's light, a stain, and the piece's own tilt
    const r = rng(7000 + pi);
    const tl = rad(s.tilt * (0.3 + 0.7 * r())), tz = r() * 2 * Math.PI;
    const Nx = Math.sin(tl) * Math.cos(tz), Ny = Math.sin(tl) * Math.sin(tz), Nz = Math.cos(tl);
    const e = PIC.hw * Math.abs(Math.cos(ga)) + PIC.hh * Math.abs(Math.sin(ga));
    const [dxp, dyp] = viewFrom(M.cx, M.cy);
    const side = clamp(((dxp - PIC.cx) * Math.cos(ga) + (dyp - PIC.cy) * Math.sin(ga)) / e, -1, 1);
    let tone = s.tone / 100 + s.toneGrad / 100 * 0.45 * side + s.stain / 100 * (noise2(dxp / 130 + 31, dyp / 130 - 7, 81) - 0.5) * 1.2;
    tone += (Lz - (Nx * Lx + Ny * Ly + Nz * Lz)) * 1.3;
    tone = clamp(tone, 0, 1);

    if (s.shadows) {
      const w = s.shadowW * k, u = [Math.cos(az), Math.sin(az)];
      // the dark edge: rings round the strip, so its lines run along the edge
      let cur = offset(diff(inner, movePaths(inner, u[0] * w, u[1] * w)), -nibS / 2);
      PEN = shadowPen; LAY = L_SHADOW;
      for (let j = 0; j < 30 && cur.length; j++) {
        for (const p of cur) if (Math.abs(ClipperLib.Clipper.Area(p)) > 0.02 * CS * CS) emitRing(p);
        cur = offset(cur, -Math.max(nibS * 0.9, s.shadowGap));
      }
    }

    let fill = s.pieceFill;
    if (fill === 'mixed') {
      const m = noise2(dxp / 170 + 50, dyp / 170 + 11, 55);
      fill = m < 0.4 ? 'contours' : m < 0.66 ? 'hatched' : 'crazed';
    }
    const ax = axesOf(M);
    if (fill === 'hatched') {
      if (tone < 0.07) return;
      const gap = s.hatchGap / tone;
      let ang = s.hatchWay === 'one angle' ? s.hatchAngle
        : s.hatchWay === 'by its tilt' ? tz * 180 / Math.PI + 90
        : Math.atan2(ax.uy, ax.ux) * 180 / Math.PI + (s.hatchWay === 'across the piece' ? 90 : 0);
      ang += (r() - 0.5) * 12;
      PEN = piecePen; LAY = L_PIECE;
      hatchIn(inner, nibP, gap, ang);
      if (s.crossDark && tone > 0.62) hatchIn(inner, nibP, gap * 1.3, ang + 90);
    } else if (fill === 'contours') {
      const n = Math.max(1, Math.round(s.contourMax * clamp(tone * 1.5 + 0.1, 0.1, 1)));
      let cur = inner;
      PEN = piecePen; LAY = L_PIECE;
      for (let j = 0; j < n && cur.length; j++) {
        for (const p of offset(cur, -nibP / 2)) emitRing(p);
        cur = offset(cur, -Math.max(nibP, s.contourGap) * k);
      }
    } else if (fill === 'crazed') {
      PEN = crazePen; LAY = L_CRAZE;
      for (const p of inner) crazeIn(p, pi);
    }
  });
  NOTES.pieces = pieces;
}

function ringXY() {
  const R = plateRing(), X = [], Y = [];
  for (let i = 0; i < R.X.length; i++) { const q = viewTo(R.X[i], R.Y[i]); X.push(q[0]); Y.push(q[1]); }
  return [X, Y];
}

// Fine crazing inside a piece: it is broken again, small, and the cracks drawn as lines.
function crazeIn(path, pi) {
  const s = settings;
  const X = path.map(q => q.X / CS), Y = path.map(q => q.Y / CS);
  if (ringArea(X, Y) < 0) { X.reverse(); Y.reverse(); }
  const rnd = rng(30000 + pi), cracks = [], queue = [{ X, Y, C: X.map(() => -1), gen: 0 }];
  const want = s.craze * VIEW.s;
  let head = 0;
  while (head < queue.length && queue.length < 600) {
    const P = queue[head++], M = moments(P.X, P.Y);
    if (!M) continue;
    const ax = axesOf(M), size = Math.max(Math.sqrt(M.A), ax.long / 1.7);
    if (size <= want * (0.75 + 0.5 * rnd())) continue;
    const r = tryBreak(P, M, rnd, cracks, 40000 + head);
    if (r) queue.push(r[0], r[1]);
  }
  for (const c of cracks) emit(c.xs.slice(), c.ys.slice(), c.xs.length);
}

// What shows where a piece has flaked: the grain of the ground, wavering lines.
function groundLines(Pc, pen) {
  const s = settings, a = rad(s.grainAngle), c = Math.cos(a), sn = Math.sin(a), g = Math.max(penW(pen), s.grainGap * VIEW.s);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < Pc.X.length; i++) {
    const u = Pc.X[i] * c + Pc.Y[i] * sn, v = -Pc.X[i] * sn + Pc.Y[i] * c;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  PEN = pen; LAY = L_GROUND;
  for (let j = Math.ceil(v0 / g); j * g <= v1; j++) {
    const xs = [], ys = [];
    for (let u = Math.floor(u0 / 1.5) * 1.5; u <= u1 + 1.5; u += 1.5) {
      const v = j * g + g * 0.9 * (noise1(u / 11, j) - 0.5) * 2 + g * 0.4 * (noise1(u / 3.1, j + 5000) - 0.5);
      xs.push(u * c - v * sn); ys.push(u * sn + v * c);
    }
    for (const [x, y] of clipToRing(xs, ys, Pc.X, Pc.Y)) emit(x, y, x.length);
  }
}

////////////////////////////////////////////////////////////////////////////////////////
// Everything, in order

let VIEW = { s: 1, cx: 0, cy: 0, dx: 0, dy: 0 };

function viewTo(x, y) { return [VIEW.cx + (x - VIEW.cx) * VIEW.s + VIEW.dx, VIEW.cy + (y - VIEW.cy) * VIEW.s + VIEW.dy]; }
function viewFrom(x, y) { return [VIEW.cx + (x - VIEW.cx - VIEW.dx) / VIEW.s, VIEW.cy + (y - VIEW.cy - VIEW.dy) / VIEW.s]; }

function buildShapes() {
  area = drawArea();
  NOTES = { pieces: 0, cracks: 0, gens: 0, flaked: 0, gold: 0, stuck: 0, lost: 0, capped: false };
  if (area.w < 2 || area.h < 2) return null;
  const s = settings, coarse = !!drag || busy;
  FR.cx = (area.x0 + area.x1) / 2; FR.cy = (area.y0 + area.y1) / 2;
  FR.hw = area.w / 2; FR.hh = area.h / 2; FR.S = Math.min(FR.hw, FR.hh);
  AREAS = [];
  for (let i = 0; i < SLOTS; i++) AREAS.push(penArea(i));
  SINK = makeSink();
  SEED_MIX = Math.imul((s.seed | 0) + 1, 0x2c1b3c6d);
  VIEW = { s: s.zoom / 100, cx: FR.cx, cy: FR.cy, dx: s.moveX, dy: s.moveY };
  const [pcx, pcy] = viewFrom(FR.cx, FR.cy);
  PIC = { cx: pcx, cy: pcy, hw: FR.hw / VIEW.s, hh: FR.hh / VIEW.s, S: FR.S / VIEW.s };

  breakPlate();
  NOTES.cracks = CRACKS.length;
  NOTES.gens = CRACKS.reduce((m, c) => Math.max(m, c.gen), 0);
  onSheet();
  drawPieces(coarse);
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
  try { return new Set(JSON.parse(localStorage.getItem('p5js30-folded') || '[]')); }
  catch (e) { return new Set(); }
}

function saveFolded(set) {
  try { localStorage.setItem('p5js30-folded', JSON.stringify([...set])); } catch (e) { /* no storage */ }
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
