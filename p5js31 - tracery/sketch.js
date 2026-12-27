////////////////////////////////////////////////////////////////////////////////////////
// Tracery — any shape filled with interlocking ornament that never overlaps
//
// After "Filling Arbitrary Shapes with Non-Overlapping Procedural Floral Patterns" by
// Lingdong Huang (MIT Media Lab, Future Sketches). There the ornament is flowers and
// leaves; here it is geometry: compass stars, whirls, dartboards, string figures, facets.
//
// Points are spread evenly over the shape (Mitchell's best candidate), some of them heavy.
// Their Voronoi cells — a power diagram, so a heavy point has a larger cell — are cut to
// the shape. The corners of the cells are spaced more evenly by a Voronoi diagram of their
// own. Lines then walk along the edges of the cells, always the least abrupt way on, and
// branch until every corner is reached: a forest that crosses neither itself nor a cell. A
// line that ends gives the cell at its end a rosette or a bud; the other cells become
// blades that stand on the line beside them. Each figure is made inside its own cell, less
// the lines round it, so nothing overlaps.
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

const SHAPES = ['whole picture', 'letters', 'ring', 'star', 'cross', 'triangle', 'stripes', 'checkers'];
const SIDES = ['inside', 'outside', 'both'];
const LAYOUTS = ['scattered', 'hexagons', 'squares', 'rings', 'spiral'];
const CURVES = ['hobby', 'natural cubic', 'catmull-rom', 'rounded', 'chamfered', 'straight'];
const VINE_STYLES = ['solid', 'line', 'double', 'ladder', 'braid', 'beads', 'none'];
const STARTS = ['the rosettes', 'the middle', 'the bottom', 'the edge', 'anywhere'];
const BRANCHES = ['the newest line', 'the oldest line', 'any line'];
const ROSETTES = ['compass', 'whirl', 'dartboard', 'strings', 'sunburst', 'kites', 'rings', 'nested'];
const BLADES = ['facets', 'chevrons', 'fan', 'arcs', 'steps', 'whirl', 'strings', 'nested', 'solid'];
const BUDS = ['rings', 'whirl', 'compass', 'kites', 'nested', 'disc', 'strings', 'sunburst', 'dartboard', 'solid'];
const RESTS = ['disc', 'nested', 'solid', 'hatched', 'none'];
const ROSETTE_OPTS = ['mixed', ...ROSETTES, 'none'];
const BLADE_OPTS = ['mixed', ...BLADES, 'none'];
const BUD_OPTS = ['mixed', ...BUDS, 'none'];
const BLADE_SHAPES = ['the whole cell', 'kite', 'triangle', 'mixed'];
const OUTSIDES = ['the same', 'lines only'];
const BORDERS = ['none', 'line', 'double'];
const FRAMES = ['rectangle', 'rounded', 'disc', 'ellipse', 'hexagon', 'octagon', 'diamond', 'arch'];
const MARK_AT = ['sheet', 'picture'];

// What goes on the sheet.
const LAYERS = [
  { id: 'lines', label: 'lines' },
  { id: 'rosettes', label: 'rosettes' },
  { id: 'buds', label: 'buds' },
  { id: 'blades', label: 'blades' },
  { id: 'rest', label: 'the rest' },
  { id: 'shape', label: 'outline of the shape' },
  { id: 'border', label: 'border' },
  { id: 'guides', label: 'cut guides' },
];
const L_VINE = 0, L_ROSE = 1, L_BUD = 2, L_BLADE = 3, L_REST = 4, L_SHAPE = 5, L_BORDER = 6, L_GUIDES = 7;

const CS             = 1000;       // Clipper units to the millimetre: micrometres
const MAX_STROKES    = 400_000;
const BUSY_STROKES   = 60_000;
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
const MAX_CELLS      = 6000;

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
  vinePen: 1,
  rosePen: 2,
  budPen: 2,
  bladePen: 1,
  restPen: 1,
  shapePen: 1,
  outPen: 5,
  borderPen: 1,
  inkMix: true,            // the preview shows inks through one another

  seed: 7,

  // the shape that is filled
  shape: 'whole picture',
  shapeSide: 'inside',
  shapeText: 'ORNA|MENT',
  shapeWeight: 1.7,        // letters: how thick, in sixths of their height
  shapeSize: 92,           // % of the picture
  shapeTurn: 0,            // °
  shapeCount: 6,           // points of the star, stripes, checkers across
  outScale: 100,           // % — the cells outside the shape, of those inside
  outFill: 'the same',
  outOnePen: false,        // everything outside in one pen
  edgeGap: 1.6,            // mm — kept clear on either side of the shape's edge
  shapeLine: false,

  // the cells
  layout: 'scattered',
  cell: 21,                // mm — from one point to the next, about
  gradient: 0,             // % — finer toward one side
  gradAngle: 90,           // °
  sizeNoise: 25,           // % — finer and coarser in lumps
  noiseScale: 130,         // mm
  jitter: 12,              // % — points moved off a regular layout
  heavy: 9,                // % of the points are heavy
  heavyScale: 2.1,         // × — how much larger their cells
  anchors: '',             // heavy points put by hand: across:down in % of half the picture, …
  even: 2,                 // rounds of evening the points
  relax: 4,                // rounds of evening the corners
  merge: 22,               // % — an edge shorter than this much of a cell is closed up

  // the lines
  startFrom: 'the rosettes',
  branching: 'the newest line',
  maxTurn: 78,             // °
  curl: 0,                 // % — always rather left or right
  wander: 8,               // %
  maxRun: 0,               // the most edges a line runs; 0 no end
  edgeVines: true,         // lines along the shape's edge too
  curve: 'hobby',
  cornerR: 5,              // mm — rounded and chamfered corners
  mergeOut: true,          // a branch leaves along its line
  vineStyle: 'solid',
  vineW: 3.2,              // mm — a line where it starts
  vineTip: 14,             // % — what is left of it at its end
  vineThin: 55,            // % — how soon a line thins toward its ends; 0 not at all
  vineStep: 2.4,           // mm — rungs, beads, turns of the braid
  vineGap: 0.9,            // mm — kept clear beside a line
  stems: true,

  // the figures
  rosette: 'mixed',
  bud: 'mixed',
  blade: 'mixed',
  rest: 'disc',
  bladeShape: 'the whole cell',
  cellGap: 0.9,            // mm — between two figures with no line between them
  roundCells: 0,           // mm
  starN: 8,                // points; 0 by the seed
  lineGap: 0.95,           // mm
  solids: 45,              // % — how much is filled black where a figure can be
  tone: 50,                // % — how dark, on the whole
  toneGrad: 0,             // % — darker toward one side
  toneAngle: 90,           // °
  stain: 30,               // % — darker in lumps
  lightAz: -135,           // ° — where the light comes from
  redBlades: 0,            // % of the blades in the rosettes' pen
  fillPct: 85,             // % of the nib from one pass to the next
  fillAngle: 45,           // °
  trainMax: 2,             // m — the longest run of passes drawn without a lift; 0 each alone, 50 no end

  zoom: 100,               // %
  moveX: 0,                // mm
  moveY: 0,

  // output
  penDown: 0,              // % of the nib — a hop shorter than this is drawn, not lifted over
  minPiece: 0.2,           // mm — a shorter stroke is dropped
  optimiseOrder: true,
  joinStrokes: true,       // strokes that meet end to end are drawn as one
  wetSafe: true,           // the order keeps the pen off ink still wet
  dryTime: 120,            // s — how long ink stays wet
  wetZone: 2,              // × the line — how wide the paper round a line stays wet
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
  { label: 'Compasses, whirls and a river', s: {} },
  { label: 'Whirlpools', s: { rosette: 'whirl', bud: 'whirl', blade: 'whirl', cell: 25, heavy: 12, vineStyle: 'line', lineGap: 1.15, solids: 0, curl: 0, rest: 'none' } },
  { label: 'Facets: cut stones between black lines', s: { blade: 'facets', rosette: 'compass', bud: 'compass', solids: 100, vineW: 1.2, cell: 19, heavy: 6, curve: 'straight', vineTip: 60, stain: 0 } },
  { label: 'Brain coral: always turning left', s: { curl: 85, maxTurn: 100, cell: 13, heavy: 3, heavyScale: 2.6, blade: 'none', bud: 'disc', rest: 'none', rosette: 'rings', vineStyle: 'double', vineW: 3.4, vineTip: 100, cellGap: 0.6 } },
  { label: 'Honeycomb, wired', s: { layout: 'hexagons', edgeVines: false, cell: 20, jitter: 0, relax: 0, heavy: 7, heavyScale: 1.5, sizeNoise: 0, curve: 'chamfered', cornerR: 3, vineStyle: 'double', vineW: 1.6, vineTip: 100, blade: 'nested', bud: 'strings', rosette: 'strings', maxTurn: 65 } },
  { label: 'Circuit: a square lattice, chamfered', s: { layout: 'squares', cell: 15, jitter: 0, relax: 0, merge: 0, heavy: 5, heavyScale: 1.6, sizeNoise: 0, curve: 'chamfered', cornerR: 4, maxTurn: 95, wander: 60, vineW: 1, vineTip: 100, blade: 'steps', bud: 'disc', rosette: 'nested', solids: 20 } },
  { label: 'Phyllotaxis: a spiral of points', s: { frame: 'disc', layout: 'spiral', cell: 15, jitter: 0, relax: 1, heavy: 0, sizeNoise: 0, startFrom: 'the middle', maxTurn: 60, blade: 'facets', bud: 'compass', solids: 100, vineW: 3, stain: 0 } },
  { label: 'Rings of an amphitheatre', s: { frame: 'disc', layout: 'rings', cell: 19, jitter: 0, relax: 2, heavy: 0, sizeNoise: 0, startFrom: 'the middle', blade: 'chevrons', bud: 'dartboard', curve: 'natural cubic', vineStyle: 'double' } },
  { label: 'Letters', s: { shape: 'letters', cell: 10.5, heavy: 10, heavyScale: 1.8, vineW: 2, vineGap: 0.6, cellGap: 0.6, lineGap: 0.75, edgeGap: 0.9, edgeVines: false, shapeLine: true, sizeNoise: 0 } },
  { label: 'Letters left out of a thicket', s: { shape: 'letters', shapeSide: 'outside', cell: 12, heavy: 6, vineW: 2.2, vineGap: 0.7, cellGap: 0.7, blade: 'facets', solids: 100, edgeGap: 1, edgeVines: false, shapeLine: true, sizeNoise: 0 } },
  { label: 'A fine star in a coarse ground', s: { shape: 'star', shapeSide: 'both', shapeCount: 8, shapeSize: 96, cell: 11, outScale: 210, outFill: 'the same', outOnePen: true, vineW: 2.2, vineGap: 0.7, cellGap: 0.7, lineGap: 0.8, edgeGap: 2, sizeNoise: 0 } },
  { label: 'Dartboards and braid', s: { rosette: 'dartboard', bud: 'dartboard', blade: 'arcs', cell: 27, heavy: 14, vineStyle: 'braid', vineW: 2.8, vineTip: 75, vineStep: 5, rest: 'none', lineGap: 1.1 } },
  { label: 'String figures, one pen', s: { rosette: 'strings', bud: 'strings', blade: 'strings', cell: 30, heavy: 10, vineStyle: 'line', lineGap: 1, relax: 8, curve: 'rounded', rest: 'nested' } },
  { label: 'Beads and fans', s: { vineStyle: 'beads', vineW: 1.8, vineTip: 55, blade: 'fan', rosette: 'sunburst', bud: 'sunburst', cell: 24, lineGap: 1 } },
  { label: 'Night falls: coarse to fine, light to dark', s: { gradient: 80, cell: 32, toneGrad: 90, tone: 45, blade: 'facets', rosette: 'compass', bud: 'whirl', vineW: 4, sizeNoise: 0, startFrom: 'the bottom' } },
  { label: 'A river, from its mouth up', s: { startFrom: 'the bottom', branching: 'the oldest line', maxTurn: 60, cell: 17, heavy: 5, vineW: 7, vineTip: 5, vineThin: 60, blade: 'steps', bud: 'nested', rosette: 'whirl' } },
  { label: 'Shards on fine lines', s: { bladeShape: 'triangle', blade: 'facets', solids: 100, vineStyle: 'line', cell: 17, heavy: 8, rosette: 'dartboard', bud: 'compass', starN: 4, rest: 'disc' } },
  { label: 'Checkers of two textures', s: { shape: 'checkers', shapeCount: 4, shapeSize: 100, shapeSide: 'both', cell: 12, outScale: 170, vineW: 2, vineGap: 0.7, cellGap: 0.7, edgeGap: 1.4, heavy: 8, sizeNoise: 0, blade: 'chevrons', lineGap: 0.8 } },
];

