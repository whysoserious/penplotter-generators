////////////////////////////////////////////////////////////////////////////////////////
// Chamfer glyphs — black bands cut by a lattice of 45°
//
// A strip of black is cut into by white: notches from its edges, wedges and mountains,
// diagonal bars, chamfered blocks, octilinear strokes. Every corner of every cut stands on
// one lattice and every slope is 45°, so the cuts read as letters of one alphabet nobody
// can read. Thin white kerfs run along some of the cuts at a fixed distance — inlines, as a
// signwriter would call them — or slash across the black; inside a cut a black island may
// be left, a kerf away from its walls; corners are rounded by a fraction of a millimetre.
//
// The strips are laid out as a specimen sheet of bands with codes under them, as a long
// receipt tape cut into columns printed side by side, as a round logo of rings bent round a
// middle, as a grid of tiles, or as one poster. The black is filled with the pen as the
// other generators fill it: the shape is pulled in by half a nib, gone round once, and
// crossed by passes 85 % of a nib apart — each on its own, or joined into trains wherever the
// next pass starts beside the end of the last. Or hatched, cross-hatched, ringed, or only outlined.
//
// The shapes are polygons put together and cut by Clipper (Angus Johnson, Boost licence),
// in micrometres, so every kerf is as wide as it was asked to be.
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
  'red marker':    { col: '#d9342a', w: 3 },
  'silver marker': { col: '#adb1b7', w: 3 },
  'white marker':  { col: '#f7f6f1', w: 3 },
  'other':         { col: '#2a5bd7', w: 0.35 },
};
const KINDS = Object.keys(PEN_KINDS);
const SLOTS = 6;
const NIBS = [0.25, 0.35, 0.5, 1];

const LAYOUTS = ['bands', 'tape', 'round logo', 'grid', 'poster'];
const FILLS = ['solid', 'hatched', 'cross-hatched', 'rings', 'outline'];
const LINE_KINDS = ['straight', 'dashed', 'dotted', 'waves', 'zigzag', 'steps', 'loops'];
const SYMS = ['none', 'mirror ↔', 'mirror ↕', 'mirror both', 'turned 180°'];
const ACCENTS = ['none', 'islands', 'cuts', 'whole panels', 'labels'];
const ENDS = ['flat', 'round'];
const TEARS = ['none', 'line', 'dashes', 'perforation', 'zigzag'];
const TAPE_RUNS = ['down, columns side by side', 'across, rows one under another'];
const TAPE_FLOWS = ['cut where the column ends', 'whole sections'];
const TAPE_EDGES = ['none', 'lines', 'dots'];
const LOGO_MIDDLES = ['glyph', 'disc', 'rings of kerf', 'empty'];
const BORDERS = ['none', 'line', 'double'];
const FRAMES = ['rectangle', 'rounded', 'disc', 'ellipse', 'hexagon', 'diamond', 'arch'];
const MARK_AT = ['sheet', 'picture'];

// What goes on the sheet.
const LAYERS = [
  { id: 'black', label: 'black shapes', pen: 'shapePen' },
  { id: 'accent', label: 'accent shapes', pen: 'accentPen' },
  { id: 'labels', label: 'labels', pen: 'labelPen' },
  { id: 'tears', label: 'tears and tape edges', pen: 'tearPen' },
  { id: 'border', label: 'border', pen: 'borderPen' },
  { id: 'guides', label: 'cut guides', pen: 'shapePen' },
];
const L_BLACK = 0, L_ACCENT = 1, L_LABELS = 2, L_TEARS = 3, L_BORDER = 4, L_GUIDES = 5;

const CS             = 1000;       // Clipper units to the millimetre: micrometres
const MAX_STROKES    = 400_000;
const BUSY_STROKES   = 60_000;
const MAX_PANELS     = 400;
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
  paper: 'A4',
  orientation: 'portrait',
  customUnit: 'mm',        // how the custom size is typed; it is kept in mm
  customW: 580,            // mm
  customH: 58,
  margin: 15,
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
  pen6Kind: 'red',   pen6W: 0.5,  pen6Col: '#c8261d',
  shapePen: 1,
  accentPen: 2,
  labelPen: 1,
  tearPen: 1,
  borderPen: 1,
  inkMix: true,            // the preview shows inks through one another

  seed: 17,
  rolls: '',               // panels rolled again by a click: "index:times,…"

  // how the panels are laid out
  layout: 'bands',
  bands: 5,
  bandCols: 1,
  gridRows: 5,
  gridCols: 4,
  gap: 3,                  // mm between two panels, their labels apart
  colGap: 8,               // mm between two columns of panels

  // the tape
  tapeW: 58,               // mm — till rolls are 57/58 and 80 mm
  tapeRun: 'down, columns side by side',
  tapeCols: 0,             // 0 — as many as fit
  tapeGap: 10,             // mm between two strips
  tapeFlow: 'cut where the column ends',
  secMin: 35,              // mm — a section of the tape, shortest
  secMax: 110,             // mm — and longest
  tear: 'dashes',
  tearGap: 3,              // mm kept clear round a tear
  tapeHead: true,
  headText: '*** CHAMFER TAPE ***|NO {seed}|{date}',
  tapeFoot: true,
  footText: 'TOTAL {count} SECTIONS|THANK YOU',
  barcode: true,
  tapeEdges: 'none',

  // the round logo
  logoSize: 96,            // % of the picture's short side
  rings: 2,
  ringW: 18,               // mm
  ringGap: 2.5,            // mm
  ringRepeat: 6,           // the ring is so many copies of one panel
  ringMirror: true,        // every other copy mirrored
  logoRim: 1.6,            // mm — a black rim round it all; 0 none
  logoText: true,
  logoWords: 'L01 · 1/4 · M7 ·',
  logoTextSize: 5,         // mm
  logoMiddle: 'glyph',
  logoSym: 'mirror both',

  // the glyphs
  module: 2.5,             // mm — one step of the lattice
  white: 38,               // % of a panel cut away, about
  ramp: 60,                // % — the first panel this much plainer, the last this much busier
  sizeMin: 35,             // % of the panel's height — the smallest cut
  sizeMax: 130,            // % — the largest
  wNotch: 5,               // how often each kind of cut is chosen
  wWedge: 3,
  wDiag: 4,
  wBlock: 4,
  wStroke: 3,
  edgeOpen: 55,            // % of the blocks and strokes that run out of an edge
  chamfer: 3,              // lattice steps — the most a corner is cut off
  symmetry: 'none',
  invert: false,           // the cuts black on white

  // kerfs, islands, corners
  kerf: 0.8,               // mm — the width of a thin white line
  inlines: 2,              // white lines along a cut, a kerf off it, per panel
  inlineGap: 1.4,          // mm between the cut and its inline
  inlineEnds: 'round',
  slashes: 1,              // thin white diagonals across the black, per panel
  islands: 30,             // % of the cuts that keep a black island inside
  round: 0.5,              // mm — the black's outer corners rounded
  roundIn: 0,              // mm — its inner corners; a kerf narrower than twice this closes
  panelRound: 1.2,         // mm — the corners of a panel

  // the ink
  fill: 'solid',
  fillPct: 85,             // % of the nib from one pass to the next
  trainMax: 0,             // m — the longest run of passes drawn without a lift; 0 each alone, 50 no end
  fillAngle: 0,            // ° — the passes; 0 along the bands
  hatchGap: 1.2,           // mm
  crossAngle: 90,          // ° between the two hatchings
  outlineToo: true,        // hatchings get the outline too
  hatchLine: 'straight',   // what a line of the hatching is
  waveLen: 3,              // mm — one wave, a dash and its gap, dot to dot
  waveAmp: 0.6,            // mm — how far a wave swings off its line
  dashPct: 50,             // % of the period a dash is
  lineShift: false,        // every other line shifted by half a period
  outlineW: 0,             // mm — how wide the outline is; up to the nib — one pass
  outlinePen: 0,           // the black's outline in a pen of its own; 0 — the shapes' pen
  accent: 'none',
  accentShare: 30,         // %

  // labels
  labels: true,
  labelSize: 2.6,          // mm — the height of a capital
  labelWeight: 0.45,       // mm — 0: one stroke of the pen
  labelLeft: 'L{nn}',
  labelMid: '{frac}',
  labelRight: 'M{m}',
  labelAbove: false,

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
  { label: 'Specimen: five bands, plain to busy', s: {} },
  { label: 'Specimen: eight thin bands', s: { bands: 8, module: 2, ramp: 30, white: 34, labelSize: 2.2 } },
  { label: 'Specimen: two columns of bands', s: { bands: 7, bandCols: 2, module: 2, colGap: 6, ramp: 0 } },
  { label: 'Big cuts, few of them', s: { bands: 3, sizeMin: 70, sizeMax: 160, wStroke: 0, wBlock: 2, inlines: 1, ramp: 0 } },
  { label: 'Busy: strokes and blocks', s: { bands: 4, white: 46, sizeMin: 20, sizeMax: 70, wStroke: 6, wBlock: 6, wNotch: 2, inlines: 4, islands: 50, ramp: 0 } },
  { label: 'Mirrored glyphs', s: { symmetry: 'mirror ↔', bands: 5, ramp: 20 } },
  { label: 'Turned glyphs', s: { symmetry: 'turned 180°', bands: 5, ramp: 20, wDiag: 6 } },
  { label: 'Inlines everywhere', s: { inlines: 6, slashes: 3, inlineGap: 1.1, kerf: 0.7 } },
  { label: 'Red islands', s: { accent: 'islands', islands: 65, accentShare: 70 } },
  { label: 'Red cuts, a kerf in', s: { accent: 'cuts', accentShare: 35 } },
  { label: 'One band in red', s: { accent: 'whole panels', accentShare: 25 } },
  { label: 'Black on white — the cuts inked', s: { invert: true, white: 30, inlines: 0, slashes: 0 } },
  { label: 'Hatched (a quicker plot)', s: { fill: 'hatched', hatchGap: 0.9, fillAngle: 45 } },
  { label: 'Cross-hatched', s: { fill: 'cross-hatched', hatchGap: 1.3, fillAngle: 45 } },
  { label: 'Rings round every shape', s: { fill: 'rings', hatchGap: 1.1 } },
  { label: 'Outlines only', s: { fill: 'outline', round: 0.3 } },
  { label: 'Wide outlines, nothing inside', s: { fill: 'outline', outlineW: 1.2, module: 3, kerf: 1, round: 0.4 } },
  { label: 'Hatched inside a red 1 mm outline', s: { fill: 'hatched', hatchGap: 1.1, fillAngle: 45, outlinePen: 4, outlineW: 1 } },
  { label: 'Waves', s: { fill: 'hatched', hatchLine: 'waves', hatchGap: 1, waveLen: 3, waveAmp: 0.45 } },
  { label: 'Zigzag at 45°', s: { fill: 'hatched', hatchLine: 'zigzag', hatchGap: 1.2, waveLen: 2.5, waveAmp: 0.625, outlineW: 0.7 } },
  { label: 'Steps, every other shifted', s: { fill: 'hatched', hatchLine: 'steps', hatchGap: 1.5, waveLen: 2.5, waveAmp: 0.4, lineShift: true } },
  { label: 'Loops', s: { fill: 'hatched', hatchLine: 'loops', hatchGap: 1.6, waveLen: 1.6, waveAmp: 0.6, fillAngle: 45 } },
  { label: 'Dashes laid as bricks', s: { fill: 'hatched', hatchLine: 'dashed', hatchGap: 0.8, waveLen: 3, dashPct: 70, lineShift: true } },
  { label: 'Dots, stippled', s: { fill: 'hatched', hatchLine: 'dotted', hatchGap: 0.9, waveLen: 1.04, lineShift: true, bands: 3 } },
  { label: 'Cross-hatched waves', s: { fill: 'cross-hatched', hatchLine: 'waves', hatchGap: 1.6, waveLen: 4, waveAmp: 0.5, fillAngle: 45 } },
  { label: 'Receipt tape, 58 mm', s: { layout: 'tape' } },
  { label: 'Receipt tape, 80 mm, whole sections', s: { layout: 'tape', tapeW: 80, tapeFlow: 'whole sections', tear: 'zigzag', module: 3 } },
  { label: 'One long ribbon cut into strips', s: { layout: 'tape', tapeW: 40, labels: false, tear: 'none', tapeHead: false, tapeFoot: false, secMin: 60, secMax: 200, tapeGap: 5, ramp: 0 } },
  { label: 'Tape across, rows one under another', s: { layout: 'tape', tapeRun: 'across, rows one under another', tapeW: 44, tear: 'perforation', tapeHead: false } },
  { label: 'Round logo: two rings and a glyph', s: { layout: 'round logo' } },
  { label: 'Round logo: three rings, no words', s: { layout: 'round logo', rings: 3, ringW: 14, logoText: false, ringRepeat: 8, logoMiddle: 'disc' } },
  { label: 'Round logo: one fat ring, words round it', s: { layout: 'round logo', rings: 1, ringW: 34, ringRepeat: 4, logoMiddle: 'rings of kerf', logoTextSize: 6.5 } },
  { label: 'Round logo in red and black', s: { layout: 'round logo', accent: 'islands', islands: 60, accentShare: 80 } },
  { label: 'Grid of tiles', s: { layout: 'grid', gridRows: 5, gridCols: 4, gap: 4, colGap: 6, ramp: 0, module: 2 } },
  { label: 'Grid of mirrored tiles', s: { layout: 'grid', gridRows: 6, gridCols: 5, gap: 4, colGap: 5, ramp: 0, module: 2, symmetry: 'mirror both', labels: false } },
  { label: 'Poster: one glyph', s: { layout: 'poster', module: 6, kerf: 1.6, inlineGap: 3, round: 1, labelSize: 5, labelWeight: 0.9, ramp: 0 } },
  { label: 'Fine lattice', s: { module: 1.6, kerf: 0.6, inlineGap: 1, bands: 6 } },
  { label: 'Coarse lattice', s: { module: 5, kerf: 1.2, inlineGap: 2.2, round: 0.8, bands: 4 } },
];