const SCENE_KEEPS = ['paper', 'orientation', 'customUnit', 'customW', 'customH', 'margin', 'paperTone', 'paperColor', 'cropMarks', 'cropMarkAt',
  'cropMarkGap', 'inkMix', 'optimiseOrder', 'joinStrokes', 'wetSafe', 'dryTime', 'wetZone', 'trainMax', 'liveUpdate', 'showGuides', 'pngDpi', 'seed',
  'vinePen', 'rosePen', 'budPen', 'bladePen', 'restPen', 'shapePen', 'outPen', 'borderPen', 'border', 'shapeText'];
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
  const R = Math.random, pick = l => l[Math.floor(R() * l.length)], between = (a, b) => a + (b - a) * R();
  Object.assign(s, DEFAULTS, kept);
  s.seed = Math.floor(R() * 100000);
  s.shape = R() < 0.6 ? 'whole picture' : pick(SHAPES.slice(1));
  s.frame = R() < 0.65 ? 'rectangle' : pick(FRAMES);
  if (s.shape !== 'whole picture') s.shapeSide = pick(SIDES);
  s.shapeCount = Math.round(between(4, 9));
  s.outScale = Math.round(between(70, 200));
  s.layout = R() < 0.65 ? 'scattered' : pick(LAYOUTS);
  s.cell = Math.round(between(s.shape === 'letters' ? 9 : 13, s.shape === 'letters' ? 13 : 32));
  s.gradient = R() < 0.35 ? Math.round(between(30, 80)) : 0;
  s.gradAngle = Math.round(between(-180, 180));
  s.sizeNoise = Math.round(between(0, 60));
  s.heavy = Math.round(between(3, 16));
  s.heavyScale = +between(1.5, 2.6).toFixed(1);
  s.relax = Math.round(between(1, 8));
  s.curl = R() < 0.3 ? Math.round(between(-90, 90)) : 0;
  s.maxTurn = Math.round(between(60, 95));
  s.startFrom = pick(STARTS);
  s.branching = pick(BRANCHES);
  s.curve = R() < 0.5 ? 'hobby' : pick(CURVES);
  s.vineStyle = pick(VINE_STYLES.slice(0, 6));
  s.vineW = +between(0.9, 2.6).toFixed(1);
  s.vineTip = Math.round(between(20, 100));
  s.rosette = pick(ROSETTE_OPTS.slice(0, -1));
  s.bud = pick(BUD_OPTS.slice(0, -1));
  s.blade = pick(BLADE_OPTS.slice(0, -2));
  s.bladeShape = R() < 0.6 ? 'the whole cell' : pick(BLADE_SHAPES);
  s.rest = pick(RESTS);
  s.solids = Math.round(between(0, 100));
  s.lineGap = +between(0.75, 1.4).toFixed(2);
  s.toneGrad = R() < 0.4 ? Math.round(between(30, 90)) : 0;
  s.toneAngle = Math.round(between(-180, 180));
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
  createSpan('<kbd>click</kbd> a large rosette there · <kbd>shift</kbd>+<kbd>click</kbd> take one back · <kbd>drag</kbd> one to move it · ' +
    '<kbd>wheel</kbd> the cells · <kbd>shift</kbd>+<kbd>wheel</kbd> the lines · <kbd>ctrl</kbd>+<kbd>wheel</kbd> zoom').parent(TOOLBAR).class('does');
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
  // the cells as they were before the lines bent their sides
  ctx.lineWidth = 0.2;
  ctx.beginPath();
  for (const [xs, ys] of CELLS) { xs.forEach((x, i) => i ? ctx.lineTo(x, ys[i]) : ctx.moveTo(x, ys[i])); ctx.closePath(); }
  ctx.stroke();
  ctx.lineWidth = 0.4;
  for (const I of ANCHORS) {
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
// A click puts a heavy point where it falls — a larger cell, with a rosette in it — and
// shift-click takes the nearest one back; one that is dragged moves. The wheel sizes the
// cells, shift-wheel the lines; ctrl-drag and ctrl-wheel move and zoom the whole drawing.

function pointsParsed() {
  const out = [];
  for (const part of String(settings.anchors || '').split(',')) {
    const m = /^\s*(-?[\d.]+)\s*:\s*(-?[\d.]+)\s*$/.exec(part);
    if (m) out.push([Number(m[1]), Number(m[2])]);
  }
  return out;
}

function pointsWrite(list) {
  settings.anchors = list.map(([a, b]) => `${Math.round(a * 10) / 10}:${Math.round(b * 10) / 10}`).join(',');
  if (setters.anchors) setters.anchors(settings.anchors);
}

function nearestPoint(p, within) {
  let best = -1, bd = within;
  ANCHORS.forEach((I, i) => { const d = Math.hypot(I.x - p[0], I.y - p[1]); if (d < bd) { bd = d; best = i; } });
  return best;
}

function attachPointer() {
  const c = canvasEl();
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.button !== 1) return;
    const s = settings, p = paperPoint(e), q = viewFrom(p[0], p[1]);
    const pan = e.button === 1 || e.ctrlKey || e.metaKey;
    const grab = pan || e.shiftKey ? -1 : nearestPoint(q, 10 / VIEW.s);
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
      const list = pointsParsed(), q = viewFrom(p[0], p[1]);
      if (drag.grab < list.length) { list[drag.grab] = toPct(q[0], q[1]); pointsWrite(list); }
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
    const list = pointsParsed();
    if (d.shift) {
      const i = nearestPoint(d.q, Infinity);
      if (i >= 0 && i < list.length) list.splice(i, 1);
    } else if (inFrame(...viewTo(d.q[0], d.q[1])) > 0) list.push(toPct(d.q[0], d.q[1]));
    pointsWrite(list);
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
      s.vineW = +clamp(s.vineW * Math.exp(-delta * 0.001), 0.25, 20).toFixed(2);
      showKeys(['vineW']);
      liveUpdate();
    } else {
      s.cell = +clamp(s.cell * Math.exp(-delta * 0.0008), 4, 200).toFixed(1);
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
    switch (e.key) {
      case 'r': case 'R': s.seed = Math.floor(Math.random() * 100000); refreshControls(); update(); break;
      case '[': s.seed = Math.max(0, Math.round(s.seed) - 1); refreshControls(); update(); break;
      case ']': s.seed = Math.round(s.seed) + 1; refreshControls(); update(); break;
      case 'd': case 'D': surprise(); break;
      case 'l': case 'L': stepOf('vineStyle', VINE_STYLES, dir); break;
      case 'c': case 'C': stepOf('curve', CURVES, dir); break;
      case 'o': case 'O': stepOf('rosette', ROSETTE_OPTS, dir); break;
      case 'u': case 'U': stepOf('bud', BUD_OPTS, dir); break;
      case 'b': case 'B': stepOf('blade', BLADE_OPTS, dir); break;
      case 'p': case 'P': stepOf('layout', LAYOUTS, dir); break;
      case 'm': case 'M': stepOf('shape', SHAPES, dir); break;
      case '0': pointsWrite([]); update(); break;
      case '+': case '=': s.cell = clamp(Math.round(s.cell / 1.12 * 2) / 2, 4, 200); refreshControls(); update(); break;
      case '-': case '_': s.cell = clamp(Math.round(s.cell * 1.12 * 2) / 2, 4, 200); refreshControls(); update(); break;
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
  show(['dryTime', 'wetZone'], s.optimiseOrder && s.wetSafe);
  setVisible('borderPen', s.border !== 'none');
  const shaped = s.shape !== 'whole picture', out = shaped && s.shapeSide !== 'inside';
  show(['shapeSide', 'shapeSize', 'shapeTurn', 'edgeGap', 'shapeLine'], shaped);
  show(['shapeText', 'shapeWeight'], s.shape === 'letters');
  setVisible('shapeCount', ['star', 'stripes', 'checkers'].includes(s.shape));
  setVisible('shapePen', shaped && s.shapeLine);
  show(['outScale', 'outFill', 'outOnePen'], out);
  setVisible('outPen', out && s.outOnePen);
  const free = s.layout === 'scattered';
  show(['gradient', 'sizeNoise', 'even'], free);
  setVisible('gradAngle', free && s.gradient > 0);
  setVisible('noiseScale', free && s.sizeNoise > 0);
  setVisible('jitter', !free);
  setVisible('heavyScale', s.heavy > 0 || pointsParsed().length > 0);
  const st = s.vineStyle, on = st !== 'none', wide = on && st !== 'line';
  show(['vineW', 'vineTip', 'vineThin'], wide);
  setVisible('vineStep', st === 'ladder' || st === 'braid');
  show(['vinePen', 'curve', 'vineGap', 'stems'], on);
  setVisible('cornerR', on && (s.curve === 'rounded' || s.curve === 'chamfered'));
  setVisible('mergeOut', on && ['hobby', 'natural cubic', 'catmull-rom'].includes(s.curve));
  setVisible('toneAngle', s.toneGrad > 0);
  setVisible('bladeShape', s.blade !== 'none');
  setVisible('redBlades', s.blade !== 'none');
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
  createDiv('The points, the ways the lines go, which figure stands where. ' +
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
    '<div><kbd>click</kbd> put a heavy point there — a large rosette · <kbd>shift</kbd>+<kbd>click</kbd> take the nearest back · <kbd>drag</kbd> one to move it · <kbd>0</kbd> none by hand</div>' +
    '<div><kbd>wheel</kbd> the cells · <kbd>shift</kbd>+<kbd>wheel</kbd> the lines · <kbd>+</kbd><kbd>−</kbd> smaller or larger cells</div>' +
    '<div><kbd>L</kbd> the lines · <kbd>C</kbd> their curve · <kbd>O</kbd> rosettes · <kbd>U</kbd> buds · <kbd>B</kbd> blades · <kbd>P</kbd> the points · <kbd>M</kbd> the shape (with <kbd>shift</kbd> back)</div>' +
    '<div><kbd>ctrl</kbd>+<kbd>wheel</kbd> zoom the drawing · <kbd>ctrl</kbd>+<kbd>drag</kbd> or the middle button move it · <kbd>Z</kbd> in, <kbd>shift</kbd>+<kbd>Z</kbd> out · <kbd>V</kbd> all of it</div>' +
    '<div><kbd>S</kbd> next scene, <kbd>shift</kbd>+<kbd>S</kbd> back · <kbd>D</kbd> the dice · <kbd>R</kbd> new seed · <kbd>[</kbd> <kbd>]</kbd> step it · <kbd>X</kbd> cut guides · <kbd>G</kbd> guides and cells</div>');

  sec = addSection(root, 'Scene');
  const sceneSel = createSelect().parent(createDiv('').parent(sec).class('field'));
  for (const sc of SCENES) sceneSel.option(sc.label);
  sceneSel.changed(() => {
    const sc = SCENES[sceneSel.elt.selectedIndex];
    if (sc && sc.s) applyScene(sc);
    sceneSel.elt.selectedIndex = 0;
    sceneSel.elt.blur();
  });
  addNote(sec, '<b>S</b> steps through them. The sheet, the pens, the words and the seed stay as they are.');
  createButton('Roll the dice').parent(sec).mousePressed(surprise);
  addSeedField(sec);

  sec = addSection(root, 'Shape');
  addSelect(sec, 'Filled', 'shape', SHAPES, resync, 'Within the picture\'s frame (Paper). <b>M</b>.');
  addSelect(sec, 'Which side', 'shapeSide', SIDES, resync, '<b>both</b> — inside and outside, each with lines of its own.');
  addTextField(sec, 'Words', 'shapeText', 'A <b>|</b> starts a new line. Capitals, figures and the usual signs.');
  addSlider(sec, 'Weight of the letters', 'shapeWeight', 0.3, 2.6, 0.05, 'In sixths of their height. Cells about half as large as a stem is thick fill it best.');
  addSlider(sec, 'Points, stripes, checkers', 'shapeCount', 1, 24, 1);
  addSlider(sec, 'Size (% of the picture)', 'shapeSize', 10, 200, 1);
  addSlider(sec, 'Turned (°)', 'shapeTurn', -180, 180, 1);
  addSlider(sec, 'Clear on either side of its edge (mm)', 'edgeGap', 0, 10, 0.1);
  addCheckbox(sec, 'Draw its outline', 'shapeLine', resync);
  addPenSelect(sec, 'Outline pen', 'shapePen');
  addSlider(sec, 'Outside: cells (% of those inside)', 'outScale', 30, 400, 5);
  addSelect(sec, 'Outside: cells filled', 'outFill', OUTSIDES, resync);
  addCheckbox(sec, 'Outside in one pen', 'outOnePen', resync);
  addPenSelect(sec, 'Outside pen', 'outPen');

  sec = addSection(root, 'Cells');
  addSelect(sec, 'Points', 'layout', LAYOUTS, resync,
    '<b>scattered</b> — evenly, but at random (best candidate); the others are regular. <b>P</b>.');
  addSlider(sec, 'Cells (mm)', 'cell', 4, 200, 0.5, 'From one point to the next, about. The <b>wheel</b> over the sheet.');
  addSlider(sec, 'Points moved off their places (%)', 'jitter', 0, 100, 1);
  addSlider(sec, 'Finer toward one side (%)', 'gradient', 0, 100, 1, 'At 100 the cells on that side are a quarter the size.');
  addSlider(sec, 'Toward (°)', 'gradAngle', -180, 180, 1, '0 — the right; 90 — the bottom.');
  addSlider(sec, 'Finer and coarser in lumps (%)', 'sizeNoise', 0, 100, 1);
  addSlider(sec, 'Lumps (mm)', 'noiseScale', 10, 1000, 1);
  addSub(sec, 'Heavy points', 'subHeavy');
  addSlider(sec, 'Heavy (% of the points)', 'heavy', 0, 60, 1, 'A heavy point has a larger cell, a line ends at it, and it becomes a rosette.');
  addSlider(sec, 'Their cells larger (×)', 'heavyScale', 1, 4, 0.05);
  addTextField(sec, 'Put by hand at', 'anchors',
    'Across:down in % of half the picture from its middle, a comma between points. A <b>click</b> on the sheet puts one, ' +
    '<b>shift</b>+click takes the nearest back, one can be dragged.');
  addSub(sec, 'Evened', 'subEven');
  addSlider(sec, 'Points evened (rounds)', 'even', 0, 20, 1);
  addSlider(sec, 'Corners evened (rounds)', 'relax', 0, 30, 1, 'By a Voronoi diagram of the corners: cells nearer to regular polygons, lines that turn more gently.');
  addSlider(sec, 'Short edges closed (% of a cell)', 'merge', 0, 50, 1);

  sec = addSection(root, 'Lines');
  addSelect(sec, 'Drawn as', 'vineStyle', VINE_STYLES, resync,
    '<b>solid</b> — filled, narrowing; <b>double</b> — its two edges; <b>ladder</b> — with rungs; <b>braid</b> — two strands. <b>L</b>.');
  addSlider(sec, 'Wide (mm)', 'vineW', 0.25, 20, 0.05, '<b>shift</b>+wheel over the sheet.');
  addSlider(sec, 'Left at the end (%)', 'vineTip', 0, 100, 1);
  addSlider(sec, 'Thinning (%)', 'vineThin', 0, 150, 1, 'As a river: how wide a line is comes from the length of all that hangs on it. 0 — as wide everywhere.');
  addSlider(sec, 'Rungs, turns of the braid (mm)', 'vineStep', 0.5, 30, 0.1);
  addSlider(sec, 'Clear beside a line (mm)', 'vineGap', 0.1, 10, 0.05);
  addSelect(sec, 'Curve', 'curve', CURVES, resync, 'Through the corners of the cells. <b>hobby</b> swings the roundest. <b>C</b>.');
  addSlider(sec, 'Corners cut or rounded (mm)', 'cornerR', 0.2, 60, 0.1);
  addCheckbox(sec, 'A branch leaves along its line', 'mergeOut');
  addCheckbox(sec, 'Stems to the figures', 'stems');
  addSub(sec, 'The way they go', 'subWay');
  addSelect(sec, 'Start at', 'startFrom', STARTS, resync);
  addSelect(sec, 'Branch from', 'branching', BRANCHES, resync, '<b>the newest line</b> — long winding lines; <b>the oldest</b> — bushes round the start.');
  addSlider(sec, 'Sharpest turn (°)', 'maxTurn', 30, 180, 1, 'A line that cannot go on without a sharper one ends. Lower — more trees, smoother lines.');
  addSlider(sec, 'Rather left or right (%)', 'curl', -100, 100, 1, 'Winding lines, as brain coral.');
  addSlider(sec, 'Straying (%)', 'wander', 0, 100, 1, '0 — always the least abrupt way on.');
  addSlider(sec, 'Longest line (edges, 0 no end)', 'maxRun', 0, 100, 1);
  addCheckbox(sec, 'Lines along the edge of the shape', 'edgeVines');
  addPenSelect(sec, 'Line pen', 'vinePen');

  sec = addSection(root, 'Figures');
  addSelect(sec, 'Rosettes', 'rosette', ROSETTE_OPTS, resync, 'In the cells of heavy points. <b>O</b>.');
  addSelect(sec, 'Buds', 'bud', BUD_OPTS, resync, 'Where any other line ends. <b>U</b>.');
  addSelect(sec, 'Blades', 'blade', BLADE_OPTS, resync, 'In every other cell, standing on the line beside it. <b>B</b>.');
  addSelect(sec, 'Blades cut to', 'bladeShape', BLADE_SHAPES, resync);
  addSelect(sec, 'The rest', 'rest', RESTS, resync, 'Cells no line runs beside.');
  addSlider(sec, 'Points of a star (0 by the seed)', 'starN', 0, 24, 1);
  addSlider(sec, 'Lines apart (mm)', 'lineGap', 0.3, 6, 0.05, 'Where it is half dark; closer where darker.');
  addSlider(sec, 'Filled black (%)', 'solids', 0, 100, 1, 'Of the facets, compasses, kites and dartboards; the others are hatched.');
  addSlider(sec, 'Clear between two figures (mm)', 'cellGap', 0, 10, 0.05);
  addSlider(sec, 'Corners rounded (mm)', 'roundCells', 0, 20, 0.1);
  addSub(sec, 'Light', 'subLight');
  addSlider(sec, 'Dark, on the whole (%)', 'tone', 0, 100, 1);
  addSlider(sec, 'Darker toward one side (%)', 'toneGrad', 0, 100, 1);
  addSlider(sec, 'Toward (°)', 'toneAngle', -180, 180, 1);
  addSlider(sec, 'Darker in lumps (%)', 'stain', 0, 100, 1);
  addSlider(sec, 'Light from (°)', 'lightAz', -180, 180, 1, '0 — the right; −90 — above; ±180 — the left. The side of a facet away from it is the dark one.');
  addSub(sec, 'Pens and black', 'subInk');
  addPenSelect(sec, 'Rosette pen', 'rosePen');
  addPenSelect(sec, 'Bud pen', 'budPen');
  addPenSelect(sec, 'Blade pen', 'bladePen');
  addPenSelect(sec, 'Pen of the rest', 'restPen');
  addSlider(sec, 'Blades in the rosettes\' pen (%)', 'redBlades', 0, 100, 1);
  addSlider(sec, 'Passes apart (% of the nib)', 'fillPct', 40, 130, 1);
  addSlider(sec, 'Passes at (°)', 'fillAngle', -90, 90, 1);
  addSlider(sec, 'Passes drawn in one go (m)', 'trainMax', 0, 50, 0.5,
    'A rapidograph kept down on black too long fades; a lift lets it breathe. 0 — each pass alone; 50 — no end.');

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
  addSelect(sec, 'Picture cut to', 'frame', FRAMES, resync, 'What the shape is filled within.');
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
  addCheckbox(sec, 'Show the margin, the cells and the cut guides', 'showGuides', () => { drawOverlay(); syncUrl(); });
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
      `${groupNum(MAX_STROKES)} limit, so nothing was ordered or drawn. Larger cells, or lines further apart.</div>`);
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
  html += `<div>${groupNum(N.cells)} cells: ${N.rosette} rosettes, ${N.bud} buds, ${groupNum(N.blade)} blades${N.rest ? `, ${N.rest} others` : ''}</div>`;
  if (N.lines && s.vineStyle !== 'none') html += `<div>${groupNum(N.lines)} lines in ${groupNum(N.trees)} ${N.trees === 1 ? 'tree' : 'trees'}</div>`;
  if (s.cropMarks && perLayer && perLayer[L_GUIDES].strokes) {
    html += `<div>${perLayer[L_GUIDES].strokes} cut guide dots round the ${s.cropMarkAt}, in the first pen</div>`;
  }
  if (!N.cells) html += '<div class="warn">No cell fits the shape. Smaller cells, thicker letters or a larger shape.</div>';
  if (N.capped) html += `<div class="warn">More than ${groupNum(MAX_CELLS)} cells — the cells are larger than asked.</div>`;
  if (N.tight > N.cells * 0.05) html += `<div class="warn">${groupNum(N.tight)} cells have no room for a figure. Larger cells, thinner lines or smaller gaps.</div>`;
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
  return `tracery — shape=${s.shape}${s.shape === 'letters' ? ` [${s.shapeText}]` : ''} points=${s.layout} cell=${s.cell}mm lines=${s.vineStyle}/${s.curve} ` +
    `rosettes=${s.rosette} buds=${s.bud} blades=${s.blade} ${s.cropMarks ? `cutguides=${s.cropMarkAt}<=${s.cropMarkGap}mm ` : ''}seed=${s.seed} ` +
    `pens=[${pens.join('; ')}] strokes=${strokes}`;
}