const SCENE_KEEPS = ['paper', 'orientation', 'customUnit', 'customW', 'customH', 'margin', 'paperTone', 'paperColor', 'cropMarks', 'cropMarkAt',
  'cropMarkGap', 'inkMix', 'optimiseOrder', 'joinStrokes', 'wetSafe', 'dryTime', 'wetZone', 'liveUpdate', 'showGuides', 'pngDpi', 'seed',
  'shapePen', 'labelPen', 'tearPen', 'borderPen'];
for (let i = 1; i <= SLOTS; i++) SCENE_KEEPS.push(`pen${i}Kind`, `pen${i}W`, `pen${i}Col`);

function applyScene(sc) {
  const kept = {};
  for (const k of SCENE_KEEPS) kept[k] = settings[k];
  Object.assign(settings, DEFAULTS, sc.s || {}, kept);
  lastScene = sc.label;
  refreshControls();
  resizeForPaper();
}

// A sheet rolled at random, within what keeps it a sheet of these glyphs.
function surprise() {
  const s = settings, kept = {};
  for (const k of SCENE_KEEPS) kept[k] = s[k];
  const R = Math.random, pick = l => l[Math.floor(R() * l.length)], between = (a, b) => a + (b - a) * R();
  Object.assign(s, DEFAULTS, kept);
  s.seed = Math.floor(R() * 100000);
  s.layout = pick(['bands', 'bands', 'bands', 'tape', 'round logo', 'grid', 'poster']);
  s.bands = 2 + Math.floor(R() * 7);
  s.bandCols = R() < 0.2 ? 2 : 1;
  s.module = +between(1.8, 4.5).toFixed(1);
  s.white = Math.round(between(28, 48));
  s.ramp = pick([0, 30, 60, 90]);
  s.sizeMin = Math.round(between(20, 60));
  s.sizeMax = Math.round(between(s.sizeMin + 30, 170));
  for (const k of ['wNotch', 'wWedge', 'wDiag', 'wBlock', 'wStroke']) s[k] = Math.round(between(0, 7));
  if (!(s.wNotch + s.wWedge + s.wDiag + s.wBlock + s.wStroke)) s.wNotch = 4;
  s.edgeOpen = Math.round(between(20, 80));
  s.chamfer = Math.floor(between(0, 5));
  s.symmetry = R() < 0.3 ? pick(SYMS) : 'none';
  s.kerf = +between(0.6, 1.2).toFixed(2);
  s.inlines = Math.floor(between(0, 5));
  s.slashes = Math.floor(between(0, 3));
  s.islands = Math.round(between(0, 60));
  s.round = +between(0, 0.9).toFixed(1);
  s.rings = 1 + Math.floor(R() * 3);
  s.ringRepeat = pick([3, 4, 5, 6, 8]);
  s.logoMiddle = pick(LOGO_MIDDLES);
  s.tapeW = pick([40, 58, 58, 80]);
  s.accent = R() < 0.35 ? pick(ACCENTS.slice(1)) : 'none';
  s.invert = R() < 0.1;
  if (R() < 0.25) {
    s.fill = pick(['hatched', 'hatched', 'cross-hatched']);
    s.hatchLine = pick(LINE_KINDS.filter(k => k !== 'dotted'));
    s.hatchGap = +between(0.8, 2).toFixed(2);
    s.fillAngle = pick([0, 45, 90, -45]);
    s.waveLen = +between(1.5, 5).toFixed(1);
    s.waveAmp = +between(0.2, Math.min(1.2, s.waveLen / 3)).toFixed(2);
    s.lineShift = R() < 0.4;
    s.outlineW = pick([0, 0, 0.7, 1]);
  }
  lastScene = '';
  s.rolls = '';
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
let PANELS  = [];            // { x0, y0, x1, y1, idx } on the sheet, for the mouse
let NOTES   = { black: 0, lost: 0, panels: 0, sections: 0, columns: 0 };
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

function wrapDeg(a) { return ((a + 180) % 360 + 360) % 360 - 180; }

function frac(v) { return v - Math.floor(v); }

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

// A number in [0, 1) for a pair of integers and a salt — what a line decides about itself,
// the same whatever order the lines are visited in.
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
// replaceState so the back button stays usable. A photograph loaded from disk is the one
// thing that cannot ride in it.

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
  createSpan('<kbd>click</kbd> a panel: cut it again · <kbd>shift</kbd>+<kbd>click</kbd> back · <kbd>wheel</kbd> the module · ' +
    '<kbd>ctrl</kbd>+<kbd>wheel</kbd> zoom · <kbd>ctrl</kbd>+<kbd>drag</kbd> move').parent(TOOLBAR).class('does');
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
  ctx.font = '3.5px sans-serif';
  for (const p of PANELS) {
    const [x0, y0] = viewTo(p.x0, p.y0), [x1, y1] = viewTo(p.x1, p.y1);
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    ctx.fillText(String(p.idx + 1) + (ROLLS.get(p.idx) ? ` ↻${ROLLS.get(p.idx)}` : ''), x0 + 1, y0 + 4);
  }
  if (LOGO) {
    const [cx, cy] = viewTo(LOGO.cx, LOGO.cy);
    for (const g of LOGO.rings) {
      for (const r of [g.r0, g.r1]) if (r > 0) { ctx.beginPath(); ctx.arc(cx, cy, r * VIEW.s, 0, 2 * Math.PI); ctx.stroke(); }
      ctx.fillText(String(g.idx + 1) + (ROLLS.get(g.idx) ? ` ↻${ROLLS.get(g.idx)}` : ''), cx + 1, cy - ((g.r0 + g.r1) / 2) * VIEW.s);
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

// The panel under a place of the paper, by its number.
function panelAt(x, y) {
  const [u, v] = viewFrom(x, y);
  for (const p of PANELS) if (u >= p.x0 && u <= p.x1 && v >= p.y0 && v <= p.y1) return p.idx;
  if (LOGO) {
    const d = Math.hypot(u - LOGO.cx, v - LOGO.cy);
    for (const g of LOGO.rings) if (d >= g.r0 && d <= g.r1) return g.idx;
  }
  return -1;
}

////////////////////////////////////////////////////////////////////////////////////////
// The mouse and the keys
//
// A click on a panel cuts it again — its own dice rolled once more — and shift-click goes
// back; the link keeps which panels were rolled. The wheel changes the module; ctrl-drag and
// ctrl-wheel move and zoom the whole drawing.

function rollPanel(idx, d) {
  if (idx < 0) return;
  ROLLS.set(idx, (ROLLS.get(idx) || 0) + d);
  writeRolls();
  if (setters.rolls) setters.rolls(settings.rolls);
  update();
}

function attachPointer() {
  const c = canvasEl();
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.button !== 1) return;
    const s = settings;
    drag = { pan: e.button === 1 || e.ctrlKey || e.metaKey, x: e.clientX, y: e.clientY, p: paperPoint(e), moved: false,
      vx: s.moveX, vy: s.moveY, shift: e.shiftKey };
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
    if (!drag.pan) return;
    const p = paperPoint(e);
    s.moveX = +clamp(drag.vx + p[0] - drag.p[0], -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
    s.moveY = +clamp(drag.vy + p[1] - drag.p[1], -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
    showKeys(ZOOM_KEYS);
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
    if (!d.pan) rollPanel(panelAt(d.p[0], d.p[1]), d.shift ? -1 : 1);
  };
  c.addEventListener('pointerup', end);
  c.addEventListener('pointercancel', end);
  c.addEventListener('wheel', e => {
    e.preventDefault();
    if (drag) return;
    const raw = e.deltaY || e.deltaX;
    const delta = raw * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    busy = true;
    if (e.ctrlKey || e.metaKey) {
      zoomViewAbout(Math.exp(-delta * WHEEL_ZOOM * (e.ctrlKey && Math.abs(raw) < 50 ? 4 : 1)), paperPoint(e));
    } else {
      settings.module = +clamp(settings.module * Math.exp(-delta * 0.0006), 0.5, 40).toFixed(2);
      showKeys(['module']);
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
      case 'r': case 'R': s.seed = Math.floor(Math.random() * 100000); s.rolls = ''; refreshControls(); update(); break;
      case '[': s.seed = Math.max(0, Math.round(s.seed) - 1); refreshControls(); update(); break;
      case ']': s.seed = Math.round(s.seed) + 1; refreshControls(); update(); break;
      case 'd': case 'D': surprise(); break;
      case 'l': case 'L': stepOf('layout', LAYOUTS, dir); syncVisibility(); break;
      case 'f': case 'F': stepOf('fill', FILLS, dir); break;
      case 'h': case 'H':
        if (s.fill !== 'hatched' && s.fill !== 'cross-hatched') s.fill = 'hatched';
        stepOf('hatchLine', LINE_KINDS, dir); syncVisibility(); break;
      case 'y': case 'Y': stepOf('symmetry', SYMS, dir); break;
      case 'a': case 'A': stepOf('accent', ACCENTS, dir); break;
      case 'i': case 'I': s.invert = !s.invert; refreshControls(); update(); break;
      case '0': s.rolls = ''; refreshControls(); update(); break;
      case '+': case '=': s.white = clamp(s.white + 3, 2, 90); refreshControls(); update(); break;
      case '-': case '_': s.white = clamp(s.white - 3, 2, 90); refreshControls(); update(); break;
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
  const L = s.layout;
  show(['bands', 'bandCols'], L === 'bands');
  show(['gridRows', 'gridCols'], L === 'grid');
  show(['gap'], L === 'bands' || L === 'grid' || L === 'tape');
  show(['colGap'], (L === 'bands' && s.bandCols > 1) || L === 'grid');
  show(['subTape', 'tapeW', 'tapeRun', 'tapeCols', 'tapeGap', 'tapeFlow', 'secMin', 'secMax', 'tear', 'tapeHead', 'tapeFoot', 'tapeEdges', 'tapeWidths'], L === 'tape');
  setVisible('tearGap', L === 'tape' && s.tear !== 'none');
  setVisible('headText', L === 'tape' && s.tapeHead);
  show(['footText', 'barcode'], L === 'tape' && s.tapeFoot);
  show(['subLogo', 'logoSize', 'rings', 'ringW', 'ringGap', 'ringRepeat', 'ringMirror', 'logoRim', 'logoText', 'logoMiddle'], L === 'round logo');
  show(['logoWords', 'logoTextSize'], L === 'round logo' && s.logoText);
  setVisible('logoSym', L === 'round logo' && s.logoMiddle === 'glyph');
  setVisible('ramp', L !== 'poster');
  show(['inlineGap', 'inlineEnds'], s.inlines > 0 || s.slashes > 0);
  const f = s.fill;
  const hatchy = f === 'hatched' || f === 'cross-hatched', line = s.hatchLine;
  const outlined = f === 'rings' || f === 'outline' || (hatchy && s.outlineToo);
  setVisible('fillPct', f === 'solid' || (outlined && s.outlineW > 0));
  setVisible('trainMax', f === 'solid');
  setVisible('fillAngle', f === 'solid' || hatchy);
  setVisible('hatchGap', hatchy || f === 'rings');
  setVisible('crossAngle', f === 'cross-hatched');
  setVisible('hatchLine', hatchy);
  show(['waveLen', 'lineShift'], hatchy && line !== 'straight');
  setVisible('waveAmp', hatchy && ['waves', 'zigzag', 'steps', 'loops'].includes(line));
  setVisible('dashPct', hatchy && line === 'dashed');
  setVisible('outlineToo', hatchy);
  show(['outlineW', 'outlinePen'], outlined);
  setVisible('accentShare', s.accent !== 'none' && s.accent !== 'labels');
  setVisible('accentPen', s.accent !== 'none');
  show(['labelSize', 'labelWeight', 'labelLeft', 'labelMid', 'labelRight', 'labelAbove', 'labelPen'], s.labels);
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
  createDiv('Every cut of every panel. <b>R</b> rolls a new one, <b>[</b> and <b>]</b> step through them. ' +
    'A click on a panel rolls only that one.').parent(field).class('note');
  setters.seed = v => num.value(String(v));
  num.input(() => {
    const v = parseNum(num.value());
    if (v === null) return;
    settings.seed = clamp(Math.round(v), 0, 1e9);
    update();
  });
  btn.mousePressed(() => {
    settings.seed = Math.floor(Math.random() * 100000);
    settings.rolls = '';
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
  for (const [name, w, h] of [['50×70 cm', 500, 700], ['30×30 cm', 300, 300], ['10×15 cm', 100, 150], ['58 mm × 1 m', 1000, 58], ['80 mm × 60 cm', 600, 80]]) {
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
    '<div><kbd>click</kbd> a panel — cut it again · <kbd>shift</kbd>+<kbd>click</kbd> — back · <kbd>0</kbd> every panel back</div>' +
    '<div><kbd>wheel</kbd> the module · <kbd>+</kbd><kbd>−</kbd> more or less cut away</div>' +
    '<div><kbd>L</kbd> next layout · <kbd>F</kbd> next fill · <kbd>H</kbd> kind of line · <kbd>Y</kbd> symmetry · <kbd>A</kbd> accent · <kbd>I</kbd> invert (with <kbd>shift</kbd> back)</div>' +
    '<div><kbd>ctrl</kbd>+<kbd>wheel</kbd> zoom the drawing · <kbd>ctrl</kbd>+<kbd>drag</kbd> or the middle button move it · <kbd>Z</kbd> in, <kbd>shift</kbd>+<kbd>Z</kbd> out · <kbd>V</kbd> all of it</div>' +
    '<div><kbd>S</kbd> next scene, <kbd>shift</kbd>+<kbd>S</kbd> back · <kbd>D</kbd> the dice</div>' +
    '<div><kbd>R</kbd> new seed · <kbd>[</kbd> <kbd>]</kbd> step it · <kbd>X</kbd> cut guides · <kbd>G</kbd> guides and panel numbers</div>');

  sec = addSection(root, 'Scene');
  const sceneSel = createSelect().parent(createDiv('').parent(sec).class('field'));
  for (const sc of SCENES) sceneSel.option(sc.label);
  sceneSel.changed(() => {
    const sc = SCENES[sceneSel.elt.selectedIndex];
    if (sc && sc.s) applyScene(sc);
    sceneSel.elt.selectedIndex = 0;
    sceneSel.elt.blur();
  });
  addNote(sec, '<b>S</b> steps through them. The sheet, the pens and the seed stay as they are.');
  createButton('Roll the dice').parent(sec).mousePressed(surprise);
  addSeedField(sec);
  addTextField(sec, 'Panels cut again', 'rolls',
    'Which panels were clicked, and how often — <b>number:times</b>. Empty them to have the seed\'s own. <b>0</b>.');

  sec = addSection(root, 'Layout');
  addSelect(sec, 'Laid out as', 'layout', LAYOUTS, resync,
    '<b>bands</b> — a specimen sheet, codes under every band; <b>tape</b> — a receipt, one long strip cut into columns ' +
    'printed side by side; <b>round logo</b> — rings of panels bent round a middle; <b>grid</b> — tiles; <b>poster</b> — ' +
    'one panel. <b>L</b> steps.');
  addSlider(sec, 'Bands', 'bands', 1, 30, 1);
  addSlider(sec, 'Columns of bands', 'bandCols', 1, 8, 1);
  addSlider(sec, 'Rows', 'gridRows', 1, 30, 1);
  addSlider(sec, 'Columns', 'gridCols', 1, 20, 1);
  addSlider(sec, 'Between two panels (mm)', 'gap', 0, 40, 0.5, 'Their labels apart.');
  addSlider(sec, 'Between two columns (mm)', 'colGap', 0, 60, 0.5);

  addSub(sec, 'The tape', 'subTape');
  addSlider(sec, 'Tape width (mm)', 'tapeW', 10, 300, 1, 'A till roll is 57–58 or 80 mm wide.');
  const tw = createDiv('').parent(sec).class('btn-row nibs');
  fieldDivs.tapeWidths = tw;
  for (const w of [40, 58, 80, 112]) {
    createButton(String(w)).parent(tw).class('inline-btn').mousePressed(() => { settings.tapeW = w; setters.tapeW(w); update(); });
  }
  addSelect(sec, 'The tape runs', 'tapeRun', TAPE_RUNS, resync);
  addSlider(sec, 'Strips (0 — as many as fit)', 'tapeCols', 0, 40, 1);
  addSlider(sec, 'Between two strips (mm)', 'tapeGap', 0, 60, 0.5);
  addSelect(sec, 'Where a strip ends', 'tapeFlow', TAPE_FLOWS, resync,
    '<b>cut where the column ends</b> — one tape, cut into strips wherever they end, panels and all; <b>whole sections</b> — ' +
    'every strip holds whole sections, the last of them stretched to its end.');
  addSlider(sec, 'Section, shortest (mm)', 'secMin', 5, 400, 1);
  addSlider(sec, 'Section, longest (mm)', 'secMax', 5, 600, 1);
  addSelect(sec, 'Tear between sections', 'tear', TEARS, resync);
  addSlider(sec, 'Kept clear round a tear (mm)', 'tearGap', 0, 20, 0.5);
  addCheckbox(sec, 'A header', 'tapeHead', resync);
  addTextField(sec, 'Header lines', 'headText', '<b>|</b> starts a new line. {seed}, {date}.');
  addCheckbox(sec, 'A footer', 'tapeFoot', resync);
  addTextField(sec, 'Footer lines', 'footText', '{count} — how many sections.');
  addCheckbox(sec, 'A barcode in the footer', 'barcode');
  addSelect(sec, 'Edges of the strips', 'tapeEdges', TAPE_EDGES, update,
    '<b>lines</b> — to cut them out by; <b>dots</b> — a dot in each corner.');

  addSub(sec, 'The round logo', 'subLogo');
  addSlider(sec, 'Size (% of the short side)', 'logoSize', 10, 100, 1);
  addSlider(sec, 'Black rim (mm)', 'logoRim', 0, 20, 0.1, '0 — none.');
  addCheckbox(sec, 'Words round it', 'logoText', resync);
  addTextField(sec, 'The words', 'logoWords', 'Repeated round the circle as often as it fits, evenly.');
  addSlider(sec, 'Their height (mm)', 'logoTextSize', 1, 30, 0.1);
  addSlider(sec, 'Rings of panels', 'rings', 0, 8, 1);
  addSlider(sec, 'Ring width (mm)', 'ringW', 3, 150, 0.5);
  addSlider(sec, 'Between two rings (mm)', 'ringGap', 0, 20, 0.1);
  addSlider(sec, 'A ring is so many copies', 'ringRepeat', 1, 24, 1);
  addCheckbox(sec, 'Every other copy mirrored', 'ringMirror');
  addSelect(sec, 'In the middle', 'logoMiddle', LOGO_MIDDLES, resync);
  addSelect(sec, 'The middle glyph', 'logoSym', SYMS, update);

  sec = addSection(root, 'Glyphs');
  addSlider(sec, 'Module (mm)', 'module', 0.5, 40, 0.05,
    'One step of the lattice every corner stands on. The <b>wheel</b> over the sheet changes it.');
  addSlider(sec, 'Cut away (%)', 'white', 2, 90, 1, 'About so much of a panel goes white. <b>+</b> and <b>−</b>.');
  addSlider(sec, 'Plain to busy (%)', 'ramp', -100, 100, 1,
    'The first panel this much plainer, the last this much busier, with smaller cuts — as down a specimen sheet. ' +
    'Below 0 the other way round.');
  addSlider(sec, 'Smallest cut (% of the height)', 'sizeMin', 5, 300, 1);
  addSlider(sec, 'Largest cut (% of the height)', 'sizeMax', 5, 300, 1);
  addNote(sec, 'How often each kind of cut is chosen:');
  addSlider(sec, 'Notches out of an edge', 'wNotch', 0, 10, 1, 'Upright or 45° sides — a V where both lean in.');
  addSlider(sec, 'Wedges and hexagons', 'wWedge', 0, 10, 1);
  addSlider(sec, 'Bars at 45°', 'wDiag', 0, 10, 1);
  addSlider(sec, 'Blocks', 'wBlock', 0, 10, 1);
  addSlider(sec, 'Strokes', 'wStroke', 0, 10, 1, 'Paths that walk the eight ways of the lattice.');
  addSlider(sec, 'Run out of an edge (%)', 'edgeOpen', 0, 100, 1, 'Of the blocks and the strokes.');
  addSlider(sec, 'Corners cut off, at most (steps)', 'chamfer', 0, 10, 1);
  addSelect(sec, 'Symmetry', 'symmetry', SYMS, update, '<b>Y</b> steps.');
  addCheckbox(sec, 'Invert — the cuts inked, the rest left white', 'invert');

  sec = addSection(root, 'Kerfs, islands, corners');
  addSlider(sec, 'Kerf (mm)', 'kerf', 0.1, 6, 0.05, 'The width of a thin white line, and of the gap round an island.');
  addSlider(sec, 'Inlines in a panel', 'inlines', 0, 20, 1,
    'White lines along a cut — or along the panel\'s own edge — a little way off it.');
  addSlider(sec, 'Slashes in a panel', 'slashes', 0, 12, 1, 'White lines at 45° out of an edge.');
  addSlider(sec, 'Inline off its cut (mm)', 'inlineGap', 0.2, 12, 0.1);
  addSelect(sec, 'Their ends', 'inlineEnds', ENDS, update);
  addSlider(sec, 'Islands (% of the cuts)', 'islands', 0, 100, 1,
    'Black left inside a cut, a kerf off its walls, cut straight across one of the eight ways.');
  addSlider(sec, 'Outer corners rounded (mm)', 'round', 0, 6, 0.05,
    'Black narrower than twice this goes.');
  addSlider(sec, 'Inner corners rounded (mm)', 'roundIn', 0, 6, 0.05,
    'A kerf narrower than twice this closes.');
  addSlider(sec, 'Panel corners rounded (mm)', 'panelRound', 0, 20, 0.1);

  sec = addSection(root, 'Ink');
  addSelect(sec, 'The black', 'fill', FILLS, resync,
    '<b>solid</b> — pulled in by half a nib, gone round, and crossed by passes; <b>hatched</b>, <b>cross-hatched</b> — lines ' +
    'of the kind below; <b>rings</b> — round and round inwards; <b>outline</b> — gone round only. <b>F</b> steps.');
  addSlider(sec, 'Passes apart (% of the nib)', 'fillPct', 40, 130, 1,
    '100 — the passes touch; 85 — they overlap a little, and no hair of paper is left. Above 100 it shows.');
  addSlider(sec, 'Passes drawn in one go (m)', 'trainMax', 0, 50, 0.5,
    '0 — the pen is lifted after every pass; a rapidograph drawing black for minutes on end runs dry, ' +
    'and a lift lets air into it. Above — passes are joined back and forth up to that much line; 50 — no end.');
  addSlider(sec, 'Passes at (°)', 'fillAngle', -90, 90, 1, '0 — along the bands; 90 — across; 45 along the diagonals.');
  addSlider(sec, 'Lines apart (mm)', 'hatchGap', 0.2, 10, 0.05,
    'From one line to the next, square to them; never closer than half the nib.');
  addSlider(sec, 'Second hatching turned by (°)', 'crossAngle', 10, 90, 1);
  addSelect(sec, 'Lines', 'hatchLine', LINE_KINDS, resync,
    '<b>straight</b>; <b>dashed</b>; <b>dotted</b> — a touch of the pen each, so slow; <b>waves</b>; <b>zigzag</b> — ' +
    'at 45° when the swing is a quarter of the period; <b>steps</b> — square waves; <b>loops</b> — a coil when the swing ' +
    'is over a sixth of the period. Every line in step with the sheet, so they run on from shape to shape. <b>H</b> steps.');
  addSlider(sec, 'Period (mm)', 'waveLen', 0.3, 20, 0.05,
    'One wave, one dash and its gap, or dot to dot.');
  addSlider(sec, 'Swing (mm)', 'waveAmp', 0, 6, 0.05,
    'How far a line swings off its middle, each way; more than half the lines apart and they cross when shifted.');
  addSlider(sec, 'Dash (% of the period)', 'dashPct', 5, 95, 1);
  addCheckbox(sec, 'Every other line shifted by half a period', 'lineShift');
  addCheckbox(sec, 'Outlined too', 'outlineToo', resync);
  addSlider(sec, 'Outline width (mm)', 'outlineW', 0, 8, 0.05,
    'Up to the nib — one pass half a nib in. Wider — passes side by side from the edge inwards, as close as the ' +
    'solid\'s; the lines inside end on the innermost.');
  addPenSelect(sec, 'Outline pen', 'outlinePen',
    'The black\'s outline in a pen of its own — a 1 mm nib draws a wide one in one go. The accent keeps its own pen.',
    'the shapes\' pen');
  addSelect(sec, 'Accent pen', 'accent', ACCENTS, resync,
    '<b>islands</b> — some islands in the accent pen; <b>cuts</b> — some cuts filled, a kerf in from the black; ' +
    '<b>whole panels</b>; <b>labels</b>. <b>A</b> steps.');
  addSlider(sec, 'How many (%)', 'accentShare', 0, 100, 1);
  addPenSelect(sec, 'Accent', 'accentPen');

  sec = addSection(root, 'Labels');
  addCheckbox(sec, 'Labels', 'labels', resync);
  addSlider(sec, 'Capital height (mm)', 'labelSize', 1, 30, 0.1);
  addSlider(sec, 'Weight (mm)', 'labelWeight', 0, 5, 0.05,
    'The letters filled as shapes this wide; no wider than the nib — one stroke of the pen.');
  addTextField(sec, 'Left', 'labelLeft', '');
  addTextField(sec, 'Middle', 'labelMid', '');
  addTextField(sec, 'Right', 'labelRight',
    '{n} {nn} {nnn} — the panel\'s number; {frac} — how much of the panel is paper, as a fraction; {m} — an odd number; {mod} — the module; ' +
    '{w} {h} — the panel in mm; {seed}; {date}.');
  addCheckbox(sec, 'Above the panel', 'labelAbove');
  addPenSelect(sec, 'Label pen', 'labelPen');

  sec = addSection(root, 'Zoom');
  addSlider(sec, 'Zoom (%)', 'zoom', MIN_VIEW, 2000, 1,
    'The whole drawing enlarged, but not the pen. <b>ctrl</b>+wheel zooms about the cursor, <b>ctrl</b>+drag moves it.');
  addSlider(sec, 'Moved across (mm)', 'moveX', -2000, 2000, 0.5);
  addSlider(sec, 'Moved down (mm)', 'moveY', -2000, 2000, 0.5);
  createButton('The whole drawing').parent(sec).mousePressed(resetZoom);

  sec = addSection(root, 'Pens');
  addNote(sec, 'Six pens of the drawer — black and red, at the nibs there are. Changing the kind sets its colour and a ' +
    'usual width. A 1 mm nib fills the black in a third of the time.');
  addPenSelect(sec, 'Black shapes', 'shapePen');
  addPenSelect(sec, 'Accent shapes', 'accentPen');
  addPenSelect(sec, 'Labels', 'labelPen');
  addPenSelect(sec, 'Tears and strip edges', 'tearPen');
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
  addSlider(sec, 'Wet round a line (× its width)', 'wetZone', 1, 4, 0.1,
    'The paper is wet wider than the ink. 2 — a line keeps clear by half its width more; passes laid close ' +
    'side by side are then drawn in more coats. A rapidograph run over damp paper clogs.', reorder);
  addCheckbox(sec, 'Follow the sliders live', 'liveUpdate', () => syncUrl());
  addCheckbox(sec, 'Show the margin, the panels and the cut guides', 'showGuides', () => { drawOverlay(); syncUrl(); });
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
      `${groupNum(MAX_STROKES)} limit, so nothing was ordered or drawn. A wider nib, or a hatching.</div>`);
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
  const L = s.layout;
  if (L === 'tape') html += `<div>${NOTES.sections} sections on ${NOTES.columns} ${NOTES.columns === 1 ? 'strip' : 'strips'} of ${Math.min(s.tapeW, s.tapeRun === TAPE_RUNS[0] ? area.w : area.h)} mm</div>`;
  else html += `<div>${NOTES.panels} ${NOTES.panels === 1 ? 'panel' : 'panels'}</div>`;
  html += `<div>Black over <b>${Math.round(NOTES.black / (area.w * area.h) * 100)} %</b> of the picture</div>`;
  if (s.cropMarks && perLayer && perLayer[L_GUIDES].strokes) {
    html += `<div>${perLayer[L_GUIDES].strokes} cut guide dots round the ${s.cropMarkAt}, in the first pen</div>`;
  }
  if (NOTES.small) html += '<div class="warn">The panels are smaller than two modules — fewer of them, a smaller module, or a smaller gap.</div>';
  if (NOTES.lost > 0.5) {
    html += `<div class="warn">${NOTES.lost.toFixed(0)} mm² of black is narrower than the nib and is not a strip one touch could draw — left out. ` +
      'A finer pen, less rounding, or a larger module.</div>';
  }
  const nib = penW(penIdx(s.shapePen));
  if (s.fill === 'solid' && s.fillPct > 100) html += '<div class="warn">Passes further apart than the nib leave hairs of paper.</div>';
  if (s.kerf < 0.45) html += '<div class="warn">A kerf under half a millimetre may run shut with ink.</div>';
  if (s.fill === 'solid' && nib < 0.5 && NOTES.black > 40000) {
    html += '<div class="warn">That is a lot of black for a fine nib — a 1 mm pen for the shapes, or a hatching, is far quicker.</div>';
  }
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
  return `chamfer glyphs — layout=${s.layout} module=${s.module}mm white=${s.white}% fill=${s.fill}${s.fill === 'hatched' || s.fill === 'cross-hatched' ? `/${s.hatchLine}` : ''} kerf=${s.kerf}mm ` +
    `${s.symmetry !== 'none' ? `symmetry=${s.symmetry} ` : ''}${s.accent !== 'none' ? `accent=${s.accent} ` : ''}` +
    `${s.cropMarks ? `cutguides=${s.cropMarkAt}<=${s.cropMarkGap}mm ` : ''}seed=${s.seed}${s.rolls ? ` rolls=${s.rolls}` : ''} ` +
    `pens=[${pens.join('; ')}] strokes=${strokes}`;
}

function fileStem() {
  const s = settings;
  const paper = s.paper === 'custom' ? `${s.customW}x${s.customH}mm` : `${s.paper}-${s.orientation}`;
  const fill = (s.fill === 'hatched' || s.fill === 'cross-hatched') && s.hatchLine !== 'straight' ? `${s.fill} ${s.hatchLine}` : s.fill;
  return `chamfer glyphs ${s.layout} ${fill} seed${s.seed} ${paper}`;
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
// The noise, a formula typed in, a photograph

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
// The glyphs
//
// A panel is w × h mm, laid over with a lattice of C × R steps, as near to square as the
// module allows. White cuts stand on the lattice: notches out of the top or bottom edge
// with upright or 45° sides — a V where both lean in far enough — wedges and long hexagons,
// diagonal bars, chamfered blocks, and strokes that walk the eight ways of the lattice.
// The black is the panel less the cuts, less thin white kerfs: inlines that follow a cut
// (or the panel's own edge) a little way off it, and slashes at 45°; plus black islands
// left inside a cut, a kerf off its walls and cut straight across.

const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

function mix(a, b, t) { return a + (b - a) * t; }

// Corners cut off a lattice polygon: by c[i] steps at vertex i, where the corner is square
// or acute (so the cut is upright, flat or 45° again), never more than half an edge.
function chamfered(poly, c) {
  const n = poly.length, out = [];
  const unit = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.max(Math.abs(dx), Math.abs(dy));
    return L ? [dx / L, dy / L, L] : [0, 0, 0];
  };
  for (let i = 0; i < n; i++) {
    const p = poly[i], a = poly[(i + n - 1) % n], b = poly[(i + 1) % n];
    const ui = unit(a, p), uo = unit(p, b), k = Math.min(c[i] || 0, Math.floor(ui[2] / 2), Math.floor(uo[2] / 2));
    const sx = ui[0] + uo[0], sy = ui[1] + uo[1];
    const octo = sx === 0 || sy === 0 || Math.abs(sx) === Math.abs(sy);
    if (k > 0 && octo && !(sx === 0 && sy === 0) && Math.abs(ui[0] * uo[0] + ui[1] * uo[1]) < 0.75) {
      out.push([p[0] - ui[0] * k, p[1] - ui[1] * k], [p[0] + uo[0] * k, p[1] + uo[1] * k]);
    } else out.push(p);
  }
  return out;
}

function panelGlyph(w, h, rnd, o) {
  const C = Math.max(2, Math.round(w / o.module)), R = Math.max(2, Math.round(h / o.module));
  const mx = w / C, my = h / R;
  const pick = l => l[Math.floor(rnd() * l.length)];
  const lat = poly => normalise(poly.map(([i, j]) => P(i * mx, j * my)));
  const flipY = poly => poly.map(([i, j]) => [i, R - j]);
  const pr = Math.min(o.panelRound, w / 2 - 0.01, h / 2 - 0.01);
  let base = [rectPath(0, 0, w, h)];
  if (pr > 0.01) base = offset(offset(base, -pr), pr, 'round');
  const sz = () => Math.max(2, Math.round(R * mix(o.sizeMin, o.sizeMax, rnd()) / 100 * o.sizeK));
  const chmf = () => Math.floor(rnd() * (o.chamfer + 1));
  const W = [o.wNotch, o.wWedge, o.wDiag, o.wBlock, o.wStroke], Wsum = W.reduce((a, b) => a + b, 0);
  const prims = [];          // { paths (µm), est (cells), latBox }
  const target = clamp(o.white / 100, 0.02, 0.9) * C * R;
  const clampedArea = poly => {
    let a = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      a += clamp(p[0], 0, C) * clamp(q[1], 0, R) - clamp(q[0], 0, C) * clamp(p[1], 0, R);
    }
    return Math.abs(a) / 2;
  };
  const addPoly = poly => prims.push({ paths: [lat(poly)], est: clampedArea(poly) });
  let est = 0, guard = 0;
  while (est < target && guard++ < 160 && Wsum > 0) {
    let t = rnd() * Wsum, type = 0;
    while (type < 4 && t >= W[type]) { t -= W[type]; type++; }
    const s = sz(), fromBottom = rnd() < 0.5, before = prims.length;
    if (type === 0 || type === 1) {
      // a notch out of the edge — or, as a wedge, a V or a long hexagon
      let w0 = Math.max(2, Math.round(s * (0.8 + 1.4 * rnd())));
      if (type === 1 && rnd() < 0.4) {
        const hh = Math.max(2, Math.min(R - 2, Math.round(s * (0.4 + 0.5 * rnd())))), half = Math.floor(hh / 2);
        const x = Math.floor(rnd() * (C - w0 + 1)), y = Math.floor(rnd() * (R - hh + 1));
        addPoly(chamfered([[x, y], [x + w0, y], [x + w0, y + hh], [x, y + hh]], [half, half, half, half]));
      } else {
        let d = Math.max(1, Math.min(R - 1, Math.round(s * (0.4 + 0.7 * rnd()))));
        const sL = type === 1 ? 1 : pick([-1, 0, 1, 1]), sR = type === 1 ? 1 : pick([-1, 0, 1, 1]);
        const x = Math.floor(rnd() * (C + w0)) - Math.floor(w0 / 2);
        if (sL + sR > 0 && w0 - (sL + sR) * d <= 0) d = w0 / (sL + sR);
        if (type === 1) d = Math.min(R - 1, w0 / 2);
        const bl = x + sL * d, br = x + w0 - sR * d;
        let poly = [[x, -3], [x + w0, -3], [x + w0, 0], [br, d], [bl, d], [x, 0]];
        if (br - bl < 1e-9) poly = [[x, -3], [x + w0, -3], [x + w0, 0], [bl, d], [x, 0]];
        const c = poly.map(() => 0);
        if (poly.length === 6) { c[3] = chmf(); c[4] = chmf(); }
        poly = chamfered(poly, c);
        addPoly(fromBottom ? flipY(poly) : poly);
      }
    } else if (type === 2) {
      // a bar at 45°, right across or part way, its end cut flat
      const t2 = Math.max(1, Math.round(s * (0.12 + 0.3 * rnd()))), dir = rnd() < 0.5 ? -1 : 1;
      const len = rnd() < 0.45 ? R + 3 : Math.max(2, Math.round(R * (0.35 + 0.55 * rnd()))) + 3;
      const x = Math.floor(rnd() * (C + R)) - Math.floor(R / 2);
      const poly = [[x, -3], [x + t2, -3], [x + t2 + dir * len, len - 3], [x + dir * len, len - 3]];
      addPoly(fromBottom ? flipY(poly) : poly);
    } else if (type === 3) {
      // a block, chamfered at random — perhaps run out of an edge
      const bw = Math.max(2, Math.round(s * (0.6 + 1.6 * rnd())));
      let bh = Math.max(2, Math.min(R - 1, Math.round(s * (0.35 + 0.55 * rnd()))));
      const x = Math.floor(rnd() * (C - bw + 3)) - 1;
      let y = Math.floor(rnd() * (R - bh + 1));
      const open = rnd() < o.edgeOpen / 100;
      if (open) { bh += y + 3; y = -3; }
      let poly = [[x, y], [x + bw, y], [x + bw, y + bh], [x, y + bh]];
      poly = chamfered(poly, open ? [0, 0, chmf(), chmf()] : [chmf(), chmf(), chmf(), chmf()]);
      addPoly(open && fromBottom ? flipY(poly) : poly);
    } else {
      // a stroke walking the lattice
      const t2 = Math.max(1, Math.round(s * (0.12 + 0.22 * rnd())));
      let x, y, d;
      if (rnd() < o.edgeOpen / 100) {
        x = Math.floor(rnd() * C); y = fromBottom ? R + 2 : -2;
        d = fromBottom ? pick([5, 6, 7]) : pick([1, 2, 3]);
      } else {
        x = Math.floor(rnd() * C); y = Math.floor(rnd() * R); d = pick([0, 0, 1, 7, 4, 4, 3, 5]);
      }
      const pts = [[x, y]], n = 2 + Math.floor(rnd() * 3);
      for (let k = 0; k < n; k++) {
        const L = Math.max(2, Math.round(s * (0.35 + 0.9 * rnd())));
        x += DIRS[d][0] * L; y += DIRS[d][1] * L;
        pts.push([x, y]);
        d = (d + pick([-1, 1, -2, 2, -1, 1]) + 8) % 8;
      }
      const path = pts.map(([i, j]) => P(i * mx, j * my));
      const sw = t2 * Math.min(mx, my) / 2;
      let len = 0;
      for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      prims.push({ paths: union(offset([path], sw, 'miter', 'square')), est: len * t2 * 0.8 });
    }
    for (let k = before; k < prims.length; k++) est += prims[k].est;
  }

  // the same cuts mirrored or turned
  const sym = o.symmetry;
  if (sym !== 'none') {
    const maps = sym === 'mirror ↔' ? [(x, y) => [w - x, y]] : sym === 'mirror ↕' ? [(x, y) => [x, h - y]]
      : sym === 'mirror both' ? [(x, y) => [w - x, y], (x, y) => [x, h - y], (x, y) => [w - x, h - y]]
      : [(x, y) => [w - x, h - y]];
    const n0 = prims.length;
    for (let k = 0; k < n0; k++) for (const f of maps) prims.push({ paths: mapPaths(prims[k].paths, f).map(normalise), est: 0, twin: k, f });
  }

  const kerf = Math.max(0.05, o.kerf);
  const cuts = prims.map(p => inter(p.paths, base));
  let white = [];
  for (const c of cuts) white = white.concat(c);
  white = union(white);
  let black = diff(base, white);

  // black islands inside some cuts, a kerf off the walls, cut across at 45° or square
  let islands = [], accent = [];
  const chosen = [], accentRoll = [], lineRoll = [];
  for (const p of prims) {
    if (p.twin === undefined) { chosen.push(rnd()); accentRoll.push(rnd()); lineRoll.push([rnd(), rnd(), rnd()]); }
    else { chosen.push(chosen[p.twin]); accentRoll.push(accentRoll[p.twin]); lineRoll.push(lineRoll[p.twin]); }
  }
  for (let k = 0; k < prims.length; k++) {
    const cut = cuts[k];
    if (!cut.length || areaOf(cut) < 9 * mx * my) continue;
    const isl = chosen[k] < o.islands / 100;
    const red = o.accent === 'cuts' && accentRoll[k] < o.accentShare / 100;
    if (!isl && !red) continue;
    let piece = offset(cut, -kerf);
    if (isl && !red) {
      // a half plane through the middle of the cut, its edge one of the eight ways
      // a twin takes its original's half plane, mirrored with it
      const pk = prims[k], ok = pk.twin === undefined ? k : pk.twin;
      const b = boundsOf(cuts[ok].length ? cuts[ok] : cut), [r0, r1, r2] = lineRoll[k];
      let cx = mix(b.x0, b.x1, 0.3 + 0.4 * r0), cy = mix(b.y0, b.y1, 0.3 + 0.4 * r1);
      let dir = DIRS[Math.floor(r2 * 8)];
      if (pk.f) {
        const a = pk.f(cx, cy), e = pk.f(cx + dir[0], cy + dir[1]);
        cx = a[0]; cy = a[1]; dir = [e[0] - a[0], e[1] - a[1]];
      }
      const L = 4 * (w + h), nx = -dir[1], ny = dir[0];
      const half = normalise([P(cx - dir[0] * L, cy - dir[1] * L), P(cx + dir[0] * L, cy + dir[1] * L),
        P(cx + dir[0] * L + nx * L, cy + dir[1] * L + ny * L), P(cx - dir[0] * L + nx * L, cy - dir[1] * L + ny * L)]);
      piece = inter(piece, [half]);
      if (areaOf(piece) < 4 * mx * my) continue;
      if (o.accent === 'islands' && accentRoll[k] < o.accentShare / 100) accent = accent.concat(piece);
      else islands = islands.concat(piece);
    } else accent = accent.concat(piece);
  }

  // inlines along a cut or the panel's edge, slashes across the black
  const lines = [];
  const nIn = Math.round(o.inlines);
  const live = cuts.map((c, k) => k).filter(k => cuts[k].length && prims[k].twin === undefined);
  for (let q = 0; q < nIn; q++) {
    const edge = !live.length || rnd() < 0.22;
    const src = edge ? base : cuts[live[Math.floor(rnd() * live.length)]];
    const ring = offset(src, (edge ? -1 : 1) * (o.inlineGap + kerf / 2));
    if (!ring.length) continue;
    let pth = ring[0];
    for (const r of ring) if (Math.abs(ClipperLib.Clipper.Area(r)) > Math.abs(ClipperLib.Clipper.Area(pth))) pth = r;
    const n = pth.length;
    if (n < 2) continue;
    const i0 = Math.floor(rnd() * n), cnt = 1 + Math.floor(rnd() * 3);
    const pts = [];
    const at = (i, f) => { const a = pth[i % n], b = pth[(i + 1) % n]; return { X: a.X + (b.X - a.X) * f, Y: a.Y + (b.Y - a.Y) * f }; };
    pts.push(at(i0, 0.15 + 0.6 * rnd()));
    for (let k = 1; k <= cnt; k++) pts.push(pth[(i0 + k) % n]);
    pts.push(at(i0 + cnt, 0.25 + 0.6 * rnd()));
    lines.push(pts);
  }
  for (let q = 0; q < Math.round(o.slashes); q++) {
    const top = rnd() < 0.5, dir = rnd() < 0.5 ? -1 : 1, len = R * (0.35 + 0.8 * rnd());
    const x = rnd() * C, y0 = top ? -1 : R + 1, sy = top ? 1 : -1;
    lines.push([P(x * mx, y0 * my), P((x + dir * len) * mx, (y0 + sy * len) * my)]);
  }
  if (sym !== 'none' && lines.length) {
    const n0 = lines.length;
    const maps = sym === 'mirror ↔' ? [(x, y) => [w - x, y]] : sym === 'mirror ↕' ? [(x, y) => [x, h - y]]
      : sym === 'mirror both' ? [(x, y) => [w - x, y], (x, y) => [x, h - y], (x, y) => [w - x, h - y]]
      : [(x, y) => [w - x, h - y]];
    for (let k = 0; k < n0; k++) for (const f of maps) lines.push(mapPaths([lines[k]], f)[0]);
  }
  if (lines.length) black = diff(black, offset(lines, kerf / 2, 'miter', o.inlineEnds === 'round' ? 'round' : 'flat'));
  if (islands.length) black = union(black, islands);

  if (o.invert) {
    const was = black;
    black = diff(base, union(was, accent.length ? offset(accent, kerf) : []));
  }
  if (accent.length) accent = diff(union(accent), offset(black, kerf));

  const smooth = paths => {
    if (!paths.length) return paths;
    if (o.round > 0) paths = offset(offset(paths, -o.round, 'round'), o.round, 'round');
    if (o.roundIn > 0) paths = offset(offset(paths, o.roundIn, 'round'), -o.roundIn, 'round');
    return paths;
  };
  return { black: smooth(black), accent: smooth(accent), C, R };
}

function boundsOf(paths) {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const p of paths) for (const q of p) {
    if (q.X < b.x0) b.x0 = q.X; if (q.X > b.x1) b.x1 = q.X;
    if (q.Y < b.y0) b.y0 = q.Y; if (q.Y > b.y1) b.y1 = q.Y;
  }
  b.x0 /= CS; b.x1 /= CS; b.y0 /= CS; b.y1 /= CS;
  return b;
}

////////////////////////////////////////////////////////////////////////////////////////
// Letters
//
// One stroke of the pen each, on a grid four wide and six high, with the corners cut off at
// 45° as the glyphs are. A weight over the nib turns them into shapes and fills them.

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

function strWidth(str, size) {
  const u = size / 6;
  let w = 0;
  for (const ch of str) w += ch === ' ' ? 4 * u : 5 * u;
  return Math.max(0, w - u);
}

// Polylines [[x, y], …] in mm: the text with the top of its capitals at y.
function textLines(str, x, y, size, align) {
  const u = size / 6, out = [];
  const W = strWidth(str, size);
  let at = align === 'right' ? x - W : align === 'center' ? x - W / 2 : x;
  for (const ch of str) {
    if (ch === ' ') { at += 4 * u; continue; }
    const g = glyphOf(ch);
    if (g) for (const line of g) out.push(line.map(([gx, gy]) => [at + gx * u, y + gy * u]));
    at += 5 * u;
  }
  return out;
}

function pad2(n, k) { return String(n).padStart(k, '0'); }

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1, 2)}-${pad2(d.getDate(), 2)}`;
}

// {n} {nn} {nnn} the panel's number, {frac} how much of it is paper, {m} an odd number 3–9, {mod} the
// module, {seed}, {date}, {w} {h} the panel in mm, {count} how many panels.
function expand(tpl, tok) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => {
    switch (k) {
      case 'n': return String(tok.n);
      case 'nn': return pad2(tok.n, 2);
      case 'nnn': return pad2(tok.n, 3);
      case 'frac': return tok.frac || '';
      case 'm': return String(tok.m || 7);
      case 'mod': return String(+settings.module.toFixed(2));
      case 'seed': return String(settings.seed);
      case 'date': return todayStr();
      case 'w': return String(Math.round(tok.w || 0));
      case 'h': return String(Math.round(tok.h || 0));
      case 'count': return String(tok.count || 0);
      default: return m;
    }
  });
}
////////////////////////////////////////////////////////////////////////////////////////
// Layouts
//
// Each puts panels on the picture and returns what is black, what is in the accent pen,
// the centre lines of the letters and the lines of the tears — all before the zoom.

let ROLLS = new Map();

function parseRolls() {
  ROLLS = new Map();
  for (const part of String(settings.rolls || '').split(',')) {
    const m = /^(\d+):(-?\d+)$/.exec(part.trim());
    if (m && +m[2]) ROLLS.set(+m[1], +m[2]);
  }
}

function writeRolls() {
  settings.rolls = [...ROLLS.entries()].filter(([, v]) => v).sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}:${v}`).join(',');
}

// A panel's own dice: the seed, its number and how often it was clicked.
function panelRnd(idx) {
  const r = ROLLS.get(idx) || 0;
  return mulberry32(Math.imul((settings.seed | 0) + 1, 0x9e3779b1) ^ Math.imul(idx + 1, 0x85ebca77) ^ Math.imul(r + 7, 0xc2b2ae3d));
}

// What a panel is cut with: the settings, the busier for its place in the row of panels.
function glyphOpts(idx, count) {
  const s = settings, t = count > 1 ? idx / (count - 1) : 0.5;
  const f = clamp(1 + s.ramp / 100 * (2 * t - 1), 0.15, 2.5);
  return {
    module: Math.max(0.3, s.module), white: s.white * f, sizeK: clamp(1 / Math.sqrt(f), 0.5, 1.8),
    sizeMin: Math.min(s.sizeMin, s.sizeMax), sizeMax: Math.max(s.sizeMin, s.sizeMax),
    wNotch: s.wNotch, wWedge: s.wWedge, wDiag: s.wDiag, wBlock: s.wBlock, wStroke: s.wStroke,
    edgeOpen: s.edgeOpen, chamfer: Math.round(s.chamfer), symmetry: s.symmetry, invert: s.invert,
    kerf: s.kerf, inlines: s.inlines * Math.sqrt(f), inlineGap: s.inlineGap, inlineEnds: s.inlineEnds, slashes: s.slashes,
    islands: s.islands, round: s.round, roundIn: s.roundIn, panelRound: s.panelRound,
    accent: s.accent, accentShare: s.accentShare,
  };
}

function labelRowH() { return settings.labels ? settings.labelSize * 2.2 : 0; }

// {frac}: how much of the panel is left paper (black and accent both inked), as the
// simplest fraction within 1/50 of it, over 2, 3, 4, 5, 6, 8, 10, 12 or 16 (else the
// nearest sixteenth) — 3/8, not 0.37.
function paperFrac(g, w, h) {
  const x = w * h > 0 ? clamp(1 - areaOf(union([...g.black, ...g.accent])) / (w * h), 0, 1) : 0;
  let best = [Math.round(x * 16), 16];
  for (const d of [1, 2, 3, 4, 5, 6, 8, 10, 12, 16]) {
    const a = Math.round(x * d);
    if (Math.abs(x - a / d) <= 0.02) { best = [a, d]; break; }
  }
  return best[0] === 0 ? '0' : `${best[0]}/${best[1]}`;
}

function panelTokens(idx, count, w, h, g) {
  const r = mulberry32(Math.imul((settings.seed | 0) + 3, 0x27d4eb2d) ^ Math.imul(idx + 11, 0x165667b1));
  return { n: idx + 1, frac: paperFrac(g, w, h), m: 3 + 2 * Math.floor(r() * 4), w, h, count };
}

// Three labels in a row: left, middle, right, the top of the capitals at y.
function labelRow(out, x0, x1, y, tok) {
  const s = settings;
  if (!s.labels) return;
  // half the letter's weight in from the ends, so no stroke lies on the edge it would be cut at
  const hw = Math.max(s.labelWeight, penW(penIdx(s.accent === 'labels' ? s.accentPen : s.labelPen))) / 2;
  x0 += hw; x1 -= hw;
  const z = s.labelSize, top = y + (labelRowH() - z) / 2;
  const L = expand(s.labelLeft, tok), M = expand(s.labelMid, tok), Rt = expand(s.labelRight, tok);
  if (L) out.push(...textLines(L, x0, top, z, 'left'));
  if (M) out.push(...textLines(M, (x0 + x1) / 2, top, z, 'center'));
  if (Rt) out.push(...textLines(Rt, x1, top, z, 'right'));
}

function isAccentPanel(idx) {
  if (settings.accent !== 'whole panels') return false;
  const r = mulberry32(Math.imul((settings.seed | 0) + 5, 0x2545f491) ^ Math.imul(idx + 1, 0x9e3779b1));
  return r() < settings.accentShare / 100;
}

function compose() {
  const s = settings, out = { black: [], accent: [], text: [], tears: [] };
  if (s.layout === 'tape') layTape(out);
  else if (s.layout === 'round logo') layLogo(out);
  else if (s.layout === 'grid') layGrid(out, s.gridRows, s.gridCols, false);
  else if (s.layout === 'poster') layGrid(out, 1, 1, false);
  else layGrid(out, s.bands, s.bandCols, true);
  return out;
}

function putPanel(out, g, dx, dy, idx) {
  const b = movePaths(g.black, dx, dy), a = movePaths(g.accent, dx, dy);
  if (isAccentPanel(idx)) out.accent.push(...b, ...a);
  else { out.black.push(...b); out.accent.push(...a); }
}

// Rows and columns of panels, each with its row of labels.
function layGrid(out, rows, cols, byColumn) {
  const s = settings, A = area;
  rows = clamp(Math.round(rows), 1, 60); cols = clamp(Math.round(cols), 1, 30);
  const lab = labelRowH();
  const cw = (A.w - (cols - 1) * s.colGap) / cols, ch = (A.h - (rows - 1) * s.gap) / rows, ph = ch - lab;
  NOTES.panels = rows * cols;
  if (cw < 2 * s.module || ph < 2 * s.module || rows * cols > MAX_PANELS) { NOTES.small = true; return; }
  const count = rows * cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = byColumn ? c * rows + r : r * cols + c;
      const x = A.x0 + c * (cw + s.colGap), y = A.y0 + r * (ch + s.gap), py = s.labelAbove ? y + lab : y;
      const g = panelGlyph(cw, ph, panelRnd(idx), glyphOpts(idx, count));
      putPanel(out, g, x, py, idx);
      labelRow(out.text, x, x + cw, s.labelAbove ? y : y + ph, panelTokens(idx, count, cw, ph, g));
      PANELS.push({ x0: x, y0: py, x1: x + cw, y1: py + ph, idx });
    }
  }
}

// A receipt: one long strip, made along its length and cut into columns (or rows) of the
// picture's height (or width), put side by side. Down the strip: a header, sections — a row
// of labels, a panel, a tear — and a footer with a barcode.
function layTape(out) {
  const s = settings, A = area, down = s.tapeRun === TAPE_RUNS[0];
  const across = down ? A.w : A.h, span = down ? A.h : A.w;
  const tw = clamp(s.tapeW, 5, across);
  const fit = Math.max(1, Math.floor((across + s.tapeGap) / (tw + s.tapeGap)));
  const n = s.tapeCols > 0 ? Math.min(Math.round(s.tapeCols), fit) : fit;
  const off = (across - (n * tw + (n - 1) * s.tapeGap)) / 2;
  const total = n * span, lab = labelRowH(), tg = s.tear === 'none' ? s.gap : Math.max(s.tearGap, 0.5) * 2;
  NOTES.columns = n;
  // the strip's own frame: x across and y along (down), or x along and y across
  const z = Math.max(2, s.labelSize * 1.25), lineH = z * 1.9;
  const headLines = s.tapeHead ? expand(s.headText, { n: 0, count: 0 }).split('|').map(t => t.trim()).filter(Boolean) : [];
  const blockLen = lines => !lines.length ? 0 : down ? lines.length * lineH + lineH * 0.6
    : Math.max(...lines.map(t => strWidth(t, z))) + 2 * lineH;
  const headLen = blockLen(headLines);
  const barLen = s.tapeFoot && s.barcode ? Math.min(tw * 0.5, 22) : 0;
  // the sections
  const rnd = mulberry32(Math.imul((s.seed | 0) + 9, 0x9e3779b1));
  const unit = Math.max(0.5, s.module);
  const sectionLen = () => Math.max(unit * 3, Math.round(mix(Math.min(s.secMin, s.secMax), Math.max(s.secMin, s.secMax), rnd()) / unit) * unit);
  const items = [];             // { kind, t0, len }
  let t = 0;
  if (headLen) { items.push({ kind: 'head', t0: 0, len: headLen }); t = headLen + tg / 2; }
  let footLines0 = s.tapeFoot ? expand(s.footText, { n: 0, count: 99 }).split('|').filter(x => x.trim()) : [];
  const footLen = s.tapeFoot ? blockLen(footLines0) + barLen + (barLen ? lineH * 0.6 : 0) : 0;
  const end = total - footLen - (footLen ? tg / 2 : 0);
  const sectionLab = down ? lab : 0;
  const whole = s.tapeFlow === TAPE_FLOWS[1];
  let guard = 0;
  while (t < end - unit * 3 && guard++ < 400) {
    let len = sectionLen() + sectionLab + tg;
    if (whole) {
      const w0 = Math.floor(t / span + 1e-9), wEnd = Math.min((w0 + 1) * span, end);
      if (t + len > wEnd) {
        if (wEnd - t >= sectionLab + tg + unit * 3) len = wEnd - t;
        else if (items.length && items[items.length - 1].kind === 'section') { items[items.length - 1].len += wEnd - t; t = wEnd; continue; }
        else { t = wEnd; continue; }
      }
    } else if (end - (t + len) < sectionLab + tg + unit * 3) len = end - t;
    items.push({ kind: 'section', t0: t, len });
    t += len;
  }
  const secs = items.filter(i => i.kind === 'section');
  NOTES.sections = secs.length;
  NOTES.panels = secs.length;
  if (footLen) items.push({ kind: 'foot', t0: total - footLen, len: footLen });

  // made in the strip's frame
  const S = { black: [], accent: [], text: [], tears: [], panels: [] };
  const box = (t0, len, q0, q1) => down ? [q0, t0, q1, t0 + len] : [t0, q0, t0 + len, q1];
  const textBlock = (lines, t0, len) => {
    lines.forEach((str, i) => {
      if (down) S.text.push(...textLines(str, tw / 2, t0 + lineH * 0.3 + i * lineH + (lineH - z) / 2, z, 'center'));
      else S.text.push(...textLines(str, t0 + len / 2, (tw - lines.length * lineH) / 2 + i * lineH + (lineH - z) / 2, z, 'center'));
    });
  };
  if (headLen) textBlock(headLines, 0, headLen);
  secs.forEach((sec, k) => {
    const plen = sec.len - sectionLab - tg;
    const b = down ? box(sec.t0 + sectionLab, plen, 0, tw) : box(sec.t0, plen, 0, tw - lab);
    const g = panelGlyph(b[2] - b[0], b[3] - b[1], panelRnd(k), glyphOpts(k, secs.length));
    const tok = panelTokens(k, secs.length, b[2] - b[0], b[3] - b[1], g);
    if (down) labelRow(S.text, 0, tw, sec.t0, tok);
    else labelRow(S.text, b[0], b[2], tw - lab, tok);
    putPanel(S, g, b[0], b[1], k);
    S.panels.push({ b, idx: k });
    // the tear, in the middle of the gap after the panel
    if (s.tear !== 'none') {
      const tt = sec.t0 + sec.len - tg / 2;
      S.tears.push(...tearLines(down ? [0, tt, tw, tt] : [tt, 0, tt, tw]));
    }
  });
  if (footLen) {
    const ft = total - footLen, lines = expand(s.footText, { n: 0, count: secs.length }).split('|').map(x => x.trim()).filter(Boolean);
    textBlock(lines, ft, blockLen(lines));
    if (barLen) {
      const br = mulberry32(Math.imul((s.seed | 0) + 13, 0x85ebca77)), bu = Math.max(0.5, penW(penIdx(s.shapePen)) * 1.6);
      const t0 = total - barLen, m = tw * 0.12;
      let q = m;
      while (q < tw - m) {
        const wBar = bu * (1 + Math.floor(br() * 3)), gapB = bu * (1 + Math.floor(br() * 2));
        if (q + wBar > tw - m) break;
        const bb = down ? [q, t0, q + wBar, t0 + barLen * 0.92] : [t0, q, t0 + barLen * 0.92, q + wBar];
        S.black.push(normalise(rectPath(bb[0], bb[1], bb[2], bb[3])));
        q += wBar + gapB;
      }
    }
  }

  // cut into strips and laid side by side
  for (let c = 0; c < n; c++) {
    const w0 = c * span, q0 = off + c * (tw + s.tapeGap);
    const win = down ? [rectPath(0, w0, tw, w0 + span)] : [rectPath(w0, 0, w0 + span, tw)];
    const dx = down ? A.x0 + q0 : A.x0 - w0, dy = down ? A.y0 - w0 : A.y0 + q0;
    out.black.push(...movePaths(inter(S.black, win), dx, dy));
    out.accent.push(...movePaths(inter(S.accent, win), dx, dy));
    const mv = lines => clipLines(lines.map(l => l.map(([x, y]) => P(x, y))), win).map(l => l.map(p => [p.X / CS + dx, p.Y / CS + dy]));
    out.text.push(...mv(S.text));
    out.tears.push(...mv(S.tears));
    for (const p of S.panels) {
      const b = p.b, a0 = down ? b[1] : b[0], a1 = down ? b[3] : b[2];
      if (a1 <= w0 || a0 >= w0 + span) continue;
      const lo = Math.max(a0, w0), hi = Math.min(a1, w0 + span);
      const bb = down ? [b[0], lo, b[2], hi] : [lo, b[1], hi, b[3]];
      PANELS.push({ x0: bb[0] + dx, y0: bb[1] + dy, x1: bb[2] + dx, y1: bb[3] + dy, idx: p.idx });
    }
    // the edges of the strip, to cut it out by
    const r = down ? [A.x0 + q0, A.y0, A.x0 + q0 + tw, A.y0 + span] : [A.x0, A.y0 + q0, A.x0 + span, A.y0 + q0 + tw];
    if (s.tapeEdges === 'lines') {
      out.tears.push([[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]], [r[0], r[1]]]);
    } else if (s.tapeEdges === 'dots') {
      for (const [x, y] of [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]) out.tears.push([[x, y], [x + (x > r[0] ? -EPS : EPS), y]]);
    }
  }
}