function fileStem() {
  const s = settings;
  const paper = s.paper === 'custom' ? `${s.customW}x${s.customH}mm` : `${s.paper}-${s.orientation}`;
  return `tracery ${s.shape} ${s.layout} seed${s.seed} ${paper}`;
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


function mapPaths(paths, f) {
  return paths.map(p => p.map(q => { const r = f(q.X / CS, q.Y / CS); return P(r[0], r[1]); }));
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


////////////////////////////////////////////////////////////////////////////////////////
// Rings: closed polygons X, Y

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

////////////////////////////////////////////////////////////////////////////////////////
// Letters
//
// Strokes on a grid four wide and six high, with the corners cut off at 45°.

const FONT = {
  'A': '0,6 0,2 2,0 4,2 4,6|0,4 4,4',
  'B': '0,3 3,3 4,4 4,5 3,6 0,6 0,0 3,0 4,1 4,2 3,3',
  'C': '4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5',
  'D': '0,0 3,0 4,1 4,5 3,6 0,6 0,0',
  'E': '4,0 0,0 0,6 4,6|0,3 3,3',
  'F': '4,0 0,0 0,6|0,3 3,3',
  'G': '4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,3 2,3',
  'H': '0,0 0,6|4,0 4,6|0,3 4,3',
  'I': '1,0 3,0|2,0 2,6|1,6 3,6',
  'J': '4,0 4,5 3,6 1,6 0,5',
  'K': '0,0 0,6|4,0 1,3 0,3|1,3 4,6',
  'L': '0,0 0,6 4,6',
  'M': '0,6 0,0 2,2 4,0 4,6',
  'N': '0,6 0,0 4,4|4,0 4,6',
  'O': '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0',
  'P': '0,6 0,0 3,0 4,1 4,2 3,3 0,3',
  'Q': '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0|2,4 4,6',
  'R': '0,6 0,0 3,0 4,1 4,2 3,3 0,3|2,3 4,5 4,6',
  'S': '4,1 3,0 1,0 0,1 0,2 1,3 3,3 4,4 4,5 3,6 1,6 0,5',
  'T': '0,0 4,0|2,0 2,6',
  'U': '0,0 0,5 1,6 3,6 4,5 4,0',
  'V': '0,0 0,4 2,6 4,4 4,0',
  'W': '0,0 0,6 2,4 4,6 4,0',
  'X': '0,0 0,1 4,5 4,6|4,0 4,1 0,5 0,6',
  'Y': '0,0 0,1 2,3 4,1 4,0|2,3 2,6',
  'Z': '0,0 4,0 4,1 0,5 0,6 4,6',
  '0': '1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0|1,4 3,2',
  '1': '1,1 2,0 2,6|1,6 3,6',
  '2': '0,1 1,0 3,0 4,1 4,2 0,6 4,6',
  '3': '0,0 4,0 2,2 3,2 4,3 4,5 3,6 1,6 0,5',
  '4': '3,6 3,0 0,4 4,4',
  '5': '4,0 0,0 0,2 3,2 4,3 4,5 3,6 0,6',
  '6': '3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,3 3,2 0,2',
  '7': '0,0 4,0 4,1 2,3 2,6',
  '8': '1,0 3,0 4,1 4,2 3,3 1,3 0,2 0,1 1,0|1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3',
  '9': '1,6 3,6 4,5 4,1 3,0 1,0 0,1 0,3 1,4 4,4',
  '/': '1,6 3,0',
  '\\': '1,0 3,6',
  '-': '1,3 3,3',
  '_': '0,6 4,6',
  '+': '2,1 2,5|0,3 4,3',
  '=': '0,2 4,2|0,4 4,4',
  '*': '2,1 2,5|0,2 4,4|0,4 4,2',
  '#': '1,1 1,5|3,1 3,5|0,2 4,2|0,4 4,4',
  '.': '2,5.4 2,6',
  ',': '2,5.2 1.4,7',
  ':': '2,1.6 2,2.2|2,4.8 2,5.4',
  '·': '2,2.7 2,3.3',
  '(': '3,0 2,1 2,5 3,6',
  ')': '1,0 2,1 2,5 1,6',
  '[': '3,0 2,0 2,6 3,6',
  ']': '1,0 2,0 2,6 1,6',
  '!': '2,0 2,4|2,5.4 2,6',
  '?': '0,1 1,0 3,0 4,1 4,2 2,4 2,4.4|2,5.4 2,6',
  '%': '0,6 4,0|0,0 1,0 1,1 0,1 0,0|3,5 4,5 4,6 3,6 3,5',
  "'": '2,0 2,1.5',
  '"': '1,0 1,1.5|3,0 3,1.5',
  '<': '4,1 1,3 4,5',
  '>': '0,1 3,3 0,5',
  '°': '1,0 2,0 2,1 1,1 1,0',
  '×': '0,1 4,5|4,1 0,5',
  '&': '4,6 1,2 1,1 2,0 3,1 3,2 0,4 0,5 1,6 2,6 4,4',
  '@': '3,4 1,4 1,2 3,2 3,4 4,4 4,1 3,0 1,0 0,1 0,5 1,6 4,6',
  '$': '4,1 1,1 0,2 1,3 3,3 4,4 3,5 0,5|2,0 2,6',
};
const FONT_PARSED = {};
for (const k in FONT) FONT_PARSED[k] = FONT[k].split('|').map(s => s.trim().split(/\s+/).map(p => p.split(',').map(Number)));
const ACCENTED = { 'Ą': 'A', 'Ć': 'C', 'Ę': 'E', 'Ł': 'L', 'Ń': 'N', 'Ó': 'O', 'Ś': 'S', 'Ź': 'Z', 'Ż': 'Z', 'É': 'E', 'È': 'E',
  'Á': 'A', 'À': 'A', 'Ä': 'A', 'Ö': 'O', 'Ü': 'U', 'Ç': 'C' };

function glyphOf(ch) {
  const u = ch.toUpperCase();
  return FONT_PARSED[u] || FONT_PARSED[ACCENTED[u]] || null;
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

////////////////////////////////////////////////////////////////////////////////////////
// The shape
//
// What is filled is one or two regions: inside the shape, outside it, or each on its own.
// They are Clipper paths in the drawing's own millimetres, before the zoom.

let PIC = { cx: 0, cy: 0, hw: 1, hh: 1, S: 1 };
let ANCHORS = [];            // heavy points put by hand, in the drawing's mm
let ROOMS = [];              // what every figure so far was given
let CELLS = [];              // every cell on the sheet, for the guides
let U = 1;                   // the zoom: how much larger the drawing's sizes are on the sheet
let KC = null;               // the frame, when the zoom takes the drawing past it

function toPct(x, y) { return [(x - PIC.cx) / PIC.hw * 100, (y - PIC.cy) / PIC.hh * 100]; }

function framePaths() {
  if (settings.frame === 'rectangle') return [rectPath(area.x0, area.y0, area.x1, area.y1)];
  const o = frameOutline(0);
  o.pop();
  const xs = o.map(p => p[0]), ys = o.map(p => p[1]), m = simplify(xs, ys, xs.length, 0.01);
  return [normalise(pathOf(xs.slice(0, m), ys.slice(0, m)))];
}

// The words asked for, one line under another, as strokes given a weight.
function letterPaths(W, H) {
  const s = settings, wt = clamp(s.shapeWeight, 0.3, 2.6), rows = [];
  for (const str of String(s.shapeText || '').split('|')) {
    const lines = [];
    let at = 0;
    for (const ch of str.trim()) {
      if (ch === ' ') { at += 3; continue; }
      const g = glyphOf(ch);
      if (!g) continue;
      let lo = Infinity, hi = -Infinity;
      for (const l of g) for (const [x] of l) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
      for (const l of g) lines.push(l.map(([x, y]) => [at + x - lo + wt / 2, y + wt / 2]));
      at += hi - lo + wt + 0.55;
    }
    if (lines.length) rows.push({ lines, w: at - 0.55 });
  }
  if (!rows.length) return [];
  const wide = Math.max(...rows.map(r => r.w)), rowH = 6 + wt, tall = rows.length * rowH + (rows.length - 1) * 0.8;
  const u = Math.min(2 * W / wide, 2 * H / tall), CL = ClipperLib, co = new CL.ClipperOffset(2, 10);
  rows.forEach((r, k) => {
    for (const l of r.lines) {
      const p = l.map(([x, y]) => P((x - r.w / 2) * u, (y - tall / 2 + k * (rowH + 0.8)) * u));
      const a = p[0], b = p[p.length - 1], shut = p.length > 3 && a.X === b.X && a.Y === b.Y;
      co.AddPath(shut ? p.slice(0, -1) : p, CL.JoinType.jtMiter, shut ? CL.EndType.etClosedLine : CL.EndType.etOpenSquare);
    }
  });
  const out = new CL.Paths();
  co.Execute(out, wt / 2 * u * CS);
  return out;
}

function shapePaths() {
  const s = settings, k = s.shapeSize / 100, W = PIC.hw * k, H = PIC.hh * k, R = PIC.S * k;
  const n = Math.max(1, Math.round(s.shapeCount)), ngon = (m, rad0) => {
    const p = [];
    for (let i = 0; i < m; i++) { const a = -Math.PI / 2 + 2 * Math.PI * i / m, r = rad0(i); p.push(P(r * Math.cos(a), r * Math.sin(a))); }
    return normalise(p);
  };
  let out = [];
  switch (s.shape) {
    case 'letters': out = letterPaths(W, H); break;
    case 'ring': out = diff([normalise(circlePath(0, 0, R))], [normalise(circlePath(0, 0, R * 0.5))]); break;
    case 'star': { const m = Math.max(3, n); out = [ngon(2 * m, i => i % 2 ? R * (m < 5 ? 0.45 : 0.62) : R)]; break; }
    case 'cross': out = union([rectPath(-R, -R * 0.36, R, R * 0.36)], [rectPath(-R * 0.36, -R, R * 0.36, R)]); break;
    case 'triangle': out = [ngon(3, () => R * 1.15)]; break;
    case 'stripes': for (let i = 0; i < n; i++) out.push(rectPath(-W, -H + 2 * H * (i + 0.02) / n, W, -H + 2 * H * (i + 0.5) / n)); break;
    case 'checkers': {
      const q = 2 * W / n, m = Math.max(1, Math.round(2 * H / q)), v = 2 * H / m;
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if ((i + j) % 2 === 0) out.push(rectPath(-W + i * q, -H + j * v, -W + (i + 1) * q, -H + (j + 1) * v));
      // squares that touch at a corner stay two
      return placed(out);
    }
  }
  return placed(union(out));
  function placed(paths) {
    const c = Math.cos(rad(s.shapeTurn)), d = Math.sin(rad(s.shapeTurn));
    return mapPaths(paths, (x, y) => [PIC.cx + x * c - y * d, PIC.cy + x * d + y * c]);
  }
}

function regionsOf() {
  const s = settings, frame = framePaths();
  const edge = s.vineStyle === 'none' || !s.edgeVines ? 0.2 : vineWidest() / 2 + 0.2;
  const inFrame1 = offset(frame, -edge);
  if (s.shape === 'whole picture') return { shape: null, list: [{ paths: inFrame1, out: false }] };
  const shape = shapePaths(), g = Math.max(s.edgeGap, 0) + edge, list = [];
  if (s.shapeSide !== 'outside') list.push({ paths: inter(offset(shape, -g), inFrame1), out: false });
  if (s.shapeSide !== 'inside') list.push({ paths: diff(inFrame1, offset(shape, g)), out: true });
  return { shape: inter(shape, frame), list: list.filter(r => r.paths.length) };
}

function vineWidest() { return settings.vineStyle === 'line' ? penW(penIdx(settings.vinePen)) : settings.vineW; }

////////////////////////////////////////////////////////////////////////////////////////
// The points

// From one point to the next, in mm, where (x, y) lies.
function sizeAt(x, y, out) {
  const s = settings;
  let k = 1;
  if (s.gradient) {
    const a = rad(s.gradAngle), c = Math.cos(a), d = Math.sin(a), reach = Math.abs(c) * PIC.hw + Math.abs(d) * PIC.hh;
    const t = clamp(((x - PIC.cx) * c + (y - PIC.cy) * d) / reach * 0.5 + 0.5, 0, 1);
    k *= Math.pow(0.25, t * s.gradient / 100);
  }
  if (s.sizeNoise) k *= Math.pow(2.6, (noise2(x / s.noiseScale, y / s.noiseScale, 77) - 0.5) * 2 * s.sizeNoise / 100);
  return Math.max(2, s.cell * k * (out ? s.outScale / 100 : 1));
}

function edgesOf(paths) {
  const E = [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of paths) for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], ax = a.X / CS, ay = a.Y / CS;
    E.push([ax, ay, b.X / CS, b.Y / CS]);
    x0 = Math.min(x0, ax); x1 = Math.max(x1, ax); y0 = Math.min(y0, ay); y1 = Math.max(y1, ay);
  }
  return { E, x0, y0, x1, y1 };
}

function inside(E, x, y) {
  let c = false;
  for (const [ax, ay, bx, by] of E) if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) c = !c;
  return c;
}

// Points in buckets, to find the near ones.
function makeBuckets(size, x0, y0) {
  const M = new Map(), key = (i, j) => i * 73856093 + j;
  return {
    size, i: x => Math.floor((x - x0) / size), j: y => Math.floor((y - y0) / size),
    add(x, y, id) { const k = key(this.i(x), this.j(y)); const l = M.get(k); if (l) l.push(id); else M.set(k, [id]); },
    at(i, j) { return M.get(key(i, j)); },
  };
}

// Mitchell's best candidate: of so many places at random the one furthest from every point
// there is — for its size and theirs. The heavy points go first, so they spread evenly too.
function placePoints(R, salt) {
  const s = settings, rnd = rng(100 + salt), B = R.B, X = [], Y = [], Z = [], H = [];
  const hs = Math.max(1, s.heavyScale);
  let most = 0;
  const put = (x, y, z, heavy) => { X.push(x); Y.push(y); Z.push(z * (heavy ? hs : 1)); H.push(heavy); most = Math.max(most, Z[Z.length - 1]); };
  for (const a of ANCHORS) if (inside(B.E, a.x, a.y)) put(a.x, a.y, sizeAt(a.x, a.y, R.out), 1);
  if (s.layout !== 'scattered') {
    const c = Math.max(2, s.cell * (R.out ? s.outScale / 100 : 1)), byHand = X.length, reach = Math.hypot(PIC.hw, PIC.hh) + c, L = [];
    const { cx, cy } = PIC;
    if (s.layout === 'spiral') {
      for (let i = 0; ; i++) { const r = 0.525 * c * Math.sqrt(i + 0.3), a = i * Math.PI * (3 - Math.sqrt(5)); if (r > reach || L.length > 4 * MAX_CELLS) break; L.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    } else if (s.layout === 'rings') {
      L.push([cx, cy]);
      for (let k = 1; k * c * 0.93 < reach; k++) { const n = 6 * k; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * (i + (k % 2) / 2) / n; L.push([cx + k * c * 0.93 * Math.cos(a), cy + k * c * 0.93 * Math.sin(a)]); } }
    } else {
      const hex = s.layout === 'hexagons', v = hex ? c * Math.sqrt(3) / 2 : c, n = Math.ceil(reach / v);
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) L.push([cx + (i + (hex && j & 1 ? 0.5 : 0)) * c, cy + j * v]);
    }
    const jit = s.jitter / 100 * c * 0.6;
    for (const [x0, y0] of L) {
      const x = x0 + (rnd() - 0.5) * 2 * jit, y = y0 + (rnd() - 0.5) * 2 * jit, heavy = rnd() * 100 < s.heavy ? 1 : 0;
      if (!inside(B.E, x, y)) continue;
      let ok = X.length < MAX_CELLS;
      for (let i = 0; i < byHand && ok; i++) if (Math.hypot(x - X[i], y - Y[i]) < Z[i] * 0.6) ok = false;
      if (ok) put(x, y, c, heavy);
    }
    return { X, Y, Z, H };
  }
  // how many fit: the area over what one point takes, summed over the region
  const q = 48, w = (B.x1 - B.x0) / q, h = (B.y1 - B.y0) / q;
  let sum = 0;
  for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) {
    const x = B.x0 + (i + 0.5) * w, y = B.y0 + (j + 0.5) * h;
    if (inside(B.E, x, y)) sum += w * h / (0.8 * sizeAt(x, y, R.out) ** 2);
  }
  const p = s.heavy / 100, all = sum / (1 - p + p * hs * hs), nh = Math.round(all * p) , n = Math.min(MAX_CELLS, Math.max(1, Math.round(all)));
  if (all > MAX_CELLS) NOTES.capped = true;
  const buckets = makeBuckets(Math.max(2, s.cell * (R.out ? s.outScale / 100 : 1)), B.x0, B.y0);
  X.forEach((x, i) => buckets.add(x, Y[i], i));
  for (let k = X.length; k < n; k++) {
    const heavy = k < nh ? 1 : 0;
    let best = -1, bx = 0, by = 0, bz = 0;
    for (let c = 0, tries = 0; c < 14 && tries < 400; tries++) {
      const x = mix(B.x0, B.x1, rnd()), y = mix(B.y0, B.y1, rnd()), z0 = sizeAt(x, y, R.out);
      // a place is as likely as it is finely divided
      if ((s.gradient || s.sizeNoise) && rnd() > (s.cell * 0.4 / z0) ** 2 * (R.out ? (s.outScale / 100) ** 2 : 1) * 1.6) continue;
      if (!inside(B.E, x, y)) continue;
      c++;
      const z = z0 * (heavy ? hs : 1), far = 0.75 * (z + most), r = Math.ceil(far / buckets.size), ci = buckets.i(x), cj = buckets.j(y);
      let sc = 1.5;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        const l = buckets.at(i, j);
        if (l) for (const o of l) { const d = 2 * Math.hypot(X[o] - x, Y[o] - y) / (Z[o] + z); if (d < sc) sc = d; }
      }
      if (sc > best) { best = sc; bx = x; by = y; bz = z0; }
    }
    if (best < 0) break;
    put(bx, by, bz, heavy);
    buckets.add(bx, by, X.length - 1);
  }
  return { X, Y, Z, H };
}

// The Voronoi cells of points with weights (a power diagram): each a box cut by the line
// between the point and every near one, that line moved toward the lighter of the two.
function powerCells(X, Y, W, box) {
  const n = X.length, size = Math.max(0.5, Math.sqrt((box.x1 - box.x0) * (box.y1 - box.y0) / Math.max(1, n)) * 1.1);
  const B = makeBuckets(size, box.x0, box.y0), nx = Math.ceil((box.x1 - box.x0) / size), ny = Math.ceil((box.y1 - box.y0) / size);
  let wm = 0;
  for (let i = 0; i < n; i++) { B.add(X[i], Y[i], i); wm = Math.max(wm, W[i]); }
  const out = [];
  for (let i = 0; i < n; i++) {
    let px = [box.x0, box.x1, box.x1, box.x0], py = [box.y0, box.y0, box.y1, box.y1];
    const x = X[i], y = Y[i], w2 = W[i] * W[i], ci = B.i(x), cj = B.j(y);
    for (let r = 0; r <= Math.max(nx, ny) + 1 && px.length; r++) {
      if (r > 1) {
        const d = (r - 1) * size;
        let v = 0;
        for (let k = 0; k < px.length; k++) v = Math.max(v, Math.hypot(px[k] - x, py[k] - y));
        if ((d * d + w2 - wm * wm) / (2 * d) > v) break;
      }
      const near = [];
      for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a += Math.abs(b) === r ? 1 : Math.max(1, 2 * r)) {
        const l = B.at(ci + a, cj + b);
        if (l) for (const o of l) if (o !== i) near.push(o);
      }
      for (const o of near) {
        const dx = X[o] - x, dy = Y[o] - y, d2 = dx * dx + dy * dy;
        if (d2 < 1e-12) continue;
        const m = (d2 + w2 - W[o] * W[o]) / 2;
        const k = px.length, f = new Array(k);
        let cut = false;
        for (let q = 0; q < k; q++) { f[q] = (px[q] - x) * dx + (py[q] - y) * dy - m; if (f[q] > 0) cut = true; }
        if (!cut) continue;
        const qx = [], qy = [];
        for (let q = 0; q < k; q++) {
          const e = (q + 1) % k;
          if (f[q] <= 0) { qx.push(px[q]); qy.push(py[q]); }
          if ((f[q] < 0 && f[e] > 0) || (f[q] > 0 && f[e] < 0)) { const t = f[q] / (f[q] - f[e]); qx.push(mix(px[q], px[e], t)); qy.push(mix(py[q], py[e], t)); }
        }
        px = qx; py = qy;
        if (px.length < 3) { px = []; break; }
      }
    }
    out.push([px, py]);
  }
  return out;
}

function evenPoints(R, S) {
  const n = S.X.length, byHand = ANCHORS.length, box = R.box;
  for (let k = 0; k < Math.round(settings.even) && settings.layout === 'scattered'; k++) {
    const C = powerCells(S.X, S.Y, S.Z.map(z => z / 2), box);
    for (let i = 0; i < n; i++) {
      if (S.H[i] && i < byHand) continue;
      const M = C[i][0].length > 2 ? moments(C[i][0], C[i][1]) : null;
      if (!M) continue;
      const x = mix(S.X[i], M.cx, 0.8), y = mix(S.Y[i], M.cy, 0.8);
      if (inside(R.B.E, x, y)) { S.X[i] = x; S.Y[i] = y; }
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////
// Cells and their corners
//
// A graph: corners (nx, ny; fixed where they stand on the shape's edge), cells as rings of
// corners, and the edges between them.

function makeGraph(R, S) {
  const s = settings, raw = powerCells(S.X, S.Y, S.Z.map(z => z / 2), R.box);
  // corners of the shape that are corners; the rest of its points only make a curve
  const bend = new Set();
  for (const p of R.paths) {
    const n = p.length;
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
      const t = Math.atan2((b.X - a.X) * (c.Y - b.Y) - (b.Y - a.Y) * (c.X - b.X), (b.X - a.X) * (c.X - b.X) + (b.Y - a.Y) * (c.Y - b.Y));
      if (Math.abs(t) < rad(20)) bend.add(b.X * 4e6 + b.Y);
    }
  }
  const nx = [], ny = [], fixed = [], hash = new Map(), G = { nx, ny, fixed, cells: [] };
  const nodeOf = (x, y, fix) => {
    const i = Math.round(x / 0.02), j = Math.round(y / 0.02);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const o = hash.get((i + a) * 4e6 + j + b);
      if (o !== undefined) { if (fix) fixed[o] = 1; return o; }
    }
    nx.push(x); ny.push(y); fixed.push(fix ? 1 : 0);
    hash.set(i * 4e6 + j, nx.length - 1);
    return nx.length - 1;
  };
  raw.forEach(([px, py], i) => {
    if (px.length < 3) return;
    const path = pathOf(px, py), own = new Set(path.map(q => q.X * 4e6 + q.Y)), b = boxOfP(path).map(v => v / CS);
    let touch = false;
    for (const e of R.B.E) {
      if (Math.max(e[0], e[2]) >= b[0] && Math.min(e[0], e[2]) <= b[2] && Math.max(e[1], e[3]) >= b[1] && Math.min(e[1], e[3]) <= b[3]) { touch = true; break; }
    }
    let rings = [path], holes = [];
    if (touch) {
      const cut = inter([path], R.paths);
      rings = cut.filter(p => ClipperLib.Clipper.Orientation(p));
      holes = cut.filter(p => !ClipperLib.Clipper.Orientation(p));
    } else if (!inside(R.B.E, px[0], py[0])) return;
    const least = 0.05 * S.Z[i] * S.Z[i];
    for (const p of rings) {
      if (areaOf([p]) < least) continue;
      const ids = [], n = p.length, stay = p.map(q => own.has(q.X * 4e6 + q.Y) || !bend.has(q.X * 4e6 + q.Y));
      let from = stay.indexOf(true);
      if (from < 0) { from = 0; stay[0] = stay[Math.floor(n / 2)] = true; }
      // between two that stay, a curve is thinned to a few chords
      for (let k = 0; k < n;) {
        const q = p[(from + k) % n];
        ids.push(nodeOf(q.X / CS, q.Y / CS, !own.has(q.X * 4e6 + q.Y)));
        let m = k + 1;
        while (m < n && !stay[(from + m) % n]) m++;
        if (m > k + 1) {
          const xs = [], ys = [];
          for (let e = k; e <= m; e++) { const c = p[(from + e) % n]; xs.push(c.X / CS); ys.push(c.Y / CS); }
          const c = simplify(xs, ys, xs.length, Math.min(0.2, 0.02 * S.Z[i]));
          for (let e = 1; e < c - 1; e++) ids.push(nodeOf(xs[e], ys[e], true));
        }
        k = m;
      }
      const ring = ids.filter((v, k) => v !== ids[(k + 1) % ids.length]);
      if (ring.length > 2) G.cells.push({ ring, site: i, heavy: S.H[i], size: S.Z[i], out: R.out, holes: holes.filter(h => ClipperLib.Clipper.PointInPolygon(h[0], p) !== 0), role: '' });
    }
  });
  mergeShort(G);
  relaxCorners(G, R);
  return G;
}

// An edge much shorter than its cell is closed up into one corner.
function mergeShort(G) {
  const lim = settings.merge / 100, n = G.nx.length, to = Array.from({ length: n }, (_, i) => i), count = new Array(n).fill(1);
  const find = i => { while (to[i] !== i) i = to[i] = to[to[i]]; return i; };
  const L = [];
  for (const c of G.cells) c.ring.forEach((a, i) => {
    const b = c.ring[(i + 1) % c.ring.length], d = Math.hypot(G.nx[a] - G.nx[b], G.ny[a] - G.ny[b]);
    if (d < lim * c.size) L.push([d, a, b]);
  });
  L.sort((p, q) => p[0] - q[0]);
  for (const [, a0, b0] of L) {
    const a = find(a0), b = find(b0);
    if (a === b || count[a] + count[b] > 3) continue;
    if (G.fixed[a] && G.fixed[b]) continue;
    const keep = G.fixed[b] ? b : a, gone = keep === a ? b : a;
    if (!G.fixed[keep]) { G.nx[keep] = (G.nx[a] + G.nx[b]) / 2; G.ny[keep] = (G.ny[a] + G.ny[b]) / 2; }
    to[gone] = keep; count[keep] += count[gone];
  }
  for (const c of G.cells) c.ring = c.ring.map(find).filter((v, k, l) => v !== l[(k + 1) % l.length]);
  G.cells = G.cells.filter(c => c.ring.length > 2 && new Set(c.ring).size === c.ring.length);
}

// The corners spaced more evenly: each moves toward the middle of its own Voronoi cell among
// the corners. A move that folds a cell over is taken back.
function relaxCorners(G, R) {
  const used = [...new Set(G.cells.flatMap(c => c.ring))], X = used.map(i => G.nx[i]), Y = used.map(i => G.ny[i]);
  if (used.length < 4) return;
  const at = new Map(used.map((id, i) => [id, i])), W = X.map(() => 0), rings = G.cells.map(c => c.ring.map(i => at.get(i)));
  const good = r => {
    let cx = 0, cy = 0;
    for (const i of r) { cx += X[i]; cy += Y[i]; }
    cx /= r.length; cy /= r.length;
    for (let k = 0; k < r.length; k++) {
      const a = r[k], b = r[(k + 1) % r.length];
      if ((X[a] - cx) * (Y[b] - cy) - (X[b] - cx) * (Y[a] - cy) <= 1e-6) return false;
    }
    return true;
  };
  const heavy = G.cells.map((c, i) => c.heavy ? i : -1).filter(i => i >= 0);
  for (let k = 0; k < Math.round(settings.relax); k++) {
    const V = powerCells(X, Y, W, R.box), X0 = X.slice(), Y0 = Y.slice(), was = rings.map(good);
    for (let i = 0; i < X.length; i++) {
      if (G.fixed[used[i]]) continue;
      const M = V[i][0].length > 2 ? moments(V[i][0], V[i][1]) : null;
      if (M) { X[i] = mix(X[i], M.cx, 0.5); Y[i] = mix(Y[i], M.cy, 0.5); }
    }
    // a heavy point keeps its corners off
    for (const h of heavy) {
      const c = rings[h];
      let cx = 0, cy = 0;
      for (const i of c) { cx += X0[i]; cy += Y0[i]; }
      cx /= c.length; cy /= c.length;
      const want = 0.52 * G.cells[h].size;
      for (const i of c) {
        const dx = X[i] - cx, dy = Y[i] - cy, d = Math.hypot(dx, dy);
        if (!G.fixed[used[i]] && d < want && d > 1e-6) { X[i] += dx / d * (want - d) * 0.5; Y[i] += dy / d * (want - d) * 0.5; }
      }
    }
    for (let t = 0; t < 8; t++) {
      let bad = 0;
      rings.forEach((r, q) => { if (was[q] && !good(r)) { bad++; for (const i of r) { X[i] = X0[i]; Y[i] = Y0[i]; } } });
      if (!bad) break;
      if (t === 7) for (let i = 0; i < X.length; i++) { X[i] = X0[i]; Y[i] = Y0[i]; }
    }
  }
  used.forEach((id, i) => { G.nx[id] = X[i]; G.ny[id] = Y[i]; });
}

////////////////////////////////////////////////////////////////////////////////////////
// The lines: a spanning forest over the corners

function edgeKey(a, b) { return a < b ? a * 1e6 + b : b * 1e6 + a; }

function growLines(G, salt) {
  const s = settings, n = G.nx.length, rnd = rng(700 + salt), X = G.nx, Y = G.ny;
  const E = new Map(), adj = Array.from({ length: n }, () => []), cellsAt = Array.from({ length: n }, () => []);
  G.cells.forEach((c, ci) => c.ring.forEach((a, i) => {
    const b = c.ring[(i + 1) % c.ring.length], k = edgeKey(a, b);
    if (E.has(k)) E.get(k).cells.push(ci); else E.set(k, { a, b, cells: [ci], line: null });
    cellsAt[a].push(ci);
  }));
  for (const e of E.values()) if (s.edgeVines || e.cells.length > 1) { adj[e.a].push(e.b); adj[e.b].push(e.a); }
  G.E = E; G.cellsAt = cellsAt;
  const paths = G.paths = [];
  const lim = rad(s.maxTurn), curl = s.curl / 100 * 1.2, wan = s.wander / 100 * 1.6, seen = new Uint8Array(n), prev = new Int32Array(n).fill(-1), next = new Int32Array(n).fill(-1), onPath = new Int32Array(n).fill(-1);
  const turn = (a, b, c) => {
    const ux = X[b] - X[a], uy = Y[b] - Y[a], vx = X[c] - X[b], vy = Y[c] - Y[b];
    return Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  };
  const onward = (from, at) => {
    let best = -1, bc = Infinity;
    for (const o of adj[at]) {
      if (seen[o]) continue;
      if (from < 0) { const c = rnd(); if (c < bc) { bc = c; best = o; } continue; }
      const t = turn(from, at, o);
      if (Math.abs(t) > lim) continue;
      const c = Math.abs(t - curl) + wan * rnd();
      if (c < bc) { bc = c; best = o; }
    }
    return [best, bc];
  };
  const middle = c => { let x = 0, y = 0; for (const i of c.ring) { x += X[i]; y += Y[i]; } return [x / c.ring.length, y / c.ring.length]; };
  const mids = G.cells.map(middle);
  // the angle a line that ends at b, come from a, must turn to face the middle of a cell
  const facing = (a, b, ci) => {
    if (a < 0) return 0;
    const [mx, my] = mids[ci], ux = X[b] - X[a], uy = Y[b] - Y[a], vx = mx - X[b], vy = my - Y[b];
    return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy));
  };
  const claim = (ci, node, from) => { const c = G.cells[ci]; c.role = 'rosette'; c.at = node; c.from = from; };
  const pool = [], last = [];
  const run = (nodes, from, parent) => {
    const id = paths.length, most = s.maxRun > 0 ? Math.round(s.maxRun) : Infinity;
    let at = nodes[nodes.length - 1], before = nodes.length > 1 ? nodes[nodes.length - 2] : from, ended = false;
    for (const q of nodes) seen[q] = 1;
    while (nodes.length <= most) {
      if (nodes.length > 2) {
        const h = cellsAt[at].find(ci => G.cells[ci].heavy && !G.cells[ci].role && facing(before, at, ci) < rad(110));
        if (h !== undefined) { claim(h, at, before); ended = true; break; }
      }
      const [o] = onward(before, at);
      if (o < 0) break;
      nodes.push(o); seen[o] = 1;
      before = at; at = o;
    }
    nodes.forEach((q, i) => {
      if (parent >= 0 && i === 0) return;
      onPath[q] = id;
      prev[q] = i ? nodes[i - 1] : -1; next[q] = i + 1 < nodes.length ? nodes[i + 1] : -1;
      if (ended && i === nodes.length - 1) last.push(q); else pool.push(q);
    });
    paths.push({ nodes, from, parent, ended, gen: parent >= 0 ? paths[parent].gen + 1 : 0 });
  };
  const branch = q => {
    let best = -1, bc = Infinity, from = -1;
    for (const f of [prev[q], next[q]]) {
      if (f < 0) continue;
      const [o, c] = onward(f, q);
      if (o >= 0 && c < bc) { bc = c; best = o; from = f; }
    }
    if (best < 0) return false;
    run([q, best], from, onPath[q]);
    return true;
  };
  // where a new tree starts
  const order = [...new Set(G.cells.flatMap(c => c.ring))], rank = new Map(), sf = s.startFrom;
  for (const q of order) {
    const u = (X[q] - PIC.cx) / PIC.hw, v = (Y[q] - PIC.cy) / PIC.hh, r = rnd();
    rank.set(q, sf === 'the middle' ? Math.hypot(X[q] - PIC.cx, Y[q] - PIC.cy) : sf === 'the bottom' ? -v + 0.02 * r :
      sf === 'the edge' ? (G.fixed[q] ? r : 2 + r) : sf === 'the rosettes' ? (cellsAt[q].some(ci => G.cells[ci].heavy) ? r : 2 + r - 0.01 * u) : r);
  }
  order.sort((p, q) => rank.get(p) - rank.get(q));
  let oi = 0, trees = 0, roots = sf === 'the bottom' ? 4 : 1, head = 0;
  while (true) {
    let done = false;
    if (trees >= roots) {
      while (pool.length > head && !done) {
        if (s.branching === 'the oldest line') { if (branch(pool[head])) done = true; else head++; }
        else {
          if (s.branching === 'any line') { const i = head + Math.floor(rnd() * (pool.length - head)), t = pool[i]; pool[i] = pool[pool.length - 1]; pool[pool.length - 1] = t; }
          if (branch(pool[pool.length - 1])) done = true; else pool.pop();
        }
      }
      while (last.length && !done) { if (branch(last[last.length - 1])) done = true; else last.pop(); }
      if (done) continue;
    }
    while (oi < order.length && (seen[order[oi]] || !adj[order[oi]].some(o => !seen[o]))) oi++;
    if (oi >= order.length) { if (trees < roots) { roots = trees; continue; } break; }
    // trees at the bottom stand apart
    const q = sf === 'the bottom' && trees < roots ? order.slice(0, Math.max(8, Math.floor(order.length / 14))).filter(i => !seen[i])
      .sort((a, b) => Math.abs(X[a] - mix(PIC.cx - PIC.hw, PIC.cx + PIC.hw, (trees + 0.5) / 4)) - Math.abs(X[b] - mix(PIC.cx - PIC.hw, PIC.cx + PIC.hw, (trees + 0.5) / 4)))[0] ?? order[oi] : order[oi];
    trees++;
    const h = cellsAt[q].find(ci => G.cells[ci].heavy && !G.cells[ci].role), p0 = paths.length;
    run([q], -1, -1);
    if (h !== undefined && !G.cells[h].role && paths[p0].nodes.length > 1) { claim(h, q, paths[p0].nodes[1]); paths[p0].begun = true; }
  }
  G.trees = trees;
  // heavy cells no line ended at hang from the nearest corner a line passes
  G.cells.forEach((c, ci) => { if (c.heavy && !c.role) { const q = c.ring.find(i => onPath[i] >= 0); claim(ci, q === undefined ? c.ring[0] : q, -1); } });
  // the other ends: each takes the largest cell it nearly faces
  for (const p of paths) {
    const m = p.nodes.length, ends = [];
    if (m > 1 && !p.ended) ends.push([p.nodes[m - 1], p.nodes[m - 2]]);
    if (m > 1 && p.parent < 0 && !p.begun) ends.push([p.nodes[0], p.nodes[1]]);
    for (const [q, f] of ends) {
      let best = -1, bs = -Infinity;
      for (const ci of cellsAt[q]) {
        const c = G.cells[ci];
        if (c.role) continue;
        const v = Math.sqrt(areaOf([pathOf(c.ring.map(i => X[i]), c.ring.map(i => Y[i]))])) / c.size - 0.45 * facing(f, q, ci);
        if (v > bs) { bs = v; best = ci; }
      }
      if (best >= 0) { const c = G.cells[best]; c.role = 'bud'; c.at = q; c.from = f; }
    }
  }
  const lined = new Set();
  for (const p of paths) for (let i = 0; i + 1 < p.nodes.length; i++) lined.add(edgeKey(p.nodes[i], p.nodes[i + 1]));
  // the rest stand on the line beside them whose far corner is the farthest
  for (const c of G.cells) {
    if (c.role) continue;
    let bd = 0;
    c.ring.forEach((a, i) => {
      const b = c.ring[(i + 1) % c.ring.length];
      if (!lined.has(edgeKey(a, b))) return;
      const ex = X[b] - X[a], ey = Y[b] - Y[a], L = Math.hypot(ex, ey) || 1;
      for (const f of c.ring) {
        const d = Math.abs((X[f] - X[a]) * ey - (Y[f] - Y[a]) * ex) / L;
        if (f !== a && f !== b && d > bd) { bd = d; c.role = 'blade'; c.base = [a, b]; c.far = f; }
      }
    });
    if (!c.role) c.role = 'rest';
  }
}