// A tear across the strip, from (x0, y0) to (x1, y1).
function tearLines(seg) {
  const s = settings, [x0, y0, x1, y1] = seg, L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 1e-6) return [];
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux, at = (d, o = 0) => [x0 + ux * d + nx * o, y0 + uy * d + ny * o];
  if (s.tear === 'line') return [[at(0), at(L)]];
  if (s.tear === 'dashes') {
    const out = [], n = Math.max(1, Math.round(L / 3.2));
    for (let i = 0; i < n; i++) out.push([at(L * i / n + L / n * 0.2), at(L * (i + 1) / n - L / n * 0.2)]);
    return out;
  }
  if (s.tear === 'perforation') {
    const out = [], n = Math.max(1, Math.round(L / 1.6));
    for (let i = 0; i <= n; i++) { const p = at(L * i / n); out.push([p, [p[0] + EPS * ux, p[1] + EPS * uy]]); }
    return out;
  }
  // a zigzag, as the teeth of the cutter leave it
  const n = Math.max(2, Math.round(L / 2.4)), a = L / n / 2, pts = [];
  for (let i = 0; i <= 2 * n; i++) pts.push(at(L * i / (2 * n), i % 2 ? a : -a));
  return [pts];
}

// A round logo: a rim, a ring of words, rings of panels bent round the middle, each ring
// so many copies of one panel, and a glyph (or a disc, or rings) in the middle.
function layLogo(out) {
  const s = settings, A = area, cx = A.x0 + A.w / 2, cy = A.y0 + A.h / 2;
  let r = Math.min(A.w, A.h) / 2 * clamp(s.logoSize, 10, 100) / 100;
  const ring = (r0, r1) => [normalise(circlePath(cx, cy, r1)), normalise(circlePath(cx, cy, r0)).reverse()];
  const kerf = Math.max(0.05, s.kerf);
  LOGO = { cx, cy, rings: [] };
  if (s.logoRim > 0 && r > s.logoRim * 2) {
    out.black.push(...ring(r - s.logoRim, r));
    r -= s.logoRim + s.ringGap;
  }
  if (s.logoText && s.logoWords.trim()) {
    const z = clamp(s.logoTextSize, 1, r / 4), band = z * 1.9, rt = r - (band - z) / 2;
    const words = s.logoWords.trim() + ' ', Wd = strWidth(words, z) + z * 5 / 6;
    const circ = 2 * Math.PI * (rt - z / 2), k = Math.max(1, Math.floor(circ / Wd)), Wall = k * Wd;
    for (let j = 0; j < k; j++) {
      for (const line of textLines(words, j * Wd, 0, z, 'left')) {
        const dl = densify([line.map(([x, y]) => P(x, y))], 0.4, false)[0];
        out.text.push(dl.map(q => {
          const x = q.X / CS, y = q.Y / CS, a = -Math.PI / 2 + 2 * Math.PI * x / Wall, rr = rt - y;
          return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
        }));
      }
    }
    r -= band + s.ringGap * 0.6;
  }
  const count = Math.max(1, Math.round(s.rings)) + 1;
  for (let k = 0; k < Math.round(s.rings); k++) {
    const rw = Math.min(s.ringW, r - Math.max(4, s.ringW * 0.5));
    if (rw < 2 * s.module) break;
    const r1 = r, r0 = r - rw, rm = (r0 + r1) / 2, rep = Math.max(1, Math.round(s.ringRepeat));
    const Lr = 2 * Math.PI * rm / rep;
    const g = panelGlyph(Lr, rw, panelRnd(k), glyphOpts(k, count));
    const step = Math.min(0.8, rm * rad(0.8));
    const gb = densify(g.black, step), ga = densify(g.accent, step);
    const acc = isAccentPanel(k);
    for (let j = 0; j < rep; j++) {
      const mir = s.ringMirror && j % 2 === 1;
      const f = (x, y) => {
        const u = mir ? Lr - x : x, a = -Math.PI / 2 + 2 * Math.PI * (j + u / Lr) / rep, rr = r1 - y;
        return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
      };
      const b = mapPaths(gb, f).map(normalise), a = mapPaths(ga, f).map(normalise);
      // a mirrored copy turns the holes the other way as well: rebuilt under the even-odd rule
      (acc ? out.accent : out.black).push(...evenOdd(b));
      out.accent.push(...evenOdd(a));
    }
    LOGO.rings.push({ r0, r1, idx: k });
    r = r0 - s.ringGap;
  }
  const rc = r;
  if (rc > 1) {
    const idx = Math.round(s.rings);
    if (s.logoMiddle === 'disc') out.black.push(normalise(circlePath(cx, cy, rc)));
    else if (s.logoMiddle === 'rings of kerf') {
      const stepR = Math.max(s.module * 1.4, kerf * 2.5);
      let paths = [normalise(circlePath(cx, cy, rc))];
      for (let q = rc - stepR; q > kerf; q -= stepR) paths = diff(paths, ring(q - kerf / 2, q + kerf / 2));
      out.black.push(...paths);
    } else if (s.logoMiddle === 'glyph') {
      const side = rc * 2, o = glyphOpts(idx, count);
      o.symmetry = s.logoSym;
      const g = panelGlyph(side, side, panelRnd(idx), o), disc = [normalise(circlePath(cx, cy, rc))];
      const acc = isAccentPanel(idx);
      const b = inter(movePaths(g.black, cx - rc, cy - rc), disc), a = inter(movePaths(g.accent, cx - rc, cy - rc), disc);
      (acc ? out.accent : out.black).push(...b);
      out.accent.push(...a);
      LOGO.rings.push({ r0: 0, r1: rc, idx });
    }
  }
  NOTES.panels = LOGO.rings.length;
}