////////////////////////////////////////////////////////////////////////////////////////
// Curves
//
// A line through its corners, as one piece for every edge, so that the cells on both sides
// of an edge can follow the line and not the edge. dir0 is the way it must set out, if any.

function curveOf(X, Y, dir0, style, trim) {
  const n = X.length - 1, D = [], A = [], out = [];
  for (let i = 0; i < n; i++) { D.push(Math.max(1e-6, Math.hypot(X[i + 1] - X[i], Y[i + 1] - Y[i]))); A.push(Math.atan2(Y[i + 1] - Y[i], X[i + 1] - X[i])); }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  if (style === 'straight' || style === 'rounded' || style === 'chamfered') {
    for (let i = 0; i < n; i++) out.push([[], []]);
    out[0][0].push(X[0]); out[0][1].push(Y[0]);
    for (let i = 1; i < n; i++) {
      const t = wrap(A[i] - A[i - 1]), w = style === 'straight' ? 0 : Math.min(trim, 0.48 * D[i - 1], 0.48 * D[i]);
      const p = out[i - 1], q = out[i], x0 = X[i] - w * Math.cos(A[i - 1]), y0 = Y[i] - w * Math.sin(A[i - 1]);
      if (w < 1e-6 || Math.abs(t) < 0.02) { p[0].push(X[i]); p[1].push(Y[i]); q[0].push(X[i]); q[1].push(Y[i]); continue; }
      const x1 = X[i] + w * Math.cos(A[i]), y1 = Y[i] + w * Math.sin(A[i]);
      if (style === 'chamfered') {
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        p[0].push(x0, mx); p[1].push(y0, my); q[0].push(mx, x1); q[1].push(my, y1);
      } else {
        const r = w / Math.tan(Math.abs(t) / 2), sg = Math.sign(t), cx = x0 - sg * r * Math.sin(A[i - 1]), cy = y0 + sg * r * Math.cos(A[i - 1]);
        const m = 2 * Math.max(1, Math.ceil(Math.abs(t) / rad(ARC_STEP) / 2));
        for (let k = 0; k <= m; k++) {
          const a = A[i - 1] + t * k / m, x = cx + sg * r * Math.sin(a), y = cy - sg * r * Math.cos(a);
          if (k <= m / 2) { p[0].push(x); p[1].push(y); }
          if (k >= m / 2) { q[0].push(x); q[1].push(y); }
        }
      }
    }
    out[n - 1][0].push(X[n]); out[n - 1][1].push(Y[n]);
    return out;
  }
  // the others are Bézier curves, told apart by where their handles are
  const bz = [];
  if (style === 'hobby') {
    // John Hobby's: the angles at which the curve leaves and reaches every edge, chosen so
    // that its curvature hardly jumps
    const psi = new Array(n + 1).fill(0);
    for (let i = 1; i < n; i++) psi[i] = wrap(A[i] - A[i - 1]);
    const lo = new Array(n + 1).fill(0), di = new Array(n + 1).fill(1), up = new Array(n + 1).fill(0), rh = new Array(n + 1).fill(0);
    if (dir0 !== null) rh[0] = wrap(dir0 - A[0]); else { up[0] = 1; rh[0] = -psi[1]; }
    for (let i = 1; i < n; i++) {
      lo[i] = 1 / D[i - 1]; up[i] = 1 / D[i]; di[i] = 2 / D[i - 1] + 2 / D[i];
      rh[i] = -2 * psi[i] / D[i - 1] - psi[i + 1] / D[i];
    }
    lo[n] = 1;
    for (let i = 1; i <= n; i++) { const m = lo[i] / di[i - 1]; di[i] -= m * up[i - 1]; rh[i] -= m * rh[i - 1]; }
    const th = new Array(n + 1);
    // the system of a single free edge is singular: it is a straight line
    th[n] = Math.abs(di[n]) < 1e-9 ? 0 : rh[n] / di[n];
    for (let i = n - 1; i >= 0; i--) th[i] = (rh[i] - up[i] * th[i + 1]) / di[i];
    const f = (a, b) => (2 + Math.SQRT2 * (Math.sin(a) - Math.sin(b) / 16) * (Math.sin(b) - Math.sin(a) / 16) * (Math.cos(a) - Math.cos(b))) /
      (3 * (1 + 0.5 * (Math.sqrt(5) - 1) * Math.cos(a) + 0.5 * (3 - Math.sqrt(5)) * Math.cos(b)));
    for (let i = 0; i < n; i++) {
      const a = clamp(th[i], -1.9, 1.9), b = clamp(-psi[i + 1] - th[i + 1], -1.9, 1.9), u = clamp(f(a, b), 0.1, 1.2) * D[i], v = clamp(f(b, a), 0.1, 1.2) * D[i];
      bz.push([X[i] + u * Math.cos(A[i] + a), Y[i] + u * Math.sin(A[i] + a), X[i + 1] - v * Math.cos(A[i] - b), Y[i + 1] - v * Math.sin(A[i] - b)]);
    }
  } else {
    let mx = new Array(n + 1), my = new Array(n + 1);
    if (style === 'catmull-rom') {
      for (let i = 0; i <= n; i++) {
        const a = Math.max(0, i - 1), b = Math.min(n, i + 1), L = Math.hypot(X[b] - X[a], Y[b] - Y[a]) || 1;
        mx[i] = (X[b] - X[a]) / L; my[i] = (Y[b] - Y[a]) / L;
      }
      if (dir0 !== null) { mx[0] = Math.cos(dir0); my[0] = Math.sin(dir0); }
      for (let i = 0; i < n; i++) bz.push([X[i] + mx[i] * D[i] / 3, Y[i] + my[i] * D[i] / 3, X[i + 1] - mx[i + 1] * D[i] / 3, Y[i + 1] - my[i + 1] * D[i] / 3]);
    } else {
      const solve = (V, first) => {
        const di = new Array(n + 1).fill(4), rh = new Array(n + 1), up = new Array(n + 1).fill(1);
        if (first !== null) { di[0] = 1; up[0] = 0; rh[0] = first; } else { di[0] = 2; rh[0] = 3 * (V[1] - V[0]); }
        for (let i = 1; i < n; i++) rh[i] = 3 * (V[i + 1] - V[i - 1]);
        di[n] = 2; rh[n] = 3 * (V[n] - V[n - 1]);
        for (let i = 1; i <= n; i++) { const m = 1 / di[i - 1]; di[i] -= m * up[i - 1]; rh[i] -= m * rh[i - 1]; }
        const o = new Array(n + 1);
        o[n] = rh[n] / di[n];
        for (let i = n - 1; i >= 0; i--) o[i] = (rh[i] - up[i] * o[i + 1]) / di[i];
        return o;
      };
      mx = solve(X, dir0 === null ? null : Math.cos(dir0) * D[0]); my = solve(Y, dir0 === null ? null : Math.sin(dir0) * D[0]);
      for (let i = 0; i < n; i++) bz.push([X[i] + mx[i] / 3, Y[i] + my[i] / 3, X[i + 1] - mx[i + 1] / 3, Y[i + 1] - my[i + 1] / 3]);
    }
  }
  for (let i = 0; i < n; i++) {
    const [bx, by, cx, cy] = bz[i], a1 = Math.atan2(by - Y[i], bx - X[i]), a2 = Math.atan2(cy - by, cx - bx), a3 = Math.atan2(Y[i + 1] - cy, X[i + 1] - cx);
    const m = Math.max(6, Math.ceil(1.6 * (Math.abs(wrap(a2 - a1)) + Math.abs(wrap(a3 - a2))) / rad(ARC_STEP))), xs = [], ys = [];
    const ux = (X[i + 1] - X[i]) / D[i], uy = (Y[i + 1] - Y[i]) / D[i];
    let dev = 0;
    for (let k = 0; k <= m; k++) {
      const t = k / m, w = 1 - t, p = w * w * w, q = 3 * w * w * t, r = 3 * w * t * t, z = t * t * t;
      const x = p * X[i] + q * bx + r * cx + z * X[i + 1], y = p * Y[i] + q * by + r * cy + z * Y[i + 1];
      xs.push(x); ys.push(y);
      dev = Math.max(dev, Math.abs((x - X[i]) * uy - (y - Y[i]) * ux));
    }
    // a swing far off its edge would reach into the next cell's line: it is flattened
    const most = 0.3 * D[i];
    if (dev > most) {
      const f = most / dev;
      for (let k = 1; k < m; k++) { const e = ((xs[k] - X[i]) * uy - (ys[k] - Y[i]) * ux) * (1 - f); xs[k] -= e * uy; ys[k] += e * ux; }
    }
    out.push([xs, ys]);
  }
  return out;
}