let LOGO = null;

function evenOdd(paths) {
  if (!paths.length) return paths;
  const CL = ClipperLib, c = new CL.Clipper(), o = new CL.Paths();
  c.AddPaths(paths, CL.PolyType.ptSubject, true);
  c.Execute(CL.ClipType.ctUnion, o, CL.PolyFillType.pftEvenOdd, CL.PolyFillType.pftEvenOdd);
  return o;
}

////////////////////////////////////////////////////////////////////////////////////////
// Ink
//
// A black shape is pulled in by half the nib: the middle of the pen goes along that line,
// so the ink reaches the edge and no further. That line is gone round once — it takes the
// ink into the corners — and the inside is crossed by passes so many % of a nib apart,
// the first and last of them never further from the line round than a pass. Passes are
// drawn each on its own by default — a rapidograph kept down on black for minutes runs dry —
// or joined into trains where the next one starts beside the end of the last, so the pen is
// lifted only where the shape forks. Black narrower than the nib is left out: the preview
// shows only what the pen can draw.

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
  if (how === 'solid') {
    for (const p of inner) emitPath(p, true);
    scanFill(inner, Math.max(0.02, s.fillPct / 100 * nib) * (coarse ? 3 : 1), s.fillAngle, true);
    return;
  }
  const hatchy = how === 'hatched' || how === 'cross-hatched';
  // what the hatching or the rings are cut to: the middle of the outline's innermost pass
  const region = hatchy && !s.outlineToo ? inner : outlineBand(paths, pen, lay, inner, coarse);
  PEN = pen; LAY = lay;
  if (!region.length || how === 'outline') return;
  const gap = Math.max(nib * 0.5, s.hatchGap);
  if (hatchy) {
    const turns = how === 'cross-hatched' ? [0, s.crossAngle] : [0];
    for (const t of turns) {
      if (s.hatchLine === 'straight') scanFill(region, gap, s.fillAngle + t, s.outlineToo);
      else styledFill(region, gap * (coarse ? 2 : 1), s.fillAngle + t, s.hatchLine);
    }
  } else if (how === 'rings') {
    const g = gap * (coarse ? 2 : 1);
    let cur = region;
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

// The outline, as wide as asked: passes side by side from the edge inwards, as close as the
// solid fill's, in the shapes' pen or the black's outline pen. Up to the nib it is one pass
// half a nib in, as it always was. Returns the middle of the innermost pass — the hatching
// ends on it — or nothing where the outline fills the shape.
function outlineBand(paths, pen, lay, inner, coarse) {
  const s = settings;
  const op = lay === L_BLACK && s.outlinePen >= 1 ? penIdx(s.outlinePen) : pen;
  const on = penW(op), ro = on / 2, W = Math.max(on, s.outlineW);
  PEN = op; LAY = lay;
  if (op === pen && W <= on * 1.0001) {
    for (const p of inner) emitPath(p, true);
    return inner;
  }
  const step = Math.max(0.02, s.fillPct / 100 * on) * (coarse ? 3 : 1);
  const n = W > on * 1.0001 ? Math.ceil((W - on) / step - 1e-9) + 1 : 1;
  let last = null;
  for (let i = 0; i < n; i++) {
    const d = ro + (n > 1 ? i * (W - on) / (n - 1) : 0);
    const ring = op === pen && i === 0 ? inner : offset(paths, -d);
    if (!ring.length) return [];
    for (const p of ring) emitPath(p, true);
    last = ring;
  }
  // a wider hatching pen ends further in, so its ink never runs past the shape
  const end = Math.max(W - ro, penW(pen) / 2);
  return end === W - ro ? last : offset(paths, -end);
}

// The shape's edges seen along lines at angle a: [v0, v1, u0, u1] with v0 < v1, sorted by
// v0, and the edges that lie along such a line, [v, u0, u1].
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

// Where lines v = vs[i] (ascending) cross the edges: the inside between every other two.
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

// A hatching of lines that are not straight: dashes, dots, waves, a zigzag, steps or loops,
// on lines gap mm apart on the grid the straight hatching uses, every wave in step with the
// sheet (its phase is counted from the sheet's origin), so lines run on from one shape into
// the next. Dashes and dots are cut from the passes; the rest are made along the stretches a
// line swings over and clipped to the shape.
function styledFill(paths, gap, angDeg, kind) {
  const s = settings, a = rad(angDeg), ca = Math.cos(a), sa = Math.sin(a);
  const { E, H, vmin, vmax } = scanEdges(paths, ca, sa);
  if (!E.length) return;
  const L = Math.max(0.1, s.waveLen);
  const phaseOf = k => (s.lineShift && (k & 1) ? L / 2 : 0);
  const back = (u, v) => [u * ca - v * sa, u * sa + v * ca];
  if (kind === 'dashed' || kind === 'dotted') {
    const k0 = Math.ceil(vmin / gap), k1 = Math.floor(vmax / gap), vs = [];
    for (let k = k0; k <= k1; k++) vs.push(k * gap);
    const X = crossings(E, vs), d = L * clamp(s.dashPct, 1, 99) / 100;
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i], ph = phaseOf(k0 + i), xs = X[i];
      for (let j = 0; j + 1 < xs.length; j += 2) {
        const ua = xs[j], ub = xs[j + 1];
        if (kind === 'dotted') {
          for (let u = ph + Math.ceil((ua - ph) / L) * L; u <= ub; u += L) emitDot(...back(u, v));
        } else {
          for (let u = ph + Math.floor((ua - ph) / L) * L; u < ub; u += L) {
            const lo = Math.max(u, ua), hi = Math.min(u + d, ub);
            if (hi - lo > 1e-4) { const p = back(lo, v), q = back(hi, v); emit([p[0], q[0]], [p[1], q[1]], 2); }
          }
        }
      }
    }
    return;
  }
  const A = Math.max(0, s.waveAmp);
  const k0 = Math.ceil((vmin - A) / gap), k1 = Math.floor((vmax + A) / gap);
  if (k1 < k0) return;
  // the stretches of each line where the shape is within reach of its swing
  const los = [], his = [];
  for (let k = k0; k <= k1; k++) { los.push(k * gap - A); his.push(k * gap + A); }
  const XL = crossings(E, los), XH = crossings(E, his);
  const Hs = H.slice().sort((p, q) => p[0] - q[0]);
  const pad = L + A + 0.01;
  const shape = waveShape(kind, L, A);
  let active = [], ei = 0, hi0 = 0;
  for (let i = 0; i <= k1 - k0; i++) {
    const k = k0 + i, v = k * gap, lo = los[i], hi = his[i];
    while (ei < E.length && E[ei][0] <= hi) active.push(E[ei++]);
    active = active.filter(e => e[1] >= lo);
    // the edges a line of this row may cross: [au, av, bu, bv, umin, umax]
    const cand = [], spans = [];
    for (const e of active) {
      const ta = Math.max(e[0], lo), tb = Math.min(e[1], hi);
      if (ta > tb) continue;
      const ua = e[2] + (ta - e[0]) * (e[3] - e[2]) / (e[1] - e[0]), ub = e[2] + (tb - e[0]) * (e[3] - e[2]) / (e[1] - e[0]);
      cand.push([e[2], e[0], e[3], e[1], Math.min(ua, ub), Math.max(ua, ub)]);
      spans.push([Math.min(ua, ub), Math.max(ua, ub)]);
    }
    while (hi0 < Hs.length && Hs[hi0][0] < lo) hi0++;
    for (let h = hi0; h < Hs.length && Hs[h][0] <= hi; h++) {
      const [hv, ua, ub] = Hs[h];
      cand.push([ua, hv, ub, hv, ua, ub]);
      spans.push([ua, ub]);
    }
    for (const xs of [XL[i], XH[i]]) for (let j = 0; j + 1 < xs.length; j += 2) spans.push([xs[j], xs[j + 1]]);
    if (!spans.length) continue;
    spans.sort((p, q) => p[0] - q[0]);
    const cut = rowCutter(cand, spans[0][0] - pad, spans[spans.length - 1][1] + pad, L);
    const ph = phaseOf(k);
    let u0 = spans[0][0] - pad, u1 = spans[0][1] + pad;
    const flush = () => cut(wavePts(shape, u0, u1, ph), v, back);
    for (let j = 1; j < spans.length; j++) {
      if (spans[j][0] - pad <= u1) { u1 = Math.max(u1, spans[j][1] + pad); continue; }
      flush();
      u0 = spans[j][0] - pad; u1 = spans[j][1] + pad;
    }
    flush();
  }
}