// The lines on the sheet: their curves, how wide they are along them, and the edges' own
// pieces, from which the cells take their sides.
function shapeLines(G) {
  const s = settings, n = G.nx.length, px = new Float64Array(n), py = new Float64Array(n);
  for (let i = 0; i < n; i++) { const q = viewTo(G.nx[i], G.ny[i]); px[i] = q[0]; py[i] = q[1]; }
  G.px = px; G.py = py;
  const tx = new Float64Array(n), ty = new Float64Array(n);
  const pen = penIdx(s.vinePen), nib = penW(pen), w0 = s.vineStyle === 'line' ? nib : Math.max(nib, s.vineW * U), tip = s.vineStyle === 'line' ? 1 : s.vineTip / 100;
  // lines that are not drawn still say where the figures stand; they keep to the edges
  const hidden = s.vineStyle === 'none', how = hidden ? 'straight' : s.curve;
  const soft = !hidden && s.curve !== 'straight' && s.curve !== 'rounded' && s.curve !== 'chamfered';
  // a line with two edges, beads or strands needs room for them
  const least = ['double', 'ladder', 'braid', 'beads'].includes(s.vineStyle) ? 2.6 * nib : nib, thin = s.vineThin / 100;
  // as in a river, how wide a line is comes from the length of all that hangs on it from there
  const extra = new Float64Array(n);
  let most = 1e-6;
  for (let i = G.paths.length - 1; i >= 0; i--) {
    const p = G.paths[i], N = p.nodes;
    let f = 0;
    p.flow = new Array(N.length);
    for (let k = N.length - 1; k >= 0; k--) {
      f += k || p.parent < 0 ? extra[N[k]] : 0;
      p.flow[k] = f;
      if (k) f += Math.hypot(px[N[k]] - px[N[k - 1]], py[N[k]] - py[N[k - 1]]);
    }
    if (p.parent >= 0) extra[N[0]] += f;
    most = Math.max(most, f);
  }
  const widthOf = f => Math.max(least, w0 * mix(tip, 1, Math.pow(f / most, thin)));
  // an end that another line goes on from, about as wide, is no end
  const goesOn = new Map();
  for (const p of G.paths) if (p.parent >= 0 && p.nodes.length > 1) goesOn.set(p.nodes[0], Math.max(goesOn.get(p.nodes[0]) || 0, widthOf(p.flow[0])));
  const ends = (q, h) => !((goesOn.get(q) || 0) > 1.4 * h);
  for (const p of G.paths) {
    const N = p.nodes, m = N.length;
    if (m < 2) continue;
    let dir0 = null;
    if (p.parent >= 0) {
      const q = N[0], f = p.from;
      if (soft && s.mergeOut) {
        const sg = tx[q] * (px[q] - px[f]) + ty[q] * (py[q] - py[f]) < 0 ? -1 : 1;
        const d = Math.atan2(ty[q] * sg, tx[q] * sg), e = Math.atan2(py[N[1]] - py[q], px[N[1]] - px[q]);
        const t = Math.atan2(Math.sin(d - e), Math.cos(d - e));
        dir0 = e + clamp(t, -1.25, 1.25);
      }
    }
    // along the edge of the shape a line keeps to it, straight; between, it is a curve
    const segs = [], rim = i => { const e = G.E.get(edgeKey(N[i], N[i + 1])); return e.cells.length === 1 && G.fixed[N[i]] && G.fixed[N[i + 1]]; };
    for (let i = 0; i + 1 < m;) {
      const r = rim(i);
      let j = i + 1;
      while (j + 1 < m && rim(j) === r) j++;
      const part = N.slice(i, j + 1), d0 = r ? null : i ? (soft && s.mergeOut ? Math.atan2(py[N[i]] - py[N[i - 1]], px[N[i]] - px[N[i - 1]]) : null) : dir0;
      segs.push(...curveOf(part.map(k => px[k]), part.map(k => py[k]), d0, r && soft ? 'straight' : how, s.cornerR * U));
      i = j;
    }
    const len = segs.map(([x, y]) => { let l = 0; for (let k = 1; k < x.length; k++) l += Math.hypot(x[k] - x[k - 1], y[k] - y[k - 1]); return l; });
    // a branch far thicker than the end of the line it goes on from starts round as well
    const par = p.parent >= 0 ? G.paths[p.parent] : null;
    const fromThin = !!par && ((N[0] === par.nodes[0] && widthOf(p.flow[0]) > 2.8 * par.h0) || (N[0] === par.nodes[par.nodes.length - 1] && widthOf(p.flow[0]) > 2.8 * par.h1));
    const xs = [], ys = [], hs = [];
    segs.forEach(([x, y], i) => {
      const h0 = widthOf(p.flow[i + 1] + len[i]) / 2, h1 = widthOf(p.flow[i + 1]) / 2;
      const e = G.E.get(edgeKey(N[i], N[i + 1]));
      e.line = { from: N[i], xs: x, ys: y, h: Math.max(h0, h1) };
      const c = x.length, q = N[i + 1];
      if (i === 0) { if (p.parent < 0) { tx[N[0]] = x[1] - x[0]; ty[N[0]] = y[1] - y[0]; } }
      tx[q] = x[c - 1] - x[c - 2]; ty[q] = y[c - 1] - y[c - 2];
      px[q] = x[c - 1]; py[q] = y[c - 1];
      // where a thick branch has left, the line goes on thinner: the step is a quarter round
      const big = i ? hs[hs.length - 1] : 0, steps = [];
      if (big > h0 * 1.05) for (let j = 1; j <= 6; j++) steps.push(big * Math.sin(j * Math.PI / 12));
      const wideAt = q => { const h = mix(h0, h1, len[i] ? q / len[i] : 0); return q < big ? Math.max(h, Math.sqrt(big * big - q * q)) : h; };
      let l = 0;
      for (let k = 0; k < c; k++) {
        if (k) {
          const d = Math.hypot(x[k] - x[k - 1], y[k] - y[k - 1]);
          while (steps.length && steps[0] < l + d - 1e-6) { const q = steps.shift(), f = (q - l) / d; xs.push(mix(x[k - 1], x[k], f)); ys.push(mix(y[k - 1], y[k], f)); hs.push(wideAt(q)); }
          l += d;
        } else if (i) continue;
        xs.push(x[k]); ys.push(y[k]); hs.push(steps.length || big ? wideAt(l) : mix(h0, h1, len[i] ? l / len[i] : 0));
      }
    });
    p.h0 = hs[0]; p.h1 = hs[hs.length - 1];
    if (s.vineStyle === 'line' || hidden) Object.assign(p, { xs, ys, hs });
    else Object.assign(p, rounded([xs, ys, hs], p.parent < 0 ? ends(N[0], hs[0]) : fromThin, ends(N[m - 1], hs[hs.length - 1])));
  }
}

// A thick line ends in a half circle, not cut off square: its half width falls to nothing over
// the last stretch as long as it is wide. Both ends of a tree's first line, one of a branch.
function rounded([xs, ys, hs], start, end) {
  const cap = (X, Y, H) => {
    const h = H[0], x = [], y = [], w = [];
    let l = 0, k = 0;
    for (let j = 0; j <= 6; j++) {
      const want = h * (1 - Math.cos(j / 6 * Math.PI / 2));
      while (k + 1 < X.length - 1 && l + Math.hypot(X[k + 1] - X[k], Y[k + 1] - Y[k]) < want) { l += Math.hypot(X[k + 1] - X[k], Y[k + 1] - Y[k]); k++; }
      const d = Math.hypot(X[k + 1] - X[k], Y[k + 1] - Y[k]) || 1, t = clamp((want - l) / d, 0, 1);
      x.push(mix(X[k], X[k + 1], t)); y.push(mix(Y[k], Y[k + 1], t)); w.push(Math.min(h * Math.sin(j / 6 * Math.PI / 2), mix(H[k], H[k + 1], t) || h));
    }
    return [x.concat(X.slice(k + 1)), y.concat(Y.slice(k + 1)), w.concat(H.slice(k + 1))];
  };
  if (start) [xs, ys, hs] = cap(xs, ys, hs);
  if (end) [xs, ys, hs] = cap(xs.slice().reverse(), ys.slice().reverse(), hs.slice().reverse()).map(l => l.reverse());
  return { xs, ys, hs };
}

// Along a line: the way across it at every point, sharp corners mitred.
function normalsOf(xs, ys) {
  const n = xs.length, nx = [], ny = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let ux = xs[i] - xs[a], uy = ys[i] - ys[a], vx = xs[b] - xs[i], vy = ys[b] - ys[i];
    const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    if (lu < 1e-9) { ux = vx / (lv || 1); uy = vy / (lv || 1); } else { ux /= lu; uy /= lu; }
    if (lv < 1e-9) { vx = ux; vy = uy; } else { vx /= lv; vy /= lv; }
    const k = Math.max(0.5, 1 + ux * vx + uy * vy);
    nx.push(-(uy + vy) / k); ny.push((ux + vx) / k);
  }
  return [nx, ny];
}

function drawLines(G, pen, coarse) {
  const s = settings, nib = penW(pen), st = s.vineStyle;
  PEN = pen; LAY = L_VINE;
  if (st === 'none') return;
  if (st === 'double' || st === 'ladder') {
    const bands = [];
    for (const p of G.paths) {
      if (!p.xs) continue;
      const [nx, ny] = normalsOf(p.xs, p.ys), n = p.xs.length;
      for (let a = 0; a < n - 1; a += 8) {
        const b = Math.min(n - 1, a + 8), q = [];
        for (let i = a; i <= b; i++) q.push(P(p.xs[i] + nx[i] * p.hs[i], p.ys[i] + ny[i] * p.hs[i]));
        for (let i = b; i >= a; i--) q.push(P(p.xs[i] - nx[i] * p.hs[i], p.ys[i] - ny[i] * p.hs[i]));
        bands.push(normalise(q));
        if (b < n - 1) bands.push(...discAt(p.xs[b], p.ys[b], p.hs[b]));
      }
      bands.push(...discAt(p.xs[0], p.ys[0], p.hs[0]), ...discAt(p.xs[n - 1], p.ys[n - 1], p.hs[n - 1]));
    }
    // overlaps closer than a hair closed, so no crumbs are left at the seams
    const ink = offset(union(bands), -nib / 2, 'round');
    for (const p of ClipperLib.Clipper.CleanPolygons(ink, 4)) emitRing(p);
    if (st === 'ladder' && !coarse) for (const p of G.paths) {
      if (p.xs) alongLine(p, s.vineStep * U, (x, y, nx, ny, h) => { const w = h - nib * 0.5; if (w > nib * 0.6) emit([x - nx * w, x + nx * w], [y - ny * w, y + ny * w], 2); });
    }
    return;
  }
  for (const p of G.paths) {
    if (!p.xs) continue;
    const n = p.xs.length, h0 = Math.max(...p.hs) - nib / 2;
    if (st === 'line' || (coarse && st !== 'solid') || h0 < nib * 0.2) { emit(p.xs, p.ys, n); continue; }
    if (st === 'beads') {
      let run = 0;
      alongLine(p, h => Math.max(2 * h + 0.35 * U, 1.2 * nib), (x, y, nx, ny, h) => {
        const r = h - nib / 2;
        if (r < nib * 0.7) emitDot(x, y); else circleAt(x, y, r);
        run++;
      });
      continue;
    }
    const [nx, ny] = normalsOf(p.xs, p.ys);
    if (st === 'braid') {
      // two strands that change sides, sampled finely enough to turn gently
      const step = Math.max(0.12, s.vineStep * U / 36), X = [], Y = [], NX = [], NY = [], H = [], T = [];
      let l = 0;
      for (let i = 0; i + 1 < n; i++) {
        const d = Math.hypot(p.xs[i + 1] - p.xs[i], p.ys[i + 1] - p.ys[i]), k = Math.max(1, Math.ceil(d / step));
        for (let q = 0; q < k; q++) { const t = q / k; X.push(mix(p.xs[i], p.xs[i + 1], t)); Y.push(mix(p.ys[i], p.ys[i + 1], t)); NX.push(mix(nx[i], nx[i + 1], t)); NY.push(mix(ny[i], ny[i + 1], t)); H.push(mix(p.hs[i], p.hs[i + 1], t)); T.push(l + d * t); }
        l += d;
      }
      for (const sg of [-1, 1]) {
        const xs = [], ys = [];
        for (let i = 0; i < X.length; i++) { const v = sg * (H[i] - nib / 2) * Math.sin(Math.PI * T[i] / (s.vineStep * U)); xs.push(X[i] + NX[i] * v); ys.push(Y[i] + NY[i] * v); }
        emit(xs, ys, simplify(xs, ys, xs.length, 0.004));
      }
      continue;
    }
    // solid: passes side by side along the line, the outermost half a nib in
    const gap = Math.max(0.05, s.fillPct / 100 * nib) * (coarse ? 3 : 1), k = Math.max(1, Math.ceil(2 * h0 / gap));
    for (let j = 0; j <= k; j++) {
      const f = 2 * j / k - 1, xs = [], ys = [];
      for (let i = 0; i < n; i++) { const v = f * Math.max(0, p.hs[i] - nib / 2); xs.push(p.xs[i] + nx[i] * v); ys.push(p.ys[i] + ny[i] * v); }
      emit(xs, ys, n);
    }
  }
}

function discAt(x, y, r) {
  const n = 20, p = [];
  for (let i = 0; i < n; i++) p.push(P(x + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n)));
  return [normalise(p)];
}

function circleAt(x, y, r) {
  const n = Math.max(24, Math.min(160, Math.ceil(r * 14))), xs = [], ys = [];
  for (let i = 0; i <= n; i++) { const a = 2 * Math.PI * (i % n) / n; xs.push(x + r * Math.cos(a)); ys.push(y + r * Math.sin(a)); }
  emit(xs, ys, n + 1);
}

// fn at places so far apart along a line (a number, or by the half width there).
function alongLine(p, step, fn) {
  const by = typeof step === 'function' ? step : () => step;
  let need = by(p.hs[0]) / 2, l = 0;
  for (let i = 0; i + 1 < p.xs.length; i++) {
    const dx = p.xs[i + 1] - p.xs[i], dy = p.ys[i + 1] - p.ys[i], d = Math.hypot(dx, dy);
    if (d < 1e-9) continue;
    while (need <= l + d) {
      const t = (need - l) / d, h = mix(p.hs[i], p.hs[i + 1], t);
      fn(p.xs[i] + dx * t, p.ys[i] + dy * t, -dy / d, dx / d, h);
      need += Math.max(0.1, by(h));
    }
    l += d;
  }
}

////////////////////////////////////////////////////////////////////////////////////////
// Rooms: what of a cell is left for its figure

// The cell with its sides along the lines, kept off its neighbours by half the gap, less every
// line at its corners with the clear paper beside it.
function roomOf(G, c, coarse) {
  const s = settings, xs = [], ys = [], r = c.ring;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], e = G.E.get(edgeKey(a, b));
    if (e && e.line) {
      const L = e.line, m = L.xs.length, fwd = L.from === a;
      for (let k = 0; k < m - 1; k++) { const q = fwd ? k : m - 1 - k; xs.push(L.xs[q]); ys.push(L.ys[q]); }
    } else { xs.push(G.px[a]); ys.push(G.py[a]); }
  }
  let room = offset(union([normalise(pathOf(xs, ys))]), -s.cellGap * U / 2);
  if (c.holes.length) room = diff(room, offset(mapPaths(c.holes, viewTo).map(normalise), s.cellGap * U / 2));
  if (!room.length) return null;
  if (coarse) return largest(room);
  // every line that comes near, whichever corner it runs through, and every figure made before:
  // a cell that folded over another still gets only what is free
  const B = boundsOf(room), bands = [];
  if (s.vineStyle !== 'none') for (const l of G.lines) {
    if (l.x0 > B[2] || l.x1 < B[0] || l.y0 > B[3] || l.y1 < B[1]) continue;
    if (!l.band) l.band = offset([pathOf(l.xs, l.ys)], l.h + s.vineGap * U, 'round', 'round');
    for (const q of l.band) if (room.some(p => meet(p, q))) bands.push(q);
  }
  if (bands.length) room = diff(room, bands);
  const taken = ROOMS.filter(q => q.b[0] < B[2] && q.b[2] > B[0] && q.b[1] < B[3] && q.b[3] > B[1] && room.some(p => meet(p, q.path))).map(q => q.path);
  if (taken.length) room = diff(room, taken);
  if (s.roundCells > 0) room = offset(offset(room, -s.roundCells * U, 'round'), s.roundCells * U, 'round');
  return largest(room);
}

function boundsOf(paths) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of paths) { const q = boxOfP(p); b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); }
  return b;
}

// Whether two closed paths cross, or one lies in the other.
function meet(A, B) {
  const PIP = ClipperLib.Clipper.PointInPolygon;
  if (PIP(A[0], B) || PIP(B[0], A)) return true;
  for (let i = 0, n = A.length, j = n - 1; i < n; j = i++) {
    const a = A[j], b = A[i], x0 = Math.min(a.X, b.X), x1 = Math.max(a.X, b.X), y0 = Math.min(a.Y, b.Y), y1 = Math.max(a.Y, b.Y);
    for (let k = 0, m = B.length, l = m - 1; k < m; l = k++) {
      const c = B[l], d = B[k];
      if ((c.X < x0 && d.X < x0) || (c.X > x1 && d.X > x1) || (c.Y < y0 && d.Y < y0) || (c.Y > y1 && d.Y > y1)) continue;
      const s1 = (b.X - a.X) * (c.Y - a.Y) - (b.Y - a.Y) * (c.X - a.X), s2 = (b.X - a.X) * (d.Y - a.Y) - (b.Y - a.Y) * (d.X - a.X);
      const s3 = (d.X - c.X) * (a.Y - c.Y) - (d.Y - c.Y) * (a.X - c.X), s4 = (d.X - c.X) * (b.Y - c.Y) - (d.Y - c.Y) * (b.X - c.X);
      if (s1 * s2 <= 0 && s3 * s4 <= 0) return true;
    }
  }
  return false;
}

function largest(paths) {
  let best = null, ba = 0;
  for (const p of paths) { const a = ClipperLib.Clipper.Area(p); if (a > ba) { ba = a; best = p; } }
  if (!best || ba < 0.02 * CS * CS) return null;
  const q = ClipperLib.Clipper.CleanPolygon(best, 8);
  return q.length > 2 ? q : null;
}

function ringOf(path) { return [path.map(q => q.X / CS), path.map(q => q.Y / CS)]; }

function depthIn(X, Y, x, y) {
  let d2 = Infinity;
  for (let i = 0, n = X.length, j = n - 1; i < n; j = i++) {
    const ex = X[i] - X[j], ey = Y[i] - Y[j], t = clamp(((x - X[j]) * ex + (y - Y[j]) * ey) / (ex * ex + ey * ey || 1), 0, 1);
    const dx = X[j] + ex * t - x, dy = Y[j] + ey * t - y;
    d2 = Math.min(d2, dx * dx + dy * dy);
  }
  return inRing(X, Y, x, y) ? Math.sqrt(d2) : -Math.sqrt(d2);
}

// The place in a room furthest from its walls, and how far that is.
function poleOf(X, Y) {
  const M = moments(X, Y);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < X.length; i++) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
  let bx = M ? M.cx : (x0 + x1) / 2, by = M ? M.cy : (y0 + y1) / 2, bd = depthIn(X, Y, bx, by), st = Math.min(x1 - x0, y1 - y0) / 4;
  if (bd < 0) for (let j = 1; j < 8; j++) for (let i = 1; i < 8; i++) {
    const x = mix(x0, x1, i / 8), y = mix(y0, y1, j / 8), d = depthIn(X, Y, x, y);
    if (d > bd) { bd = d; bx = x; by = y; }
  }
  for (let k = 0; k < 40 && st > 0.02; k++) {
    let ox = bx, oy = by;
    for (let a = 0; a < 8; a++) {
      const x = ox + st * Math.cos(a * Math.PI / 4), y = oy + st * Math.sin(a * Math.PI / 4), d = depthIn(X, Y, x, y);
      if (d > bd + 1e-6) { bd = d; bx = x; by = y; }
    }
    if (ox === bx && oy === by) st /= 2;
  }
  return [bx, by, bd];
}

// How far from (x, y) that way the wall is.
function wallAt(X, Y, x, y, dx, dy) {
  let best = Infinity;
  for (let i = 0, n = X.length, j = n - 1; i < n; j = i++) {
    const ex = X[i] - X[j], ey = Y[i] - Y[j], den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const wx = X[j] - x, wy = Y[j] - y, t = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
    if (t > 1e-6 && u >= 0 && u <= 1 && t < best) best = t;
  }
  return best;
}

////////////////////////////////////////////////////////////////////////////////////////
// Figures
//
// Every figure is given its room K: the polygon the middle of the pen may reach (X, Y), the
// same as a Clipper path a half nib larger (path), the place deepest in it (cx, cy) and how
// deep (r), the way from the line it stands on (ax, ay) and where it stands (bx, by).

function darkAt(x, y) {
  const s = settings, q = viewFrom(x, y), a = rad(s.toneAngle), c = Math.cos(a), d = Math.sin(a);
  let t = s.tone / 100;
  t += s.toneGrad / 100 * 0.5 * ((q[0] - PIC.cx) * c + (q[1] - PIC.cy) * d) / (Math.abs(c) * PIC.hw + Math.abs(d) * PIC.hh);
  t += s.stain / 100 * (noise2(q[0] / 55, q[1] / 55, 311) - 0.5);
  return clamp(t, 0, 1);
}

function solidIn(paths) {
  const nib = penW(PEN), inner = offset(paths, -nib / 2);
  touchThin(paths, inner, nib / 2, true);
  if (!inner.length) return;
  for (const p of inner) emitPath(p, true);
  scanFill(inner, Math.max(0.05, settings.fillPct / 100 * nib), settings.fillAngle, true);
}

function hatchedIn(paths, gap, ang) {
  const inner = offset(paths, -penW(PEN) / 2);
  if (!inner.length) return;
  for (const p of inner) emitPath(p, true);
  scanFill(inner, gap, ang, true);
}

function cutEmit(K, xs, ys) { for (const [x, y] of clipToRing(xs, ys, K.X, K.Y)) emit(x, y, x.length); }

function outlineOf(K) { emit([...K.X, K.X[0]], [...K.Y, K.Y[0]], K.X.length + 1); }

// The room as few corners as it has: what a whirl or a string figure is drawn on.
function cornersOf(K) {
  const X = K.X, Y = K.Y, n = X.length;
  // from its sharpest corner round
  let at = 0, best = -1;
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, b = (i + 1) % n, ux = X[i] - X[a], uy = Y[i] - Y[a], vx = X[b] - X[i], vy = Y[b] - Y[i];
    const t = Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy));
    if (t > best) { best = t; at = i; }
  }
  const xs = [], ys = [];
  for (let i = 0; i <= n; i++) { xs.push(X[(at + i) % n]); ys.push(Y[(at + i) % n]); }
  const m = simplify(xs, ys, n + 1, Math.max(0.06, 0.07 * K.r)) - 1;
  return [xs.slice(0, m), ys.slice(0, m)];
}

const FIGURES = {
  // the room again and again inwards
  nested(K) {
    let cur = [pathOf(K.X, K.Y)];
    for (let k = 0; k < 200 && cur.length; k++) { for (const p of cur) emitPath(p, true); cur = offset(cur, -K.gap); }
  },
  // one line that follows itself round: every corner a step along the side before it
  whirl(K) {
    const [X, Y] = cornersOf(K), n = X.length;
    if (n < 3) return;
    if (K.flip) { X.reverse(); Y.reverse(); }
    outlineOf(K);
    let vx = X.slice(), vy = Y.slice();
    const xs = [vx[0]], ys = [vy[0]], st = K.gap * 1.7;
    for (let k = 0; k < 400; k++) {
      let sum = 0;
      const wx = [], wy = [];
      for (let i = 0; i < n; i++) {
        const ax = i ? vx[i] : vx[0], ay = i ? vy[i] : vy[0], j = (i + 1) % n, bx = j ? vx[j] : (wx[0] ?? vx[0]), by = j ? vy[j] : (wy[0] ?? vy[0]);
        const d = Math.hypot(bx - ax, by - ay), t = Math.min(0.5, st / (d || 1));
        sum += d;
        wx.push(mix(ax, bx, t)); wy.push(mix(ay, by, t));
      }
      for (let i = 0; i < n; i++) { xs.push(wx[i]); ys.push(wy[i]); }
      vx = wx; vy = wy;
      if (sum < n * st * 1.5) break;
    }
    cutEmit(K, xs, ys);
  },
  // at every corner, lines from one side to the next: each corner cut by a parabola
  strings(K) {
    const [X, Y] = cornersOf(K), n = X.length;
    outlineOf(K);
    if (n < 3) return;
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n, c = (i + 1) % n;
      const l = Math.min(Math.hypot(X[i] - X[a], Y[i] - Y[a]), Math.hypot(X[c] - X[i], Y[c] - Y[i])), k = Math.floor(l / (K.gap * 1.9));
      for (let j = 1; j < k; j++) {
        const t = j / k, p = [mix(X[a], X[i], t), mix(Y[a], Y[i], t)], q = [mix(X[i], X[c], t), mix(Y[i], Y[c], t)];
        const f = j % 2 ? [p, q] : [q, p];
        cutEmit(K, [f[0][0], f[1][0]], [f[0][1], f[1][1]]);
      }
    }
    // and the same corners once more, small, in the middle
    for (let f = 0.42; f * K.r > K.gap * 0.5; f -= K.gap / K.r) {
      const xs = X.map(x => K.cx + (x - K.cx) * f), ys = Y.map(y => K.cy + (y - K.cy) * f);
      cutEmit(K, [...xs, xs[0]], [...ys, ys[0]]);
    }
  },
  rings(K) {
    outlineOf(K);
    const far = Math.max(...K.X.map((x, i) => Math.hypot(x - K.cx, K.Y[i] - K.cy)));
    // the circle that just fits is one of them
    const g = K.r / Math.max(1, Math.round(K.r / K.gap));
    for (let r = g; r < far; r += g) roundIn(K, K.cx, K.cy, r);
    emitDot(K.cx, K.cy);
  },
  arcs(K) {
    outlineOf(K);
    const far = Math.max(...K.X.map((x, i) => Math.hypot(x - K.bx, K.Y[i] - K.by)));
    for (let r = K.gap * 1.2; r < far; r += K.gap) roundIn(K, K.bx, K.by, r);
  },
  sunburst(K) { const r0 = Math.max(K.gap, 0.24 * K.r); raysIn(K, K.cx, K.cy, r0 + K.gap * 0.6); for (let r = r0; r > 0.2; r -= K.gap) circleAt(K.cx, K.cy, r); outlineOf(K); },
  fan(K) { outlineOf(K); raysIn(K, K.bx, K.by, 0); },
  steps(K) { outlineOf(K); scanFill([pathOf(K.X, K.Y)], K.gap, deg(Math.atan2(K.ay, K.ax)) + 90, true); },
  chevrons(K) {
    outlineOf(K);
    const far = 3 * K.size, a = rad(52), ux = K.ax, uy = K.ay, c = Math.cos(a), d = Math.sin(a), g = K.gap / Math.sin(a);
    for (let t = -K.size; t < 2.5 * K.size; t += g) {
      const x = K.bx + ux * t, y = K.by + uy * t;
      cutEmit(K, [x - far * (ux * c - uy * d), x, x - far * (ux * c + uy * d)], [y - far * (uy * c + ux * d), y, y - far * (uy * c - ux * d)]);
    }
  },
  // split along its middle, the side away from the light the darker
  facets(K) {
    const L = 4 * K.size, ux = K.ax, uy = K.ay, nx = -uy, ny = ux, cx = K.bx, cy = K.by, dir = Math.atan2(uy, ux);
    const half = sg => inter([K.path], [normalise(pathOf([cx - ux * L, cx + ux * L, cx + ux * L + sg * nx * L, cx - ux * L + sg * nx * L], [cy - uy * L, cy + uy * L, cy + uy * L + sg * ny * L, cy - uy * L + sg * ny * L]))]);
    const az = rad(settings.lightAz), lit = nx * Math.cos(az) + ny * Math.sin(az) > 0 ? 1 : -1;
    const dark = half(-lit), light = half(lit);
    if (K.solid) solidIn(dark); else hatchedIn(dark, K.gap * 0.85, deg(dir) - lit * 50);
    if (K.solid && K.dark < 0.42) { for (const p of offset(light, -penW(PEN) / 2)) emitPath(p, true); } else hatchedIn(light, K.gap * (K.solid ? 1.25 : 2), deg(dir) + lit * 50);
  },
  solid(K) { solidIn([K.path]); },
  hatched(K) { hatchedIn([K.path], K.gap, settings.fillAngle); },
  disc(K) {
    outlineOf(K);
    const r = Math.min(0.62 * K.r, 2.6 * U);
    if (r < penW(PEN)) { emitDot(K.cx, K.cy); return; }
    for (let q = r; q > 0; q -= settings.fillPct / 100 * penW(PEN)) circleAt(K.cx, K.cy, q);
    emitDot(K.cx, K.cy);
  },
  // a star of long and short points, one side of each in shade
  compass(K) {
    const n = starPoints(K), a0 = Math.atan2(-K.ay, -K.ax), ri = 0.36 * K.r, tips = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + 2 * Math.PI * i / n, short = n > 5 && n % 2 === 0 && i % 2 === 1;
      tips.push([a, Math.min(wallAt(K.X, K.Y, K.cx, K.cy, Math.cos(a), Math.sin(a)), 1.9 * K.r) * (short ? 0.66 : 1)]);
    }
    const at = (a, r) => [K.cx + r * Math.cos(a), K.cy + r * Math.sin(a)], az = rad(settings.lightAz);
    for (const [a, L] of tips) for (const sg of [-1, 1]) {
      const T = [at(0, 0), at(a, L), at(a + sg * Math.PI / n, ri)], p = [normalise(pathOf(T.map(q => q[0]), T.map(q => q[1])))];
      if (sg * Math.sin(a - az) > 0) { if (K.solid || K.r < 4 * K.gap) solidIn(p); else hatchedIn(p, K.gap * 0.7, deg(a) + 60 * sg); }
      else emit([T[1][0], T[2][0]], [T[1][1], T[2][1]], 2);
    }
    if (K.r > 5 * K.gap) for (const f of [0.7, 0.7 + K.gap / K.r]) ringBetween(K, f * K.r, tips, ri, n);
    outlineOf(K);
  },
  // separate kites round the middle
  kites(K) {
    const n = starPoints(K), a0 = Math.atan2(-K.ay, -K.ax), g = Math.max(K.gap * 0.6, 1.6 * penW(PEN));
    outlineOf(K);
    for (let i = 0; i < n; i++) {
      const a = a0 + 2 * Math.PI * i / n, L = Math.min(wallAt(K.X, K.Y, K.cx, K.cy, Math.cos(a), Math.sin(a)), 1.9 * K.r), w = Math.PI / n, m = 0.62 * Math.min(L, K.r * 1.2) / Math.cos(w);
      const q = [[0, 0], [m, -w], [L, 0], [m, w]].map(([r, b]) => [K.cx + r * Math.cos(a + b), K.cy + r * Math.sin(a + b)]);
      let p = inter(offset([normalise(pathOf(q.map(v => v[0]), q.map(v => v[1])))], -g / 2), [K.path]);
      if (K.solid && i % 2) solidIn(p);
      else for (let k = 0; k < 60 && p.length; k++) { p = offset(p, k ? -K.gap : -penW(PEN) / 2); for (const r of p) emitPath(r, true); }
    }
  },
  // rings cut in sectors, every other field black
  dartboard(K) {
    const n = 2 * starPoints(K), m = clamp(Math.round(K.r / Math.max(2.2 * U, 5 * penW(PEN))), 1, 9), far = Math.max(...K.X.map((x, i) => Math.hypot(x - K.cx, K.Y[i] - K.cy)));
    const a0 = Math.atan2(-K.ay, -K.ax) - Math.PI / n, R = [0];
    for (let j = 1; j <= m; j++) R.push(K.r * Math.pow(j / m, 0.8));
    R.push(far + 1);
    outlineOf(K);
    for (let j = 0; j + 1 < R.length; j++) {
      if (j) roundIn(K, K.cx, K.cy, R[j]);
      for (let i = 0; i < n; i++) {
        if ((i + j) % 2) continue;
        const b0 = a0 + 2 * Math.PI * i / n, b1 = b0 + 2 * Math.PI / n, k = Math.max(2, Math.ceil((b1 - b0) / rad(5))), xs = [], ys = [];
        for (let q = 0; q <= k; q++) { const a = mix(b0, b1, q / k); xs.push(K.cx + R[j + 1] * Math.cos(a)); ys.push(K.cy + R[j + 1] * Math.sin(a)); }
        for (let q = k; q >= (R[j] ? 0 : k); q--) { const a = mix(b0, b1, q / k); xs.push(K.cx + R[j] * Math.cos(a)); ys.push(K.cy + R[j] * Math.sin(a)); }
        const p = inter([normalise(pathOf(xs, ys))], [K.path]);
        if (K.solid) solidIn(p); else hatchedIn(p, K.gap * 0.7, deg((b0 + b1) / 2) + 90);
      }
    }
  },
};