// Keeps the parts of one row's lines inside the shape. Every line starts outside it (well
// before the first of the shape in its reach), and goes in and out at each edge it crosses;
// the edges are looked up by where along the row they are. A point on an edge's line counts
// as on its positive side, so a line through a corner crosses once or not at all.
function rowCutter(cand, uLo, uHi, L) {
  const nb = clamp(Math.ceil((uHi - uLo) / Math.max(0.25, L / 2)), 1, 4096), bw = (uHi - uLo) / nb || 1;
  const buckets = Array.from({ length: nb }, () => []);
  const bOf = u => clamp(Math.floor((u - uLo) / bw), 0, nb - 1);
  cand.forEach((c, ci) => { for (let b = bOf(c[4]), b1 = bOf(c[5]); b <= b1; b++) buckets[b].push(ci); });
  const seen = new Int32Array(cand.length).fill(-1);
  let stamp = 0;
  const ts = [];
  return (pts, v, back) => {
    let inside = false, xs = [], ys = [];
    const put = (u, w) => { const q = back(u, v + w); xs.push(q[0]); ys.push(q[1]); };
    const out = () => { if (xs.length >= 2) emit(xs, ys, xs.length); xs = []; ys = []; };
    for (let j = 0; j + 1 < pts.length; j++) {
      const pu = pts[j][0], pw = pts[j][1] + v, qu = pts[j + 1][0], qw = pts[j + 1][1] + v;
      const du = qu - pu, dw = qw - pw;
      ts.length = 0;
      stamp++;
      for (let b = bOf(Math.min(pu, qu)), b1 = bOf(Math.max(pu, qu)); b <= b1; b++) {
        for (const ci of buckets[b]) {
          if (seen[ci] === stamp) continue;
          seen[ci] = stamp;
          const c = cand[ci];
          // the edge's ends on either side of the segment's line, and the segment's on either side of the edge's
          const sa = du * (c[1] - pw) - dw * (c[0] - pu), sb = du * (c[3] - pw) - dw * (c[2] - pu);
          if ((sa >= 0) === (sb >= 0)) continue;
          const eu = c[2] - c[0], ew = c[3] - c[1];
          const tp = eu * (pw - c[1]) - ew * (pu - c[0]), tq = eu * (qw - c[1]) - ew * (qu - c[0]);
          if ((tp >= 0) === (tq >= 0)) continue;
          ts.push(tp / (tp - tq));
        }
      }
      if (ts.length > 1) ts.sort((p, q) => p - q);
      for (const t of ts) {
        put(pu + du * t, pw + dw * t - v);
        if (inside) out();
        inside = !inside;
      }
      if (inside) put(qu, qw - v);
    }
    out();
  };
}

const WAVE_TURN = 15;              // ° — the most a hatching's curve turns at one point (plotly slows past 20)

// One period of a line of the hatching, as [phase (0–1), how far off the line] — the curves
// cut where they have turned WAVE_TURN since the last point, so they are fine at the bends
// and long where they run straight.
function waveShape(kind, L, A) {
  const TAU = 2 * Math.PI, turn = rad(WAVE_TURN);
  if (kind === 'zigzag') return { kind, L, A, pts: [[0, -A], [0.5, A]] };
  if (kind === 'steps') return { kind, L, A, pts: [[0, -A], [0.5, -A], [0.5, A], [1, A]] };
  const c = L / TAU, k = TAU / L;
  // how fast the curve turns, per radian of its parameter
  const rate = kind === 'waves'
    ? t => Math.abs(A * k * Math.sin(t)) / (1 + Math.pow(A * k * Math.cos(t), 2))
    : t => Math.abs(A * c * Math.cos(t) - A * A) / Math.max(1e-12, c * c + A * A - 2 * A * c * Math.cos(t));
  const at = kind === 'waves' ? t => [t / TAU, A * Math.sin(t)] : t => [(c * t - A * Math.sin(t)) / L, -A * Math.cos(t)];
  const N = 4096, most = TAU / (kind === 'waves' ? 8 : 12), pts = [at(0)];
  let acc = 0, last = 0;
  for (let i = 1; i < N; i++) {
    const t = i * TAU / N;
    acc += rate(t - TAU / N / 2) * TAU / N;
    if (acc >= turn || t - last >= most) { pts.push(at(t)); acc = 0; last = t; }
  }
  return { kind, L, A, pts };
}