function deg(a) { return a * 180 / Math.PI; }

function starPoints(K) { const n = Math.round(settings.starN); return n >= 3 ? n : 5 + Math.floor(K.rnd() * 5); }

function roundIn(K, cx, cy, r) {
  const n = Math.max(32, Math.min(240, Math.ceil(r * 10))), xs = [], ys = [];
  // from outside the room, if any of the circle is: then no piece is cut where it starts
  let a0 = 0;
  for (let i = 0; i < 24; i++) { const a = 2 * Math.PI * i / 24; if (!inRing(K.X, K.Y, cx + r * Math.cos(a), cy + r * Math.sin(a))) { a0 = a; break; } }
  for (let i = 0; i <= n; i++) { const a = a0 + 2 * Math.PI * (i % n) / n; xs.push(cx + r * Math.cos(a)); ys.push(cy + r * Math.sin(a)); }
  cutEmit(K, xs, ys);
}

// A circle behind a star: only between its points.
function ringBetween(K, r, tips, ri, n) {
  const m = 180, w = Math.PI / n;
  let xs = [], ys = [];
  const flush = () => { if (xs.length > 1) cutEmit(K, xs, ys); xs = []; ys = []; };
  const start = tips[0][0];
  for (let i = 0; i <= m; i++) {
    const a = start + 2 * Math.PI * i / m, j = Math.round((a - start) / (2 * w)) % n, L = tips[j][1], b = Math.abs(a - start - 2 * w * Math.round((a - start) / (2 * w)));
    // where the star's side is at this angle: the chord from its point to the corner between
    const den = L * Math.sin(b) + ri * Math.sin(w - b), side = L * ri * Math.sin(w) / (den || 1);
    if (r > side + 1.2 * penW(PEN)) { xs.push(K.cx + r * Math.cos(a)); ys.push(K.cy + r * Math.sin(a)); } else flush();
  }
  flush();
}

// Rays out of a place to the walls, as close at the walls as the gap; nearer in, every other
// one stops, then every other one of the rest.
function raysIn(K, x, y, r0) {
  let sum = 0;
  const far = Math.max(...K.X.map((v, i) => Math.hypot(v - x, K.Y[i] - y)));
  sum = 0.75 * far;
  const n = 8 * Math.max(1, Math.round(2 * Math.PI * sum / K.gap / 8)), base = Math.atan2(K.ay, K.ax);
  for (let i = 0; i < n; i++) {
    let t = 1;
    while (t < n && i % (t * 2) === 0) t *= 2;
    const a = base + 2 * Math.PI * i / n, dx = Math.cos(a), dy = Math.sin(a), r = Math.max(r0, 0.8 * K.gap * n / t / (2 * Math.PI));
    if (r < far) cutEmit(K, [x + dx * r, x + dx * (far + 1)], [y + dy * r, y + dy * (far + 1)]);
  }
}

function drawFigures(G, coarse, salt) {
  const s = settings;
  G.lines = [];
  for (const e of G.E.values()) {
    const l = e.line;
    if (!l) continue;
    const m = (l.h + s.vineGap * U) * CS;
    l.x0 = Math.min(...l.xs) * CS - m; l.x1 = Math.max(...l.xs) * CS + m; l.y0 = Math.min(...l.ys) * CS - m; l.y1 = Math.max(...l.ys) * CS + m;
    G.lines.push(l);
  }
  const PENS = { rosette: s.rosePen, bud: s.budPen, blade: s.bladePen, rest: s.restPen };
  const LAYS = { rosette: L_ROSE, bud: L_BUD, blade: L_BLADE, rest: L_REST };
  G.cells.forEach((c, ci) => {
    const rnd = rng(5000 + salt * 7919 + ci), X = c.ring.map(i => G.px[i]), Y = c.ring.map(i => G.py[i]);
    if (Math.max(...X) < area.x0 || Math.min(...X) > area.x1 || Math.max(...Y) < area.y0 || Math.min(...Y) > area.y1) return;
    NOTES[c.role]++;
    let want = s[c.role];
    const roll = rnd(), red = rnd() * 100 < s.redBlades, chance = rnd(), flip = rnd() < 0.5;
    if (c.out && s.outFill === 'lines only') return;
    if (want === 'mixed') { const l = c.role === 'rosette' ? ROSETTES : c.role === 'bud' ? BUDS.slice(0, 7) : BLADES; want = l[Math.floor(roll * l.length)]; }
    if (want === 'none') return;
    let room = roomOf(G, c, coarse);
    if (!room) { NOTES.tight++; return; }
    PEN = penIdx(c.out && s.outOnePen ? s.outPen : c.role === 'blade' && red ? s.rosePen : PENS[c.role]);
    LAY = LAYS[c.role];
    const nib = penW(PEN);
    // where it stands and which way it faces
    let [rx, ry] = ringOf(room), [cx, cy, r] = poleOf(rx, ry), bx, by, ax, ay;
    if (c.role === 'blade') {
      const e = G.E.get(edgeKey(c.base[0], c.base[1])).line, m = (e.xs.length - 1) / 2, i = Math.floor(m), f = m - i;
      bx = mix(e.xs[i], e.xs[Math.min(i + 1, e.xs.length - 1)], f); by = mix(e.ys[i], e.ys[Math.min(i + 1, e.ys.length - 1)], f);
      ax = G.px[c.far] - bx; ay = G.py[c.far] - by;
    } else if (c.at !== undefined) { bx = G.px[c.at]; by = G.py[c.at]; ax = cx - bx; ay = cy - by; }
    else { bx = rx[0]; by = ry[0]; ax = cx - bx; ay = cy - by; }
    const L = Math.hypot(ax, ay) || 1;
    ax /= L; ay /= L;
    if (c.role === 'blade' && s.bladeShape !== 'the whole cell') {
      const how = s.bladeShape === 'mixed' ? BLADE_SHAPES[Math.floor(chance * 3)] : s.bladeShape, q = [];
      const w = Math.min(0.4 * L, 1.25 * r);
      if (how === 'kite') for (const [u, v] of [[0, 0], [0.42, 1], [1, 0], [0.42, -1]]) q.push([bx + ax * u * L - ay * v * w, by + ay * u * L + ax * v * w]);
      else if (how === 'triangle') q.push([G.px[c.base[0]], G.py[c.base[0]]], [G.px[c.base[1]], G.py[c.base[1]]], [G.px[c.far], G.py[c.far]]);
      if (q.length) {
        room = largest(inter([room], [normalise(pathOf(q.map(p => p[0]), q.map(p => p[1])))]));
        if (!room) { NOTES.tight++; return; }
        [rx, ry] = ringOf(room); [cx, cy, r] = poleOf(rx, ry);
      }
    }
    const inner = largest(offset([room], -nib / 2)), dark = darkAt(cx, cy);
    if (!inner || r < 1.1 * nib) { if (inRing(rx, ry, cx, cy) && r > nib * 0.45) emitDot(cx, cy); else NOTES.tight++; return; }
    const [KX, KY] = ringOf(inner);
    if (coarse) { emitPath(inner, true); return; }
    const gap = Math.max(nib * 1.25, s.lineGap * U / (0.55 + 0.9 * dark));
    ROOMS.push({ path: room, b: boxOfP(room) });
    const K = { X: KX, Y: KY, path: room, cx, cy, r: r - nib / 2, bx, by, ax, ay, gap, dark, rnd, flip, solid: chance * 100 < s.solids * (0.4 + 1.2 * dark), size: L + r };
    FIGURES[want](K);
    // the stem: from the line to the figure, over the clear paper between
    if (s.stems && s.vineStyle !== 'none' && c.role !== 'rest' && c.from !== -1) {
      const d = wallAt(KX, KY, bx, by, ax, ay);
      if (d < 0.6 * L) { PEN = penIdx(c.out && s.outOnePen ? s.outPen : s.vinePen); LAY = L_VINE; emit([bx, bx + ax * d], [by, by + ay * d], 2); }
    }
  });
}

////////////////////////////////////////////////////////////////////////////////////////
// Everything, in order

let VIEW = { s: 1, cx: 0, cy: 0, dx: 0, dy: 0 };

function viewTo(x, y) { return [VIEW.cx + (x - VIEW.cx) * VIEW.s + VIEW.dx, VIEW.cy + (y - VIEW.cy) * VIEW.s + VIEW.dy]; }
function viewFrom(x, y) { return [VIEW.cx + (x - VIEW.cx - VIEW.dx) / VIEW.s, VIEW.cy + (y - VIEW.cy - VIEW.dy) / VIEW.s]; }

function buildShapes() {
  area = drawArea();
  NOTES = { cells: 0, lines: 0, trees: 0, rosette: 0, bud: 0, blade: 0, rest: 0, tight: 0, capped: false };
  if (area.w < 2 || area.h < 2) return null;
  const s = settings, coarse = !!drag || busy;
  FR.cx = (area.x0 + area.x1) / 2; FR.cy = (area.y0 + area.y1) / 2;
  FR.hw = area.w / 2; FR.hh = area.h / 2; FR.S = Math.min(FR.hw, FR.hh);
  AREAS = [];
  for (let i = 0; i < SLOTS; i++) AREAS.push(penArea(i));
  SINK = makeSink();
  SEED_MIX = Math.imul((s.seed | 0) + 1, 0x2c1b3c6d);
  VIEW = { s: s.zoom / 100, cx: FR.cx, cy: FR.cy, dx: s.moveX, dy: s.moveY };
  PIC = { cx: FR.cx, cy: FR.cy, hw: FR.hw, hh: FR.hh, S: FR.S };

  U = VIEW.s;
  KC = null;
  ANCHORS = pointsParsed().map(([a, b]) => ({ x: PIC.cx + a / 100 * PIC.hw, y: PIC.cy + b / 100 * PIC.hh }));
  const moved = s.zoom !== 100 || s.moveX || s.moveY, { shape, list } = regionsOf();
  if (moved && s.frame !== 'rectangle') KC = convexOf(framePaths());
  CELLS = [];
  ROOMS = [];
  list.forEach((R, i) => {
    R.B = edgesOf(R.paths);
    R.box = { x0: R.B.x0 - 5, y0: R.B.y0 - 5, x1: R.B.x1 + 5, y1: R.B.y1 + 5 };
    const S = placePoints(R, i);
    if (!S.X.length) return;
    evenPoints(R, S);
    const G = makeGraph(R, S);
    growLines(G, i);
    shapeLines(G);
    for (const c of G.cells) CELLS.push([c.ring.map(k => G.px[k]), c.ring.map(k => G.py[k])]);
    NOTES.cells += G.cells.length; NOTES.lines += G.paths.filter(p => p.xs).length; NOTES.trees += G.trees || 0;
    drawLines(G, penIdx(R.out && s.outOnePen ? s.outPen : s.vinePen), coarse);
    drawFigures(G, coarse, i);
  });
  if (shape && s.shapeLine) {
    PEN = penIdx(s.shapePen); LAY = L_SHAPE;
    for (const p of mapPaths(shape, viewTo)) emitPath(p, true);
  }
  KC = null;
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

function scanEdges(paths, ca, sa) {
  const E = [], H = [];
  let vmin = Infinity, vmax = -Infinity;
  for (const p of paths) {
    const n = p.length;
    for (let i = 0; i < n; i++) {
      const P0 = p[i], P1 = p[(i + 1) % n];
      const x0 = P0.X / CS, y0 = P0.Y / CS, x1 = P1.X / CS, y1 = P1.Y / CS;
      const u0 = x0 * ca + y0 * sa, v0 = -x0 * sa + y0 * ca, u1 = x1 * ca + y1 * sa, v1 = -x1 * sa + y1 * ca;
      if (v0 < vmin) vmin = v0; if (v0 > vmax) vmax = v0;
      if (v1 < vmin) vmin = v1; if (v1 > vmax) vmax = v1;
      if (v0 === v1) { H.push([v0, Math.min(u0, u1), Math.max(u0, u1)]); continue; }
      if (v0 < v1) E.push([v0, v1, u0, u1]); else E.push([v1, v0, u1, u0]);
    }
  }
  E.sort((p, q) => p[0] - q[0]);
  return { E, H, vmin, vmax };
}

function crossings(E, vs) {
  let active = [], ei = 0;
  const out = [];
  for (const v of vs) {
    while (ei < E.length && E[ei][0] <= v) active.push(E[ei++]);
    active = active.filter(e => e[1] > v);
    const xs = [];
    for (const e of active) if (e[0] <= v) xs.push(e[2] + (v - e[0]) * (e[3] - e[2]) / (e[1] - e[0]));
    xs.sort((p, q) => p - q);
    out.push(xs);
  }
  return out;
}

// Passes across the shape at the angle asked, gap mm apart on a grid shared by the whole
// sheet, joined into trains back and forth — no longer than `trainMax` metres of line.
function scanFill(paths, gap, angDeg, trains) {
  const most = settings.trainMax >= 50 ? Infinity : settings.trainMax * 1000;
  if (most <= 0) trains = false;
  const a = rad(angDeg), ca = Math.cos(a), sa = Math.sin(a);
  const { E, vmin, vmax } = scanEdges(paths, ca, sa);
  if (!E.length) return;
  const k0 = Math.ceil(vmin / gap), k1 = Math.floor(vmax / gap), vs = [];
  for (let k = k0; k <= k1; k++) vs.push(k * gap);
  const X = crossings(E, vs), rows = [];
  vs.forEach((v, i) => {
    const xs = X[i], row = [];
    for (let j = 0; j + 1 < xs.length; j += 2) if (xs[j + 1] - xs[j] > 1e-4) row.push({ a: xs[j], b: xs[j + 1], next: null, prevN: 0, nextN: 0, used: false });
    rows.push({ v, segs: row });
  });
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
      let pts = [], run = 0;
      while (seg && !seg.used) {
        seg.used = true;
        const v = rows[kk].v, from = dir > 0 ? seg.a : seg.b, to = dir > 0 ? seg.b : seg.a;
        if (pts.length) {
          const last = pts[pts.length - 1], first = back(from, v);
          const hop = Math.hypot(first[0] - last[0], first[1] - last[1]);
          if (hop > reach || run + hop + seg.b - seg.a > most) { emitPts(pts); pts = []; run = 0; }
          else run += hop;
        }
        pts.push(back(from, v), back(to, v));
        run += seg.b - seg.a;
        const nx = seg.next;
        if (!nx || nx.used) break;
        seg = nx; kk++; dir = -dir;
      }
      emitPts(pts);
    }
  }
}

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
  if (KC && n > 1) {
    const K = KC;
    KC = null;
    for (const [x, y] of clipConvex([[xs.slice(0, n), ys.slice(0, n)]], K)) emit(x, y, x.length);
    KC = K;
    return;
  }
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
  if (x < A.x0 || x > A.x1 - EPS || y < A.y0 || y > A.y1 || SINK.ink.length > MAX_STROKES || (KC && inFrame(x, y) < 0)) return;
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
  PEN = first === undefined ? penIdx(settings.vinePen) : first; LAY = L_GUIDES;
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

// The margin, the middles of the layers, their cuts and where the cut guides stand. Never plotted.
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
// While a slider or the mouse is busy the figures are drawn as outlines only.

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
  try { return new Set(JSON.parse(localStorage.getItem('p5js31-folded') || '[]')); }
  catch (e) { return new Set(); }
}

function saveFolded(set) {
  try { localStorage.setItem('p5js31-folded', JSON.stringify([...set])); } catch (e) { /* no storage */ }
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