// The line within u0 to u1 — whole periods, counted from the sheet's origin — as [u, how far
// off the line]. It must not run past them: beyond is another stretch, maybe inside a shape.
// Both ends are then at most a period and a swing in, and the stretch is padded by that.
function wavePts(shape, u0, u1, ph) {
  const { L, A, pts } = shape, out = [];
  // a loop reaches A before and after its own place along the line
  const m0 = Math.ceil((u0 - ph + A) / L), m1 = Math.floor((u1 - ph - A) / L);
  if (m1 <= m0) return out;
  for (let m = m0; m < m1; m++) for (const [f, w] of pts) out.push([ph + (m + f) * L, w]);
  out.push([ph + m1 * L + pts[0][0] * L, pts[0][1]]);
  return out;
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
// sheet, joined into trains back and forth — no longer than `trainMax` metres of line, so a
// rapidograph gets a lift, and air, now and then: drawn black for minutes it runs dry.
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

function emitPts(pts) {
  if (pts.length < 2) return;
  emit(pts.map(p => p[0]), pts.map(p => p[1]), pts.length);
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
  if (area.w < 2 || area.h < 2) return null;
  const s = settings, coarse = !!drag || busy;
  FR.cx = (area.x0 + area.x1) / 2; FR.cy = (area.y0 + area.y1) / 2;
  FR.hw = area.w / 2; FR.hh = area.h / 2; FR.S = Math.min(FR.hw, FR.hh);
  AREAS = [];
  for (let i = 0; i < SLOTS; i++) AREAS.push(penArea(i));
  SINK = makeSink();
  PANELS = []; LOGO = null;
  NOTES = { black: 0, lost: 0, panels: 0, sections: 0, columns: 0, small: false };
  parseRolls();
  VIEW = { s: s.zoom / 100, cx: FR.cx, cy: FR.cy, dx: s.moveX, dy: s.moveY };

  const C = compose();
  const zoomed = VIEW.s !== 1 || VIEW.dx || VIEW.dy;
  const clip = clipShape();
  const fit = paths => inter(union(zoomed ? mapPaths(paths, viewTo) : paths), clip);
  const black = fit(C.black), accent = diff(fit(C.accent), black);
  NOTES.black = areaOf(black) + areaOf(accent);
  const fitLines = lines => {
    const L = lines.map(l => l.map(([x, y]) => zoomed ? P(...viewTo(x, y)) : P(x, y)));
    return clipLines(L, clip);
  };
  inkShapes(black, penIdx(s.shapePen), L_BLACK, s.fill, coarse);
  inkShapes(accent, penIdx(s.accentPen), L_ACCENT, s.fill, coarse);

  const labelPen = penIdx(s.accent === 'labels' ? s.accentPen : s.labelPen);
  const text = fitLines(C.text);
  if (text.length) {
    if (s.labelWeight > penW(labelPen) * 1.05) {
      const polys = inter(union(offset(text, s.labelWeight / 2 * VIEW.s, 'miter', 'square')), clip);
      inkShapes(polys, labelPen, L_LABELS, 'solid', coarse);
    } else {
      PEN = labelPen; LAY = L_LABELS;
      for (const l of text) emitPath(l, false);
    }
  }
  PEN = penIdx(s.tearPen); LAY = L_TEARS;
  for (const l of fitLines(C.tears)) emitPath(l, false);
  borderLines();
  cropMarkDots();

  const S2 = SINK, parts = S2.parts.concat([S2]);
  let np = 0, ns = 0;
  for (const p of parts) { np += p.pts.length; ns += p.ink.length; }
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

// A stroke shorter than the shortest asked for is left out — not a dot of the cut guides,
// a perforation, a tape's corner or a dotted hatching, which are dots on purpose (a dot is a
// stub exactly EPS long).
function dropShort(sh) {
  const min = settings.minPiece, n = sh.ink.length;
  if (!(min > 0)) return sh;
  const keep = [];
  for (let i = 0; i < n; i++) {
    if (sh.lay[i] === L_GUIDES || sh.lay[i] === L_TEARS) { keep.push(i); continue; }
    let L = 0;
    for (let k = sh.off[i]; k < sh.off[i + 1] - 1; k++) L += Math.hypot(sh.pts[k * 2 + 2] - sh.pts[k * 2], sh.pts[k * 2 + 3] - sh.pts[k * 2 + 1]);
    if (L >= min || (sh.off[i + 1] - sh.off[i] === 2 && Math.abs(L - EPS) < 1e-9)) keep.push(i);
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
// younger than `dry` seconds is left for later. The paper round a line is wet wider than
// the ink (`wetZone`, twice the line by default): a stroke that only comes near is over it too. The smallest coats go first: while nothing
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
  try { return new Set(JSON.parse(localStorage.getItem('p5js28-folded') || '[]')); }
  catch (e) { return new Set(); }
}

function saveFolded(set) {
  try { localStorage.setItem('p5js28-folded', JSON.stringify([...set])); } catch (e) { /* no storage */ }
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
function addPenSelect(parent, labelText, key, hint, noneLabel) {
  const field = createDiv('').parent(parent).class('field');
  fieldDivs[key] = field;
  createSpan(labelText).parent(field).class('label');
  const sel = createSelect().parent(field);
  if (noneLabel) sel.option(noneLabel, '0');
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
    for (const opt of o) { const i = Number(opt.value) - 1; if (i >= 0 && i < SLOTS) opt.text = penLabel(i); }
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
