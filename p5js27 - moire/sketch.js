////////////////////////////////////////////////////////////////////////////////////////
// Moiré — gratings laid over gratings
//
// Two sets of lines that are almost the same beat against each other: where they fall
// together there is paper between them, where they fall apart the paper is covered, and the
// eye joins those places into broad soft fringes that are in neither set. The whole sheet
// here is made of that. A layer is a pattern of fine lines — straight, waving, rings, rays,
// spirals, zone plates, hyperbolas … — or of small marks on a lattice, and up to six of them
// are laid over one another, each a little turned, a little wider, a little off, in a pen of
// its own.
//
// A line pattern is a phase: a number φ at every place of the sheet, the lines being where
// it is whole. Two layers then make a fringe wherever φ₁ − φ₂ is whole, so the moiré is not
// left to luck; it can be measured, drawn, used to cut a layer — and bent. A landscape of
// simplex noise under the sheet is added to the phases, a different share of it to every
// layer, and the fringes become its contour lines whatever the pattern is; the steepest of
// it is held back so that no fringe gets narrower than a few lines, under which the eye
// would no longer see one. Or the landscape is seen from the side, in relief, all the layers
// lying on it, what is behind a hill left out.
//
// The lines are found by marching squares over the phase, every crossing pinned down on the
// true phase and every piece halved until it lies on its line, so no two layers differ by
// anything but what was asked — a moiré magnifies every error, too.
////////////////////////////////////////////////////////////////////////////////////////

const PAPER_SIZES = {
  'A0': [841, 1189], 'A1': [594, 841], 'A2': [420, 594],
  'A3': [297, 420],  'A4': [210, 297], 'A5': [148, 210],
  'B0': [1000, 1414],'B1': [707, 1000],'B2': [500, 707],
  'B3': [353, 500],  'B4': [250, 353], 'B5': [176, 250],
};
const PAPERS = Object.keys(PAPER_SIZES).concat('custom');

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

const NL = 6;                      // layers
const LINE_PATS = ['straight', 'sines', 'swaying sines', 'zigzag', 'waves quickening', 'breathing lines',
  'cloth waves', 'parabolas', 'noise lines', 'quilt',
  'rings', 'flower rings', 'ellipses', 'polygon rings', 'zone plate',
  'rays', 'twisted rays', 'spiral', 'log spiral',
  'hyperbolas', 'confocal ellipses', 'confocal hyperbolas', 'dipole', 'two wells', 'noise contours',
  'square grid', 'triangle grid'];
const MARK_PATS = ['dots', 'circles', 'double circles', 'squares', 'triangles', 'hexagons', 'plus signs',
  'crosses', 'dashes', 'stars', 'flowers', 'fish scales', 'hexagon net', 'tumbling blocks', 'truchet',
  '10 print'];
const PATS = LINE_PATS.concat(MARK_PATS);
const SAME = 'as layer 1';
const LATTICES = ['square', 'hex', 'bricks', 'rings', 'sunflower', 'jittered', 'random'];
const FIXED_LATTICE = { 'hexagon net': 'hex', 'tumbling blocks': 'hex', 'truchet': 'square', '10 print': 'square' };
const STYLES = ['line', 'dashed', 'dotted', 'zigzag', 'squiggle'];
const CUTS = ['everywhere', 'disc', 'square', 'ring', 'stripes', 'checker', 'noise patches', 'the hills',
  'bright fringes', 'dark fringes'];
const LANDS = ['none', 'simplex', 'ripples', 'dome', 'formula', 'word', 'photo'];
const LAND_HOW = ['as contour fringes', 'pushed one way', 'pushed up the slope', 'swept round the hills'];
const LAND_KINDS = ['smooth', 'ridged', 'billowed', 'pitted'];
const FRAMES = ['rectangle', 'rounded', 'disc', 'ellipse', 'hexagon', 'diamond', 'arch'];
const FITS = ['fill the picture', 'the whole block'];
const BORDERS = ['none', 'line', 'double'];
const FACES = ['sans', 'serif', 'mono'];
const MARK_AT = ['sheet', 'picture'];

const FORMULAS = [
  { label: '— a formula to start from —' },
  { label: 'egg crate',        f: 'sin(5*x)*sin(5*y)' },
  { label: 'pinwheel',         f: 'sin(9*r - 3*a)' },
  { label: 'target',           f: 'cos(8*r)' },
  { label: 'drapery',          f: 'sin(7*x + 2*sin(4*y))' },
  { label: 'two wells',        f: 'exp(-6*hypot(x-0.6,y)^2) + exp(-6*hypot(x+0.6,y)^2)' },
  { label: 'a sphere',         f: 'sqrt(max(0, 0.81 - r*r))' },
  { label: 'petals',           f: 'cos(5*a) * exp(-r) + 0.5*cos(6*r)' },
  { label: 'noise in bands',   f: 'sin(7*noise(1.4*x, 1.4*y))' },
];

// What goes on the sheet: the layers, the moiré's own fringes, the land's contour lines,
// the edge of the land, the border and the dots to cut the picture out by.
const LAYERS = [];
for (let k = 1; k <= NL; k++) LAYERS.push({ id: `layer${k}`, label: `layer ${k}`, pen: `l${k}Pen` });
LAYERS.push({ id: 'fringes', label: 'fringe lines', pen: 'fringePen' },
            { id: 'contours', label: 'contour lines', pen: 'contourPen' },
            { id: 'edge', label: 'edge of the land', pen: 'edgePen' },
            { id: 'border', label: 'border', pen: 'borderPen' },
            { id: 'guides', label: 'cut guides', pen: 'l1Pen' });
const L_FRINGE = NL, L_CONTOUR = NL + 1, L_EDGE = NL + 2, L_BORDER = NL + 3, L_GUIDES = NL + 4;

const MAX_STROKES    = 400_000;
const MAX_MARKS      = 150_000;    // marks in a layer
const BUSY_STROKES   = 40_000;
const LAND_CELLS     = 260_000;
const PHASE_CELLS    = 700_000;
const SIMPLIFY       = 0.008;      // mm — how far a stroke may be straightened
const MARK_SIMPLIFY  = 0.0015;     // mm — the same for small marks, whose curves must not get corners
const ON_LINE        = 0.012;      // mm — how far a piece may stray from its line
const EPS            = 0.01;       // mm — the stub that stands in for a dot
const PREVIEW_MAX_PX = 1500;
const PEN_CYCLE_S    = 0.3;
const DRAW_SPEED     = 60;
const TRAVEL_SPEED   = 150;
const DRAG_DEG_PX    = 0.03;
const WHEEL_ZOOM     = 0.0015;
const MIN_VIEW       = 5;          // %
const MAX_VIEW       = 5000;
const VIEW_SHIFT     = 20000;      // mm

const settings = {
  // paper
  paper: 'A3',
  orientation: 'landscape',
  customW: 500,
  customH: 400,
  margin: 20,
  paperTone: 'white',
  paperColor: '#fbfaf5',   // the preview only — the files have no background
  border: 'none',
  cropMarks: true,         // cut guides — dots to lay the guillotine's blade through
  cropMarkAt: 'sheet',
  cropMarkGap: 400,        // mm — the most that is ever left between two dots
  frame: 'rectangle',      // the shape the picture is cut to

  // the pens
  pen1Kind: 'black',  pen1W: 0.35, pen1Col: '#1b1b1b',
  pen2Kind: 'red',    pen2W: 0.35, pen2Col: '#c8261d',
  pen3Kind: 'blue',   pen3W: 0.35, pen3Col: '#1f4fa8',
  pen4Kind: 'green',  pen4W: 0.35, pen4Col: '#1c7a46',
  pen5Kind: 'orange', pen5W: 0.35, pen5Col: '#e0701a',
  pen6Kind: 'violet', pen6W: 0.35, pen6Col: '#6a3b9c',
  borderPen: 1,
  inkMix: true,            // the preview shows inks through one another

  seed: 7,

  // what the layers share
  pitch: 1.2,           // mm from one line to the next
  angle: 0,             // ° — 0 upright
  detail: 0.8,          // mm between two readings of the phase
  crowd: 0.35,          // mm — the pen is up where a layer's lines come closer than this
  crowdHow: 'thin them out',
  minPiece: 0.8,        // mm — a shorter stroke is dropped
  penDown: 0,           // % of the nib — a hop shorter than this is drawn, not lifted over

  // the land
  land: 'simplex',
  landHow: 'as contour fringes',
  fringes: 9,           // fringes from the lowest valley to the highest hill
  fringeMin: 5,         // lines — no fringe of the land is narrower than this; 0 — let it be
  landAngle: 0,         // ° — the way the land pushes; 0 across the lines
  landScale: 190,       // mm — a hill and its valley
  landKind: 'smooth',
  landOctaves: 2,
  landLacunarity: 2,
  landGain: 35,         // %
  landPeak: 0,          // %
  landSteps: 0,
  landStepSoft: 25,     // %
  landWarp: 0,          // %
  landWarpScale: 150,   // %
  landStretch: 100,     // %
  landTurn: 0,          // °
  landX: 0,             // mm
  landY: 0,
  landTime: 0,
  landSea: -100,        // %
  landEdge: 0,          // %
  landSoft: 4,          // mm — a word or a photo blurred
  rippleLen: 110,       // mm
  fnExpr: 'sin(5*x)*sin(5*y)',
  word: 'MOIRÉ',
  wordSize: 60,         // %
  wordFace: 'sans',
  swirl: 0,             // mm — all layers carried along by noise together
  swirlScale: 160,      // mm

  // the land seen
  relief: 0,            // mm from its lowest valley to its highest hill
  viewTilt: 0,          // ° — 0 from straight above
  viewTurn: 0,          // °
  perspective: 0,       // %
  reliefFit: 'fill the picture',
  hidden: true,
  contours: 0,          // contour lines at so many heights
  contourPen: 2,
  landEdgeLine: false,
  edgePen: 1,

  // the moiré itself
  fringeLines: 'none',
  fringeA: 1,
  fringeB: 2,
  fringePen: 2,

  zoom: 100,            // %
  moveX: 0,             // mm
  moveY: 0,

  // output
  optimiseOrder: true,
  joinStrokes: true,    // strokes that meet end to end are drawn as one
  wetSafe: true,        // the order keeps the pen off ink still wet
  dryTime: 120,         // s — how long ink stays wet
  liveUpdate: true,
  showGuides: false,
  pngDpi: 200,
};
const CROWDS = ['thin them out', 'leave it bare'];
const FRINGE_LINES = ['none', 'bright', 'dark', 'both'];
const LAND_SHARE = [0, 100, -100, 200, -200, 300];

for (let k = 1; k <= NL; k++) {
  Object.assign(settings, {
    [`l${k}On`]: k <= 2,
    [`l${k}Pen`]: k,
    [`l${k}Pat`]: k === 1 ? 'straight' : SAME,
    [`l${k}Pitch`]: 100,        // % of the pitch
    [`l${k}Turn`]: k === 1 ? 0 : k === 2 ? 1 : 2 * k - 3,
    [`l${k}X`]: 0,              // mm
    [`l${k}Y`]: 0,
    [`l${k}Phase`]: 0,          // % of the pitch
    [`l${k}Stretch`]: 100,      // % along the lines
    [`l${k}Amp`]: 8,            // mm
    [`l${k}Len`]: 80,           // mm
    [`l${k}Count`]: 6,
    [`l${k}Lattice`]: 'hex',
    [`l${k}Size`]: 70,          // % of the pitch
    [`l${k}Land`]: LAND_SHARE[k - 1], // % of the land it takes
    [`l${k}Slice`]: 0,          // its own slice of the noise
    [`l${k}Style`]: 'line',
    [`l${k}Dash`]: 4,           // mm
    [`l${k}Gap`]: 1.5,          // mm
    [`l${k}Weight`]: 0,         // mm — a bar this wide; 0 — one stroke
    [`l${k}Cut`]: 'everywhere',
    [`l${k}CutSize`]: 60,       // %
    [`l${k}CutX`]: 0,           // %
    [`l${k}CutY`]: 0,
    [`l${k}CutOut`]: false,
  });
}
// every link made before counts on these: the meaning of a key never changes
const DEFAULTS = { ...settings };

// ---------------------------------------------------------------------------------------
// A scene is the whole picture, but the sheet and the pens stay as they are.

const SCENES = [
  { label: '— select a scene —' },
  { label: 'Hills out of two straight gratings', s: {} },
  { label: 'Straight, turned by two degrees', s: { land: 'none', l2Turn: 2 } },
  { label: 'Straight, a little wider — slow bars', s: { land: 'none', l2Turn: 0, l2Pitch: 96 } },
  { label: 'Sinusoids against sinusoids', s: {
      land: 'none', l1Pat: 'sines', l1Amp: 9, l1Len: 90, l2Turn: 2.4, l2Y: 12, pitch: 1.3 } },
  { label: 'Swaying sinusoids on the land', s: {
      l1Pat: 'swaying sines', l1Amp: 7, l1Len: 110, l2Turn: 1.2, fringes: 7 } },
  { label: 'Zigzags', s: { land: 'none', l1Pat: 'zigzag', l1Amp: 12, l1Len: 70, l2Turn: 2.8, pitch: 1.4 } },
  { label: 'Waves quickening', s: { land: 'none', l1Pat: 'waves quickening', l1Amp: 6, l1Len: 90, l2Y: 7, l2Turn: 1 } },
  { label: 'Breathing lines', s: { land: 'none', l1Pat: 'breathing lines', l1Amp: 8, l1Len: 130, l2X: 10, l2Turn: 1.5 } },
  { label: 'Cloth waves', s: { land: 'none', l1Pat: 'cloth waves', l1Amp: 16, l1Len: 120, l2X: 5, l2Y: 10, l2Turn: 1.4 } },
  { label: 'Parabolas crossed', s: { land: 'none', l1Pat: 'parabolas', l1Len: 120, l2Y: 8, l2Turn: 1 } },
  { label: 'Two sets of rings', s: { land: 'none', l1Pat: 'rings', l1X: -22, l2X: 22, l2Turn: 0, pitch: 1.5 } },
  { label: 'Rings on the land', s: { l1Pat: 'rings', l1X: 0, l2X: 5, l2Turn: 0, fringes: 8, pitch: 1.3 } },
  { label: 'Flower rings', s: { land: 'none', l1Pat: 'flower rings', l1Count: 7, l1Amp: 7, l2Turn: 2.5, l2Pitch: 101, l2X: 2, pitch: 1.4 } },
  { label: 'Rings and straight lines', s: { land: 'none', l1Pat: 'rings', l2Pat: 'straight', l2Turn: 0, pitch: 1.2, l2Pitch: 100 } },
  { label: 'Hexagons in hexagons', s: { land: 'none', l1Pat: 'polygon rings', l1Count: 6, l2Turn: 4, l2Pitch: 102, pitch: 1.4 } },
  { label: 'Zone plates', s: { land: 'none', l1Pat: 'zone plate', l1X: -6, l2X: 6, l2Turn: 0, pitch: 2.6 } },
  { label: 'Rays from two middles', s: { land: 'none', l1Pat: 'rays', l1X: -9, l2X: 9, l2Turn: 0, pitch: 1, crowd: 0.5 } },
  { label: 'Twisted rays', s: { land: 'none', l1Pat: 'twisted rays', l1Amp: 14, l1Len: 120, l2Turn: 5, l2Pitch: 97, pitch: 1.7, crowd: 0.6 } },
  { label: 'Spirals wound apart', s: { land: 'none', l1Pat: 'spiral', l1Count: 9, l2Pat: 'spiral', l2Count: 3, l2Turn: 0, l2X: 6, pitch: 1.4 } },
  { label: 'Log spirals, one each way', s: { land: 'none', l1Pat: 'log spiral', l1Amp: 7, l2Pat: 'log spiral', l2Amp: 8, l2Turn: 0, l2X: 8, pitch: 0.9, crowd: 0.5 } },
  { label: 'Dipoles', s: { land: 'none', l1Pat: 'dipole', l1Len: 80, l2Turn: 3, pitch: 1.1, crowd: 0.5 } },
  { label: 'Confocal ellipses and a shift', s: { land: 'none', l1Pat: 'confocal ellipses', l1Len: 60, l2X: 9, l2Y: 6, l2Turn: 0, pitch: 1.2 } },
  { label: 'Noise contours slid by a hair', s: { land: 'none', l1Pat: 'noise contours', l1Len: 260, l2X: 4, l2Y: 2, l2Turn: 0.6, pitch: 1.1, crowd: 0.5 } },
  { label: 'Quilt', s: { land: 'none', l1Pat: 'quilt', l1Amp: 8, l1Len: 85, l2X: 6, l2Y: 6, l2Turn: 1.4 } },
  { label: 'Terraces', s: { landSteps: 6, landStepSoft: 45, fringes: 12, landOctaves: 1, l2Turn: 0 } },
  { label: 'Ridges drawn out', s: { landKind: 'ridged', landStretch: 260, landTurn: 60, fringes: 10, l2Turn: 0.6 } },
  { label: 'A land swirled', s: { landWarp: 120, landScale: 230, fringes: 9, l1Pat: 'sines', l1Amp: 5, l1Len: 130, l2Turn: 0.8 } },
  { label: 'Moiré carried along by the noise', s: { land: 'none', swirl: 30, swirlScale: 170, l2Turn: 2.5, pitch: 1.4 } },
  { label: 'Grid pushed up the slopes — lenses', s: {
      l1Pat: 'square grid', landHow: 'pushed up the slope', fringes: 12, fringeMin: 3, landOctaves: 1, landScale: 260, l2Turn: 0.6, pitch: 1.8 } },
  { label: 'Dots, two lattices — rosettes', s: { land: 'none', l1Pat: 'circles', l1Size: 62, pitch: 3.2, l2Size: 62, l2Turn: 5 } },
  { label: 'Dots magnified by the land', s: {
      l1Pat: 'circles', l1Size: 60, l2Size: 60, pitch: 3, landHow: 'pushed up the slope', fringes: 10, fringeMin: 3, landOctaves: 1, landScale: 300, l2Turn: 2.5 } },
  { label: 'Hexagon nets', s: { land: 'none', l1Pat: 'hexagon net', pitch: 3.6, l2Turn: 4 } },
  { label: 'Strewn at random, twice — Glass pattern', s: {
      land: 'none', l1Pat: 'circles', l1Lattice: 'random', l1Size: 30, l2Size: 30, pitch: 3, l2Turn: 3, l2Pitch: 101 } },
  { label: 'Sunflowers', s: { land: 'none', l1Pat: 'circles', l1Lattice: 'sunflower', l1Size: 55, l2Size: 55, pitch: 3, l2Turn: 3 } },
  { label: 'Fish scales on the land', s: { l1Pat: 'fish scales', l1Lattice: 'bricks', pitch: 4, fringes: 5, fringeMin: 4, l2Turn: 1.5 } },
  { label: 'Triangle grids', s: { land: 'none', l1Pat: 'triangle grid', pitch: 2.6, l2Turn: 4 } },
  { label: 'Mountains in relief', s: {
      relief: 60, viewTilt: 50, l2Turn: 1.4, fringes: 8, l1Turn: 90, landOctaves: 3, pitch: 1.4 } },
  { label: 'Mountains in perspective', s: {
      relief: 75, viewTilt: 56, perspective: 70, l1Turn: 90, l2Turn: 1.2, fringes: 9, pitch: 1.4, landScale: 160 } },
  { label: 'A block of land, its contours in moiré', s: {
      relief: 60, viewTilt: 48, viewTurn: 28, reliefFit: 'the whole block', landEdgeLine: true, l2Turn: 0.6, fringes: 10 } },
  { label: 'Rings over mountains', s: { l1Pat: 'rings', l2X: 8, l2Turn: 0, relief: 55, viewTilt: 50, fringes: 4, pitch: 1.4 } },
  { label: 'Only where they fall apart', s: { l2Cut: 'dark fringes', l2Turn: 1.6, fringes: 8 } },
  { label: 'Fringes drawn out in red', s: { l2Pen: 1, fringeLines: 'bright', l2Turn: 1.2, fringes: 9 } },
  { label: 'A disc of moiré', s: { l1Pat: 'straight', l2Cut: 'disc', l2CutSize: 82, l2Turn: 3, l2Pat: 'rings', land: 'none' } },
  { label: 'A word in the moiré', s: { land: 'word', word: 'MOIRÉ', wordSize: 70, fringes: 0.5, fringeMin: 0, landSoft: 2, l1Turn: 45, l2Turn: 0, l2Phase: 25, pitch: 1.1, l2Pen: 1 } },
  { label: 'Your photo, as fringes (load one)', s: { land: 'photo', fringes: 3, fringeMin: 3, landSoft: 14, l2Turn: 0, l2Pen: 1 } },
  { label: 'A ball, its rings all moiré', s: { land: 'dome', l1Turn: 90, l2Turn: 0, fringes: 10, frame: 'disc' } },
  { label: 'Three layers — black, black, red', s: { land: 'none', l3On: true, l1Turn: -2, l2Turn: 2, l3Turn: 4, l2Pen: 1, l3Pen: 2, pitch: 1.5 } },
  { label: 'Three rings round a triangle', s: {
      land: 'none', l1Pat: 'rings', l3On: true, l1X: 0, l1Y: -16, l2X: -14, l2Y: 8, l2Turn: 0, l3X: 14, l3Y: 8, l3Turn: 0, l2Pen: 1, l3Pen: 2, pitch: 1.8 } },
  { label: 'Three colours on the land (wants blue)', s: {
      l3On: true, l2Turn: 1.2, l3Turn: -1.2, fringes: 6, pitch: 1.5, l3Pen: 3 } },
  { label: 'Four colours, sines (wants blue and green)', s: {
      land: 'none', l1Pat: 'sines', l1Amp: 10, l1Len: 120, l3On: true, l4On: true, l2Turn: 1.6, l3Turn: 3.2, l4Turn: 4.8, pitch: 2 } },
];

const SCENE_KEEPS = ['paper', 'customW', 'customH', 'margin', 'paperTone', 'paperColor', 'cropMarks', 'cropMarkAt', 'cropMarkGap',
  'inkMix', 'optimiseOrder', 'joinStrokes', 'wetSafe', 'dryTime', 'liveUpdate', 'showGuides', 'pngDpi'];
for (let i = 1; i <= SLOTS; i++) SCENE_KEEPS.push(`pen${i}Kind`, `pen${i}W`, `pen${i}Col`);

function applyScene(sc) {
  const kept = {};
  for (const k of SCENE_KEEPS) kept[k] = settings[k];
  const turn = settings.orientation;
  Object.assign(settings, DEFAULTS, { orientation: turn }, sc.s || {}, kept);
  lastScene = sc.label;
  handLayer = 2;
  checkHand();
  refreshControls();
  resizeForPaper();
}

// A sheet rolled at random, but not a blind one: the layers differ by as little as it takes
// for a handful of fringes to cross the picture.
function surprise() {
  const s = settings, kept = {};
  for (const k of SCENE_KEEPS) kept[k] = s[k];
  const R = Math.random, pick = l => l[Math.floor(R() * l.length)], sgn = () => R() < 0.5 ? -1 : 1;
  const turn = s.orientation;
  Object.assign(s, DEFAULTS, { orientation: turn }, kept);
  const marks = R() < 0.22;
  s.seed = Math.floor(R() * 100000);
  s.l1Pat = marks ? pick(MARK_PATS) : pick(LINE_PATS);
  s.pitch = marks ? +(2.6 + 1.6 * R()).toFixed(1) : +(1.1 + 0.6 * R()).toFixed(1);
  if (/grid/.test(s.l1Pat)) s.pitch = +(s.pitch * 1.6).toFixed(1);
  if (/rays|log spiral|dipole|two wells/.test(s.l1Pat)) { s.pitch = +(s.pitch * 1.3).toFixed(1); s.crowd = 0.6; }
  if (s.l1Pat === 'zone plate') s.pitch = 2;
  s.angle = pick([0, 0, 45, 90, -30, 30]);
  s.l1Amp = Math.round(4 + 12 * R());
  s.l1Len = Math.round(60 + 100 * R());
  s.l1Count = 3 + Math.floor(R() * 8);
  s.l1Lattice = pick(LATTICES);
  for (let k = 1; k <= NL; k++) s[`l${k}Size`] = 60;
  const layers = R() < 0.3 ? 3 : 2, D = Math.hypot(...paperDims());
  s.land = R() < 0.65 ? 'simplex' : 'none';
  s.landKind = pick(LAND_KINDS);
  s.landScale = Math.round(140 + 160 * R());
  s.landOctaves = 1 + Math.floor(R() * 3);
  s.fringes = Math.round(4 + 8 * R());
  s.landHow = marks ? pick(LAND_HOW) : R() < 0.75 ? LAND_HOW[0] : pick(LAND_HOW);
  if (R() < 0.25 && s.land !== 'none') { s.relief = 50; s.viewTilt = 45; }
  for (let k = 2; k <= layers; k++) {
    s[`l${k}On`] = true;
    // so many fringes across the sheet
    const n = 3 + 7 * R(), t = n * s.pitch / D * 180 / Math.PI;
    s[`l${k}Turn`] = +(sgn() * (s.land === 'none' ? t * 1.4 : t * 0.6)).toFixed(2);
    if (R() < 0.4) s[`l${k}Pitch`] = +(100 + sgn() * 100 * n * s.pitch / D * 0.6).toFixed(2);
    if (!/straight|grid/.test(s.l1Pat)) {
      s[`l${k}X`] = +(sgn() * n * s.pitch * 0.6).toFixed(1);
      s[`l${k}Y`] = +(sgn() * n * s.pitch * 0.4 * R()).toFixed(1);
    }
    s[`l${k}Pen`] = k === 3 ? pick([1, 2]) : pick([1, 2, 2]);
  }
  lastScene = '';
  handLayer = 2;
  checkHand();
  update();
  if (!tuneMoire()) refreshControls();
}

// Back to where the moiré is seen: what a layer differs by from layer 1 is made less while the
// fringes between the two are narrower than a few lines, and more while there is hardly one.
function tuneMoire() {
  const s = settings;
  let did = false;
  for (let round = 0; round < 8; round++) {
    let off = false;
    for (let k = 2; k <= NL; k++) {
      if (!s[`l${k}On`]) continue;
      const m = MOIRE.find(q => q.kind === 'fringes' && q.b === k && s[`l${q.a}On`] && q.a === Math.min(...MOIRE.map(w => w.a)));
      if (!m) continue;
      const f = m.lines < 4.5 ? Math.max(0.15, m.lines / 6) : m.span < 0.8 ? 2 : 1;
      if (f === 1) continue;
      off = did = true;
      const o = m.a, mix = (key, to) => { s[`l${k}${key}`] = +(to + (s[`l${k}${key}`] - to) * f).toFixed(3); };
      mix('Turn', s[`l${k}Pat`] === SAME ? 0 : s[`l${o}Turn`]);
      mix('X', s[`l${o}X`]); mix('Y', s[`l${o}Y`]);
      mix('Pitch', s[`l${o}Pitch`]);
      if (f > 1 && s[`l${k}Turn`] === 0 && s[`l${k}Pitch`] === s[`l${o}Pitch`]) s[`l${k}Turn`] = 1;
    }
    if (!off) break;
    update();
  }
  if (did) { refreshControls(); syncUrl(); }
  return did;
}

const setters   = {};
const fieldDivs = {};
let statsDiv, linkDiv, penListDiv, layerButtons = {}, penSelects = [], slotSwatches = [];
let photoNote, fnNote, moireDiv;

let area    = null;          // the margin box, in mm — the picture
let shapes  = null;          // { pts, off, ink, lay } — polylines in mm
let strokes = 0;
let plan    = null;          // { order, flip, ink, travel, downs }
let perPen  = null;
let perLayer = null;
let lastMs  = 0;
let drag    = null;
let busy    = false;         // a slider or the wheel in motion: built coarser, to keep up
let COUNTS  = { marks: [] };
let handLayer = 2;           // the layer the mouse moves

let PHOTO = null;            // { img, name, ver }
let photoVer = 0;
let PHOTO_GREY = null, photoGreyVer = -1;

// A control may stand in two places of the panel: both follow the setting.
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
  updateFnNote();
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

////////////////////////////////////////////////////////////////////////////////////////
// The sheet and the pens

function paperDims() {
  if (settings.paper === 'custom') {
    return [clamp(settings.customW, 20, 5000), clamp(settings.customH, 20, 5000)];
  }
  const [a, b] = PAPER_SIZES[settings.paper] || PAPER_SIZES.A3;
  return settings.orientation === 'portrait' ? [a, b] : [b, a];
}

function penW(i) { return clamp(Number(settings[`pen${i + 1}W`]) || 0.35, 0.05, 30); }
function penCol(i) { return settings[`pen${i + 1}Col`] || '#000000'; }
function penKind(i) { return settings[`pen${i + 1}Kind`] || 'black'; }
function penIdx(v) { return clamp(Math.round(Number(v) || 1), 1, SLOTS) - 1; }

function penLabel(i) {
  const w = penW(i);
  return `${i + 1} · ${penKind(i)} ${w < 1 ? w.toFixed(2) : +w.toFixed(1)} mm`;
}

// The room inside the margin: the picture, and what the lines are cut to.
function drawArea() {
  const [W, H] = paperDims(), m = clamp(settings.margin, 0, Math.min(W, H) / 2 - 1);
  return { x0: m, y0: m, x1: W - m, y1: H - m, w: W - 2 * m, h: H - 2 * m };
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

function setup() {
  applyState(location.hash.replace(/^#/, ''));
  urlWritten = encodeState();
  window.addEventListener('hashchange', onHashChange);
  new ResizeObserver(applyCanvasDisplay).observe(document.getElementById('canvas-container'));

  const [w, h] = paperDims();
  const s = previewScale();
  // two pixels to a preview point whatever the screen: fine lines beat against coarser pixels
  // otherwise, and a moiré of the screen's own would lie over the one on the sheet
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

// Simplex noise in three dimensions, seeded; about −1 … 1.
function makeSimplex3(seed) {
  const rnd = mulberry32(seed), p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1)), t = p[i];
    p[i] = p[j]; p[j] = t;
  }
  const P = new Uint8Array(512), Q = new Uint8Array(512);
  for (let i = 0; i < 512; i++) { P[i] = p[i & 255]; Q[i] = (P[i] % 12) * 3; }
  const G = new Float64Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1,
                              1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1]);
  const F3 = 1 / 3, G3 = 1 / 6;
  return function (x, y, z) {
    const sk = (x + y + z) * F3;
    const i = Math.floor(x + sk), j = Math.floor(y + sk), k = Math.floor(z + sk);
    const t = (i + j + k) * G3;
    const x0 = x - i + t, y0 = y - j + t, z0 = z - k + t;
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0)      { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
      else               { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
    } else {
      if (y0 < z0)       { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
      else if (x0 < z0)  { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
      else               { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    }
    const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
    const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
    const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    let n = 0, c, g;
    c = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
    if (c > 0) { g = Q[ii + P[jj + P[kk]]]; c *= c; n += c * c * (G[g] * x0 + G[g + 1] * y0 + G[g + 2] * z0); }
    c = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
    if (c > 0) { g = Q[ii + i1 + P[jj + j1 + P[kk + k1]]]; c *= c; n += c * c * (G[g] * x1 + G[g + 1] * y1 + G[g + 2] * z1); }
    c = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
    if (c > 0) { g = Q[ii + i2 + P[jj + j2 + P[kk + k2]]]; c *= c; n += c * c * (G[g] * x2 + G[g + 1] * y2 + G[g + 2] * z2); }
    c = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
    if (c > 0) { g = Q[ii + 1 + P[jj + 1 + P[kk + 1]]]; c *= c; n += c * c * (G[g] * x3 + G[g + 1] * y3 + G[g + 2] * z3); }
    return 32 * n;
  };
}


// A formula typed in: only numbers, the coordinates and the functions of Math, so a link
// cannot carry anything else.
const FN_ALLOWED = new Set(['x', 'y', 'r', 'a', 'sin', 'cos', 'tan', 'asin', 'acos',
  'atan', 'atan2', 'sinh', 'cosh', 'tanh', 'exp', 'log', 'sqrt', 'cbrt', 'abs', 'min', 'max',
  'floor', 'ceil', 'round', 'sign', 'pow', 'hypot', 'fract', 'mod', 'clamp', 'mix', 'step',
  'smoothstep', 'noise', 'pi', 'PI', 'tau', 'TAU', 'e', 'E']);

let fnCache = { src: null, out: null };

function compileExpr(str) {
  const src = String(str || '').trim();
  if (fnCache.src === src) return fnCache.out;
  const done = out => { fnCache = { src, out }; return out; };
  if (!src) return done({ err: 'nothing typed' });
  if (src.length > 500) return done({ err: 'too long' });
  if (!/^[0-9A-Za-z_+\-*/%^()., <>=!?:&|\t]*$/.test(src)) {
    return done({ err: 'only numbers, x y r a, + − * / ^ % ( ) and functions' });
  }
  for (const id of src.match(/[A-Za-z_][A-Za-z_0-9]*/g) || []) {
    if (!FN_ALLOWED.has(id)) return done({ err: `unknown name “${id}”` });
  }
  const body = '"use strict";' +
    'const {sin,cos,tan,asin,acos,atan,atan2,sinh,cosh,tanh,exp,log,sqrt,cbrt,abs,min,max,' +
    'floor,ceil,round,sign,pow,hypot}=Math;' +
    'const pi=Math.PI,PI=pi,tau=2*pi,TAU=tau,e=Math.E,E=e;' +
    'const fract=v=>v-Math.floor(v),mod=(v,m)=>v-m*Math.floor(v/m),' +
    'clamp=(v,l,u)=>Math.min(u,Math.max(l,v)),mix=(p,q,t)=>p+(q-p)*t,step=(t,v)=>v<t?0:1,' +
    'smoothstep=(p,q,v)=>{const t=Math.min(1,Math.max(0,(v-p)/(q-p)));return t*t*(3-2*t);};' +
    `return +(${src.replace(/\^/g, '**')});`;
  let fn;
  try {
    fn = new Function('x', 'y', 'r', 'a', 'noise', body);
  } catch (e) {
    return done({ err: 'cannot read it — ' + e.message });
  }
  try {
    if (typeof fn(0.31, -0.22, 0.38, -0.62, () => 0.1) !== 'number') return done({ err: 'it gives no number' });
  } catch (e) {
    return done({ err: e.message });
  }
  return done({ fn });
}

const FACE_FONTS = {
  sans:  '900 SIZEpx "Arial Black", "Helvetica Neue", Helvetica, Arial, sans-serif',
  serif: '700 SIZEpx Georgia, "Times New Roman", Times, serif',
  mono:  '700 SIZEpx Menlo, Consolas, "Courier New", monospace',
};

// The photograph in greys, at most 900 px along its longer side.
function photoGrey() {
  if (!PHOTO) return null;
  if (PHOTO_GREY && photoGreyVer === PHOTO.ver) return PHOTO_GREY;
  const img = PHOTO.img, k = Math.min(1, 900 / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
  for (let i = 0; i < L.length; i++) {
    L[i] = (0.2126 * d[4 * i] + 0.7152 * d[4 * i + 1] + 0.0722 * d[4 * i + 2]) / 255;
  }
  PHOTO_GREY = { w, h, L };
  photoGreyVer = PHOTO.ver;
  return PHOTO_GREY;
}

////////////////////////////////////////////////////////////////////////////////////////
// The view: from the plan onto the paper
//
// The plan is the drawing's own plane, in mm from the middle of the picture. Seen from
// straight above it is the paper, zoomed and moved. In relief the land lifts every place
// of it, the whole is turned and tilted back, and what lies behind a hill is not seen.

let VW = null;
let MX = 0, MY = 0;                // where mapTo has put a place

function makeView(coarse) {
  const s = settings, g = clamp(s.zoom, MIN_VIEW, MAX_VIEW) / 100;
  const V = { cx: (area.x0 + area.x1) / 2 + s.moveX, cy: (area.y0 + area.y1) / 2 + s.moveY, g, fit: 1,
              flat: true, hz: 0 };
  const hw = area.w / 2, hh = area.h / 2, diag = Math.hypot(area.w, area.h);
  const tilt = clamp(s.viewTilt, 0, 80), turn = s.viewTurn;
  if (landOn() && s.relief > 0 && (tilt || turn || s.perspective)) {
    V.flat = false;
    V.hz = s.relief;
    V.ct = Math.cos(rad(tilt)); V.st = Math.sin(rad(tilt));
    V.ca = Math.cos(rad(turn)); V.sa = Math.sin(rad(turn));
    V.D = s.perspective > 0 ? diag * 120 / clamp(s.perspective, 1, 100) : 0;
    V.vx = V.sa * V.st; V.vy = V.ca * V.st; V.vz = V.ct;     // the way to the viewer, on the plan
  }
  VW = V;
  // the part of the plan that reaches the sheet
  let x0, x1, y0, y1;
  V.block = !V.flat && s.reliefFit === 'the whole block';
  if (V.flat) {
    x0 = (area.x0 - V.cx) / g; x1 = (area.x1 - V.cx) / g;
    y0 = (area.y0 - V.cy) / g; y1 = (area.y1 - V.cy) / g;
  } else if (V.block) {
    x0 = -hw; x1 = hw; y0 = -hh; y1 = hh;
    // the block as seen, fitted to the picture
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) for (const z of [-0.5, 0.5]) {
      project(x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * j / 12, z * V.hz * 0.85);
      a0 = Math.min(a0, MX); a1 = Math.max(a1, MX); b0 = Math.min(b0, MY); b1 = Math.max(b1, MY);
    }
    V.fit = Math.min(area.w / (a1 - a0), area.h / (b1 - b0));
    V.cx += (V.cx - (a0 + a1) / 2) * V.fit;
    V.cy += (V.cy - (b0 + b1) / 2) * V.fit;
  } else {
    x0 = y0 = Infinity; x1 = y1 = -Infinity;
    const far = 2.5 * diag / g;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
      if (i % 8 && j % 8) continue;
      const u = (area.x0 + area.w * i / 8 - V.cx) / g, v = (area.y0 + area.h * j / 8 - V.cy) / g;
      for (const z of [-V.hz / 2, V.hz / 2]) {
        let xr, yr;
        if (!V.D) { xr = u; yr = (v + z * V.st) / V.ct; }
        else {
          // from the viewer through the place on the picture, down to the height z
          const pz = V.D * V.ct, py = V.D * V.st, sy = v * V.ct, sz = -v * V.st;
          const dz = sz - pz, t = dz < -1e-6 ? (z - pz) / dz : 50;
          const tt = clamp(t, 0, 12);
          xr = u * tt; yr = py + (sy - py) * tt;
        }
        yr = clamp(yr, -far, far); xr = clamp(xr, -far, far);
        const X = xr * V.ca + yr * V.sa, Y = -xr * V.sa + yr * V.ca;
        x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
      }
    }
  }
  const pad = V.flat || !V.block ? 1.5 / g : 0;
  V.dom = { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
  V.dom.w = V.dom.x1 - V.dom.x0; V.dom.h = V.dom.y1 - V.dom.y0;
  V.scale = g * V.fit;                                        // mm of paper to one of the plan
  V.cell = Math.max(0.05, settings.detail / V.scale * (coarse ? 2.2 : 1));
  V.cell = Math.max(V.cell, Math.sqrt(V.dom.w * V.dom.h / (coarse ? PHASE_CELLS / 5 : PHASE_CELLS)));
  V.coarse = coarse;
}

function project(x, y, z) {
  const V = VW;
  const xr = x * V.ca - y * V.sa, yr = x * V.sa + y * V.ca;
  let f = V.g * V.fit;
  if (V.D) {
    const d = V.D - (yr * V.st + z * V.ct);
    f *= V.D / Math.max(d, V.D * 0.02);
  }
  MX = V.cx + f * xr;
  MY = V.cy + f * (yr * V.ct - z * V.st);
}

function mapTo(x, y) {
  const V = VW;
  if (V.flat) { MX = V.cx + x * V.g; MY = V.cy + y * V.g; } else project(x, y, V.hz * (landAt(x, y) - 0.5));
}

// Whether the land leaves the way to the viewer open. The walk goes as far at a time as the
// steepest of the land lets it, up to over the highest hill.
function seen(x, y) {
  const V = VW;
  let z = V.hz * (landAt(x, y) - 0.5);
  let dx = V.vx, dy = V.vy, dz = V.vz;
  if (V.D) {
    dx = V.D * V.vx - x; dy = V.D * V.vy - y; dz = V.D * V.vz - z;
    const l = Math.hypot(dx, dy, dz);
    dx /= l; dy /= l; dz /= l;
  }
  if (dz < 1e-3) return false;
  const k = Math.hypot(dx, dy), top = V.hz * (LAND.hi - 0.5), steep = LAND.steep * V.hz;
  const h0 = LAND.h;
  // off the skin first: along it the grid's own roughness would hide it
  let t = h0 * 0.6 / Math.max(k, 0.05);
  for (let i = 0; i < 260; i++) {
    const pz = z + t * dz;
    if (pz >= top) return true;
    const px = x + t * dx, py = y + t * dy;
    const c = pz - V.hz * (landAt(px, py) - 0.5);
    if (c < -0.02) return false;
    t += Math.max(h0 * 0.5 / Math.max(k, 0.05), c / (dz + steep * k + 1e-9) );
    if (V.block && (px < V.dom.x0 || px > V.dom.x1 || py < V.dom.y0 || py > V.dom.y1)) return true;
  }
  return true;
}

////////////////////////////////////////////////////////////////////////////////////////
// The land
//
// Heights from 0 to 1 on a grid over the plan, read back through cubic B-splines: smooth
// enough that what is bent by it has no kinks. A layer can have a slice of the noise of its
// own. Pushed up the slope, or round the hills, needs the slopes too, kept beside it.

let LAND = null;                   // the first slice
let LANDS_NOW = new Map();         // slice → { nx, ny, h, x0, y0, H, GX, GY, ... }
let landKeyNow = '';
let SWIRL = null, swirlKeyNow = '';
let landMs = 0, landNote = '';

const LAND_KEYS = ['paper', 'orientation', 'customW', 'customH', 'margin', 'seed', 'land', 'landScale', 'landKind',
  'landOctaves', 'landLacunarity', 'landGain', 'landPeak', 'landSteps', 'landStepSoft', 'landWarp', 'landWarpScale',
  'landStretch', 'landTurn', 'landX', 'landY', 'landTime', 'landSea', 'landEdge', 'landSoft', 'rippleLen', 'fnExpr',
  'word', 'wordSize', 'wordFace', 'landHow'];

function landOn() { return settings.land !== 'none'; }

function landAt(x, y) { return bsp(LAND, LAND.H, x, y); }

function bsp(G, A, x, y) {
  let u = (x - G.x0) / G.h, v = (y - G.y0) / G.h;
  const mu = G.nx - 1, mv = G.ny - 1;
  u = u < 1 ? 1 : u > mu - 2 ? mu - 2 : u;
  v = v < 1 ? 1 : v > mv - 2 ? mv - 2 : v;
  let i = u | 0, j = v | 0;
  if (i > mu - 2) i = mu - 2;
  if (j > mv - 2) j = mv - 2;
  const f = u - i, g = v - j, f1 = 1 - f, g1 = 1 - g;
  const a0 = f1 * f1 * f1, a1 = 3 * f * f * (f - 2) + 4, a2 = 3 * f1 * f1 * (f1 - 2) + 4, a3 = f * f * f;
  const b0 = g1 * g1 * g1, b1 = 3 * g * g * (g - 2) + 4, b2 = 3 * g1 * g1 * (g1 - 2) + 4, b3 = g * g * g;
  const n = G.nx, k = (j - 1) * n + i;
  const k1 = k + n, k2 = k1 + n, k3 = k2 + n;
  return (b0 * (a0 * A[k - 1] + a1 * A[k] + a2 * A[k + 1] + a3 * A[k + 2]) +
          b1 * (a0 * A[k1 - 1] + a1 * A[k1] + a2 * A[k1 + 1] + a3 * A[k1 + 2]) +
          b2 * (a0 * A[k2 - 1] + a1 * A[k2] + a2 * A[k2 + 1] + a3 * A[k2 + 2]) +
          b3 * (a0 * A[k3 - 1] + a1 * A[k3] + a2 * A[k3 + 1] + a3 * A[k3 + 2])) / 36;
}

function gridOver(cells) {
  const D = VW.dom, pad = 2 / VW.scale;
  const w = D.w + 2 * pad, h = D.h + 2 * pad;
  const c = Math.max(Math.sqrt(w * h / cells), 0.35 / VW.scale);
  return { x0: D.x0 - pad - 3 * c, y0: D.y0 - pad - 3 * c, h: c,
           nx: Math.ceil(w / c) + 7, ny: Math.ceil(h / c) + 7 };
}

function ensureLand(coarse) {
  landMs = 0;
  const s = settings, D = VW.dom;
  const domKey = [D.x0, D.y0, D.x1, D.y1].map(v => v.toFixed(3)).join();
  if (!landOn()) { LAND = null; LANDS_NOW.clear(); landKeyNow = ''; }
  else {
    const key = LAND_KEYS.map(k => s[k]).join('|') + domKey + (coarse ? 'c' : '') + (PHOTO ? PHOTO.ver : 0);
    if (key !== landKeyNow) { LANDS_NOW.clear(); landKeyNow = key; landNote = ''; }
    const t0 = performance.now();
    LAND = landSlice(0, coarse);
    for (let k = 1; k <= NL; k++) if (s[`l${k}On`]) landSlice(s[`l${k}Slice`], coarse);
    landMs = performance.now() - t0;
  }
  if (s.swirl > 0) {
    const key = [s.seed, s.swirl, s.swirlScale, domKey, coarse].join('|');
    if (key !== swirlKeyNow) {
      swirlKeyNow = key;
      const G = gridOver(coarse ? 20000 : 60000), na = makeSimplex3(s.seed * 7 + 101), nb = makeSimplex3(s.seed * 7 + 202);
      G.X = new Float32Array(G.nx * G.ny); G.Y = new Float32Array(G.nx * G.ny);
      const S = Math.max(5, s.swirlScale);
      // never so steep that the sheet would fold over itself: the lines must not cross
      const A = Math.min(s.swirl, S * 0.2);
      for (let j = 0, k = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++, k++) {
        const x = (G.x0 + i * G.h) / S, y = (G.y0 + j * G.h) / S;
        G.X[k] = A * na(x, y, 0.5); G.Y[k] = A * nb(x, y, 0.5);
      }
      SWIRL = G;
    }
  } else { SWIRL = null; swirlKeyNow = ''; }
}

function landSlice(slice, coarse) {
  const had = LANDS_NOW.get(slice);
  if (had) return had;
  const G = gridOver(coarse ? LAND_CELLS / 4 : LAND_CELLS), N = G.nx * G.ny;
  const H = G.H = new Float32Array(N);
  const L = landMaker(slice, G);
  for (let j = 0, k = 0; j < G.ny; j++) {
    const y = G.y0 + j * G.h;
    for (let i = 0; i < G.nx; i++, k++) H[k] = L(G.x0 + i * G.h, y);
  }
  // the slopes, and how steep it gets: what nineteen places out of twenty are no steeper than
  const { nx, ny, h } = G;
  let hi = 0;
  for (let k = 0; k < N; k++) if (H[k] > hi) hi = H[k];
  G.hi = hi;
  const push = settings.landHow === LAND_HOW[2] || settings.landHow === LAND_HOW[3];
  G.GX = new Float32Array(N); G.GY = new Float32Array(N);
  const steeps = [];
  let steep = 0;
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const k = j * nx + i, gx = (H[k + 1] - H[k - 1]) / (2 * h), gy = (H[k + nx] - H[k - nx]) / (2 * h);
    G.GX[k] = gx; G.GY[k] = gy;
    const m = Math.hypot(gx, gy);
    if (m > steep) steep = m;
    if ((i * 7 + j * 13) % 11 === 0) steeps.push(m);
  }
  steeps.sort((a, b) => a - b);
  G.g95 = steeps.length ? Math.max(1e-9, steeps[Math.floor(steeps.length * 0.95)]) : 1e-9;
  G.steep = steep;
  G.rate = G.g95;                        // how fast the push changes, at a push of one
  if (push) {
    // pushed by the slope itself, the steepest usual slope a push of one
    if (settings.landHow === LAND_HOW[3]) { const t = G.GX; G.GX = G.GY.map(v => -v); G.GY = t; }
    const k1 = 1 / (2 * G.g95);
    const rates = [];
    for (let k = 0; k < N; k++) { G.GX[k] *= k1; G.GY[k] *= k1; }
    for (let j = 2; j < ny - 2; j += 2) for (let i = 2; i < nx - 2; i += 2) {
      const k = j * nx + i;
      rates.push(Math.max(Math.hypot(G.GX[k + 1] - G.GX[k - 1], G.GX[k + nx] - G.GX[k - nx]),
                          Math.hypot(G.GY[k + 1] - G.GY[k - 1], G.GY[k + nx] - G.GY[k - nx])) / (2 * h));
    }
    rates.sort((a, b) => a - b);
    G.rate = Math.max(1e-9, rates[Math.floor(rates.length * 0.99)] || 0);
  }
  LANDS_NOW.set(slice, G);
  return G;
}

// The height at a place of the plan, 0 … 1.
function landMaker(slice, G) {
  const s = settings, S0 = Math.min(area.w, area.h) / 2;
  const an = rad(s.landTurn), ca = Math.cos(an), sa = Math.sin(an);
  const ox = s.landX, oy = s.landY;
  const peak = clamp(s.landPeak, -100, 100) / 100;
  const steps = Math.round(clamp(s.landSteps, 0, 60)), soft = clamp(s.landStepSoft, 0, 100) / 100;
  const sea01 = (clamp(s.landSea, -100, 100) / 100 + 1) / 2;
  const eR = clamp(s.landEdge, 0, 100) / 100 * S0, hw = area.w / 2, hh = area.h / 2;
  let raw;
  if (s.land === 'simplex') raw = simplexLand(s, slice);
  else if (s.land === 'ripples') raw = (x, y) => 0.5 + 0.5 * Math.cos(2 * Math.PI * (Math.hypot(x, y) / Math.max(4, s.rippleLen) - slice));
  else if (s.land === 'dome') raw = (x, y) => Math.sqrt(Math.max(0, 1 - (x * x + y * y) / (0.81 * S0 * S0)));
  else raw = pictureLand(s, G, S0);
  const turned = s.land !== 'word' && s.land !== 'photo';
  return (x, y) => {
    let X = x - ox, Y = y - oy;
    if (turned) { const t = X * ca + Y * sa; Y = -X * sa + Y * ca; X = t; }
    let h = raw(X, Y);
    h = h < 0 ? 0 : h > 1 ? 1 : h;
    if (peak > 0) h = Math.pow(h, 1 + 3 * peak);
    else if (peak < 0) h = 1 - Math.pow(1 - h, 1 - 3 * peak);
    if (steps) {
      const q = h * steps, fl = Math.min(steps - 1, Math.floor(q)), fr = q - fl;
      let e = soft > 0 ? clamp((fr - (1 - soft)) / soft, 0, 1) : 0;
      e = e * e * (3 - 2 * e);
      h = (fl + e) / steps;
    }
    if (eR > 0) {
      const w = clamp(Math.min(hw - Math.abs(x), hh - Math.abs(y)) / eR, 0, 1);
      h *= w * w * (3 - 2 * w);
    }
    return h < sea01 ? sea01 : h;
  };
}

function simplexLand(s, slice) {
  const nz = makeSimplex3((Math.round(s.seed) | 0) * 9973 + 4243);
  const S = Math.max(1, s.landScale), oct = clamp(Math.round(s.landOctaves), 1, 8);
  const lac = clamp(s.landLacunarity, 1.1, 4), gain = clamp(s.landGain, 5, 95) / 100;
  const st = clamp(s.landStretch, 10, 1000) / 100;
  const warp = s.landWarp / 100, ws = 1 / Math.max(0.05, s.landWarpScale / 100);
  const kind = LAND_KINDS.indexOf(s.landKind), tz = s.landTime + slice;
  let norm = 0;
  for (let o = 0, a = 1; o < oct; o++, a *= gain) norm += a;
  const lift = kind === 0 ? 1.25 : kind === 1 ? 1.1 : 1.2;
  return (x, y) => {
    let u = x / (S * st), v = y / S;
    if (warp) {
      const wu = nz(u * ws + 31.7, v * ws - 12.1, tz + 5.3), wv = nz(u * ws - 7.9, v * ws + 44.2, tz - 9.1);
      u += warp * wu; v += warp * wv;
    }
    let sum = 0, a = 1, f = 1;
    for (let o = 0; o < oct; o++) {
      let n = nz(u * f + o * 19.19, v * f - o * 7.77, tz * f + o * 3.31);
      if (kind === 1) { const r = 1 - Math.abs(n); n = 2 * r * r - 1; }
      else if (kind === 2) n = 2 * Math.abs(n) - 1;
      else if (kind === 3) n = 1 - 2 * Math.abs(n);
      sum += a * n; a *= gain; f *= lac;
    }
    // rounded off towards its bounds, never cut off at them: a kink in the slope would show as a line
    const q = sum / norm * lift, q2 = q * q;
    return (q / Math.sqrt(Math.sqrt(1 + q2 * q2)) + 1) / 2;
  };
}

// A formula, a word or a photograph: painted into a grid of its own, blurred, and read back.
function pictureLand(s, G, S0) {
  if (s.land === 'formula') {
    const c = compileExpr(s.fnExpr);
    if (c.err) { landNote = c.err; return () => 0.5; }
    const nz3 = makeSimplex3((s.seed | 0) * 31 + 7), nz = (x, y, z) => nz3(x || 0, y || 0, z || 0);
    const at = (x, y) => {
      const u = x / S0, v = -y / S0;
      let r;
      try { r = c.fn(u, v, Math.hypot(u, v), Math.atan2(v, u), nz); } catch (e) { r = 0; }
      return Number.isFinite(r) ? r : 0;
    };
    const a = [], k = Math.max(area.w, area.h) / 2 / S0;
    for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60; j++) a.push(at((i / 30 - 1) * S0 * k, (j / 30 - 1) * S0 * k));
    a.sort((p, q) => p - q);
    const lo = a[Math.floor(a.length * 0.01)], hi = a[Math.floor(a.length * 0.99)], d = hi - lo > 1e-9 ? hi - lo : 1;
    return (x, y) => (at(x, y) - lo) / d;
  }
  const hw = area.w / 2, hh = area.h / 2, c = Math.max(0.3, Math.sqrt(area.w * area.h / 250000));
  const w = Math.ceil(area.w / c) + 8, h = Math.ceil(area.h / c) + 8, T = new Float32Array(w * h);
  const P = s.land === 'photo' ? photoGrey() : null;
  if (s.land === 'photo' && !P) return (x, y) => 1 - sstep(0.1, 1, Math.hypot(x, y) / S0);
  if (P) {
    const k = Math.min(P.w / (2 * hw), P.h / (2 * hh));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = clamp(P.w / 2 + ((i - 4) * c - hw) * k, 0, P.w - 1) | 0, y = clamp(P.h / 2 + ((j - 4) * c - hh) * k, 0, P.h - 1) | 0;
      T[j * w + i] = 1 - P.L[y * P.w + x];
    }
  } else {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#000';
    ctx.translate(4 + hw / c, 4 + hh / c);
    ctx.scale(1 / c, 1 / c);
    ctx.rotate(rad(s.landTurn));
    const rows = String(s.word || '').split('|').map(t => t.trim()).filter(t => t), n = Math.max(1, rows.length);
    let size = Math.max(2, s.wordSize / 100 * 2 * hh / n);
    const face = () => { ctx.font = (FACE_FONTS[s.wordFace] || FACE_FONTS.sans).replace('SIZE', size.toFixed(2)); };
    face();
    const wide = Math.max(1, ...rows.map(t => ctx.measureText(t).width));
    if (wide > 1.9 * hw) { size *= 1.9 * hw / wide; face(); }
    ctx.textAlign = 'center';
    rows.forEach((t, i) => ctx.fillText(t, 0, (i - (n - 1) / 2) * size * 0.98 + size * 0.36));
    const d = ctx.getImageData(0, 0, w, h).data;
    for (let i = 0; i < T.length; i++) T[i] = 1 - d[4 * i] / 255;
  }
  const r = Math.round(s.landSoft / c / 2);
  if (r > 0) for (let q = 0; q < 3; q++) boxBlur(T, w, h, r);
  return (x, y) => {
    const u = clamp((x + hw) / c + 4, 0, w - 1.001), v = clamp((y + hh) / c + 4, 0, h - 1.001);
    const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * w + i;
    return (T[k] * (1 - f) + T[k + 1] * f) * (1 - g) + (T[k + w] * (1 - f) + T[k + w + 1] * f) * g;
  };
}

function boxBlur(A, w, h, r) {
  const line = new Float32Array(Math.max(w, h)), n = 2 * r + 1;
  const run = (o, step, m) => {
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += A[o + clamp(i, 0, m - 1) * step];
    for (let i = 0; i < m; i++) {
      line[i] = sum / n;
      sum += A[o + Math.min(m - 1, i + r + 1) * step] - A[o + Math.max(0, i - r) * step];
    }
    for (let i = 0; i < m; i++) A[o + i * step] = line[i];
  };
  for (let j = 0; j < h; j++) run(j * w, 1, w);
  for (let i = 0; i < w; i++) run(i, w, h);
}

////////////////////////////////////////////////////////////////////////////////////////
// How much of the land the layers may take
//
// The fringes between two layers that take shares c₁ and c₂ of a land of N fringes are
// 1 / (N·|c₁ − c₂|·slope) apart. Where that comes to only a few lines a fringe is no longer
// seen as one — so N is held back until the steep places still have their lines. That is
// what keeps the moiré in sight whatever the noise does.

let GUARD = 1, GUARD_FULL = 0;

function landGuard() {
  const s = settings;
  GUARD = 1; GUARD_FULL = 0;
  if (!landOn()) return;
  let lo = Infinity, hi = -Infinity, own = 0, rate = LAND.rate;
  for (let k = 1; k <= NL; k++) {
    if (!s[`l${k}On`]) continue;
    const c = s[`l${k}Land`] / 100;
    if (c < lo) lo = c;
    if (c > hi) hi = c;
    if (Math.abs(c) > own) own = Math.abs(c);
    const G = LANDS_NOW.get(s[`l${k}Slice`]);
    if (G && G !== LAND) { lo = Math.min(lo, -c); rate = Math.max(rate, G.rate); }
  }
  if (!(own > 0)) return;
  const spread = Math.max(hi - lo, 0.25 * own), n = Math.max(0, s.fringes);
  if (s.fringeMin > 0) GUARD = Math.min(1, 1 / (n * spread * rate * s.fringeMin * s.pitch + 1e-12));
  // whatever is asked, what is pushed must not fold over itself
  const fold = own * n * GUARD * s.pitch * rate;
  if (fold > 0.7) GUARD *= 0.7 / fold;
  GUARD_FULL = n * GUARD;
}

////////////////////////////////////////////////////////////////////////////////////////
// The layers

function patOf(k) {
  const s = settings, p = s[`l${k}Pat`];
  return p === SAME ? (k === 1 ? 'straight' : patOf(1)) : p;
}

// What a layer is, its shape taken from layer 1 when it is a copy of it.
function layerOf(k) {
  const s = settings, o = k > 1 && s[`l${k}Pat`] === SAME ? 1 : k;
  const g = (n, w) => s[`l${w}${n}`];
  // a copy of layer 1 turns with it
  const th = rad(s.angle + g('Turn', k) + (o === k ? 0 : g('Turn', 1)));
  return {
    k, pat: patOf(k), lines: LINE_PATS.includes(patOf(k)),
    P: Math.max(0.1, s.pitch * g('Pitch', k) / 100), P0: Math.max(0.1, s.pitch),
    A: g('Amp', o), L: Math.max(1, g('Len', o)), n: Math.max(1, Math.round(g('Count', o))),
    lattice: FIXED_LATTICE[patOf(k)] || g('Lattice', o), size: g('Size', k === o ? k : o) / 100,
    ca: Math.cos(th), sa: Math.sin(th), th, tx: g('X', k), ty: g('Y', k), ph: g('Phase', k) / 100,
    st: clamp(g('Stretch', k), 5, 2000) / 100, share: landOn() ? g('Land', k) / 100 : 0,
    G: landOn() ? LANDS_NOW.get(g('Slice', k)) || LAND : null,
    pen: penIdx(g('Pen', k)), style: g('Style', k), dash: g('Dash', k), gap: g('Gap', k), weight: g('Weight', k),
    cut: g('Cut', k), cutSize: g('CutSize', k) / 100, cutX: g('CutX', k) / 100, cutY: g('CutY', k) / 100,
    cutOut: g('CutOut', k), slice: g('Slice', k), seedOf: o,
  };
}

// The phase of a pattern in its own coordinates, x across the lines. A phase that has a
// seam — round a middle — jumps by a whole number there, `wrap` or a multiple of it.
function patternPhases(Y) {
  const { P, A, L, n, pat } = Y, TP = 2 * Math.PI, R0 = Math.min(area.w, area.h) / 4;
  const w = TP / L;
  const one = (f, wrap) => [{ f, wrap: wrap || 0 }];
  switch (pat) {
    case 'sines':            return one((x, y) => (x + A * Math.sin(w * y)) / P);
    case 'swaying sines':    return one((x, y) => (x + A * Math.sin(w * y + w * x * 0.6)) / P);
    case 'zigzag':           return one((x, y) => (x + A * (2 / Math.PI) * Math.asin(0.985 * Math.sin(w * y))) / P);
    case 'waves quickening': return one((x, y) => {
      const t = y / L;
      return (x + A * Math.sin(TP * t * (1 + 0.12 * Math.abs(t)))) / P;
    });
    case 'breathing lines': {
      const m = clamp(A / 20, 0, 0.85);
      return one((x, y) => (x + m / w * Math.sin(w * x)) / P);
    }
    case 'cloth waves':      return one((x, y) => (x + A * (0.6 * Math.sin(w * y + 0.8 * Math.sin(0.43 * w * x)) +
                                                           0.4 * Math.sin(0.37 * w * y - 0.31 * w * x + 1.3))) / P);
    case 'parabolas':        return one((x, y) => (x + y * y / (4 * L)) / P);
    case 'noise lines': {
      const nz = makeSimplex3(settings.seed * 13 + 5 + Y.seedOf);
      const m = Math.min(A, L * 0.3);
      return one((x, y) => (x + m * nz(x / L, y / L, 0)) / P);
    }
    case 'quilt': {
      const m = Math.min(A, 0.9 / w);
      return one((x, y) => (x + m * Math.sin(w * x) * Math.sin(w * y)) / P);
    }
    case 'rings':            return one((x, y) => Math.sqrt(x * x + y * y) / P);
    case 'flower rings':     return one((x, y) => {
      const r = Math.sqrt(x * x + y * y);
      const m = A * Math.min(1, r / (3 * A * n / 4 + 1e-9));
      return (r + m * Math.sin(n * Math.atan2(y, x))) / P;
    });
    case 'ellipses':         return one((x, y) => Math.sqrt(x * x + y * y * Math.pow(1 / (1 + A / 10), 2)) / P);
    case 'polygon rings': {
      const N = Math.max(3, n), a = TP / N;
      return one((x, y) => {
        const t = Math.atan2(y, x) / a;
        return Math.sqrt(x * x + y * y) * Math.cos((t - Math.round(t)) * a) / P;
      });
    }
    case 'zone plate':       return one((x, y) => (x * x + y * y) / (2 * P * R0));
    case 'rays': {
      const N = Math.max(1, Math.round(TP * R0 / P));
      return one((x, y) => N * Math.atan2(y, x) / TP, N);
    }
    case 'twisted rays': {
      const N = Math.max(1, Math.round(TP * R0 / P));
      return one((x, y) => {
        const r = Math.sqrt(x * x + y * y);
        return N * (Math.atan2(y, x) / TP + A / 20 * Math.sin(r * w) / 8);
      }, N);
    }
    case 'spiral':           return one((x, y) => Math.sqrt(x * x + y * y) / P - n * Math.atan2(y, x) / TP, n);
    case 'log spiral': {
      const N = Math.max(1, Math.round(TP * R0 / P * 0.7));
      return one((x, y) => N * (0.5 * Math.log(x * x + y * y + 1e-9) * (A / 8) - Math.atan2(y, x)) / TP, N);
    }
    case 'hyperbolas':       return one((x, y) => x * y / (P * R0));
    case 'confocal ellipses': return one((x, y) => (Math.hypot(x - L, y) + Math.hypot(x + L, y)) / (2 * P));
    case 'confocal hyperbolas': return one((x, y) => (Math.hypot(x - L, y) - Math.hypot(x + L, y)) / (2 * P));
    case 'dipole': {
      const N = Math.max(1, Math.round(TP * R0 / P));
      return one((x, y) => N * (Math.atan2(y, x - L) - Math.atan2(y, x + L)) / TP, N);
    }
    case 'two wells':        return one((x, y) =>
      R0 / P * 0.5 * Math.log(((x - L) * (x - L) + y * y + 1e-6) / ((x + L) * (x + L) + y * y + 1e-6)));
    case 'noise contours': {
      const nz = makeSimplex3(settings.seed * 17 + 9 + Y.seedOf), m = L / (3 * P);
      return one((x, y) => m * (nz(x / L, y / L, 0) + 0.3 * nz(2.1 * x / L, 2.1 * y / L, 4)));
    }
    case 'square grid':      return [0, 90].map(d => turned(rad(d), P));
    case 'triangle grid':    return [0, 60, 120].map(d => turned(rad(d), P));
    default:                 return one((x, y) => x / P);
  }
}

function turned(a, P) {
  const c = Math.cos(a) / P, s = Math.sin(a) / P;
  return { f: (x, y) => x * c + y * s, wrap: 0 };
}

// How far a place of the plan is pushed, for a layer: everything but the phase.
let PX = 0, PY = 0;

function pushOf(Y) {
  const s = settings, how = s.landHow, G = Y.G;
  const amt = Y.share * s.fringes * GUARD * Y.P0;
  let mode = 0;
  if (G && amt) mode = how === LAND_HOW[0] ? (Y.lines ? 0 : 1) : how === LAND_HOW[1] ? 1 : 2;
  const a = rad(s.angle + s.landAngle + (Y.lines || how === LAND_HOW[1] ? 0 : 35)), ax = amt * Math.cos(a), ay = amt * Math.sin(a);
  const SW = SWIRL;
  return (x, y) => {
    PX = PY = 0;
    if (SW) { PX = bsp(SW, SW.X, x, y); PY = bsp(SW, SW.Y, x, y); }
    if (mode === 1) { const h = bsp(G, G.H, x, y) - 0.5; PX += ax * h; PY += ay * h; }
    else if (mode === 2) { PX += amt * bsp(G, G.GX, x, y); PY += amt * bsp(G, G.GY, x, y); }
  };
}

// The phases of a line layer, at a place of the plan.
function layerPhases(Y) {
  const push = pushOf(Y), G = Y.G, s = settings;
  const lift = G && s.landHow === LAND_HOW[0] ? Y.share * s.fringes * GUARD : 0;
  const { ca, sa, tx, ty, ph } = Y, sy = 1 / Y.st;
  return patternPhases(Y).map(({ f, wrap }) => ({
    wrap,
    phi: (x, y) => {
      push(x, y);
      const X = x - PX - tx, W = y - PY - ty;
      const v = f(X * ca + W * sa, (W * ca - X * sa) * sy) + ph;
      return lift ? v + lift * (bsp(G, G.H, x, y) - 0.5) : v;
    },
  }));
}

// A place of a layer's own pattern, on the plan: the push undone by walking back to it.
function layerPlace(Y) {
  const push = pushOf(Y), { ca, sa, tx, ty, st } = Y, still = !SWIRL && !(Y.G && Y.share && settings.fringes);
  return (u, v) => {
    const bx = tx + u * ca - v * st * sa, by = ty + u * sa + v * st * ca;
    MX = bx; MY = by;
    if (still) return;
    let x = bx, y = by;
    for (let i = 0; i < 14; i++) {
      push(x, y);
      const x2 = bx + PX, y2 = by + PY, d = Math.abs(x2 - x) + Math.abs(y2 - y);
      x = x2; y = y2;
      if (d < 1e-3) break;
    }
    MX = x; MY = y;
  };
}

////////////////////////////////////////////////////////////////////////////////////////
// Level lines of a phase
//
// The phase is read on a grid; every edge of it is crossed by as many lines as there are
// whole numbers between its ends, and each crossing is pinned down on the phase itself. A
// line that goes in by one side of a cell goes out by another, the crossings have numbers of
// their own, and so the pieces chain up without any searching. Then every piece is halved
// until its middle lies on the line.

// Round a seam of few lines the cells must be finer than half of them, or it could not be told
// from the pattern.
function traceLevels(phi, wrap, out, offset, pitch) {
  const D = VW.dom, c = wrap && pitch ? Math.min(VW.cell, Math.max(0.3 * pitch * wrap, Math.sqrt(D.w * D.h / 2.5e6))) : VW.cell, nx = Math.max(2, Math.ceil(D.w / c) + 1), ny = Math.max(2, Math.ceil(D.h / c) + 1);
  const hx = D.w / (nx - 1), hy = D.h / (ny - 1), off = offset || 0, N = nx * ny;
  const F = new Float64Array(N);
  for (let j = 0, k = 0; j < ny; j++) {
    const y = D.y0 + j * hy;
    for (let i = 0; i < nx; i++, k++) F[k] = phi(D.x0 + i * hx, y) - off;
  }
  const un = (v, r) => wrap ? v - wrap * Math.round((v - r) / wrap) : v;
  const TIGHT = 24 * Math.max(1, VW.cell / (0.8 / VW.scale));     // more lines than this in a cell is not a pattern
  // the crossings of every edge — the level ones first, then the upright ones
  const E = 2 * N, first = new Int32Array(E + 1);
  const span = (a, b) => {
    const va = F[a], vb = un(F[b], va), lo = Math.min(va, vb), hi = Math.max(va, vb);
    if (!(hi - lo < TIGHT)) return -1;
    return Math.floor(hi) - Math.floor(lo);
  };
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
    first[2 * k + 1] = i + 1 < nx ? Math.max(0, span(k, k + 1)) : 0;
    first[2 * k + 2] = j + 1 < ny ? Math.max(0, span(k, k + nx)) : 0;
  }
  for (let e = 0; e < E; e++) first[e + 1] += first[e];
  const M = first[E];
  if (!M || M > 6e6) return;
  const XS = new Float64Array(M), YS = new Float64Array(M), LV = new Float64Array(M);
  const A = new Int32Array(M).fill(-1), B = new Int32Array(M).fill(-1);
  const cross = (a, b, e, ax, ay, bx, by) => {
    const n = first[e + 1] - first[e];
    if (!n) return;
    const va = F[a], vb = un(F[b], va), base = Math.floor(Math.min(va, vb)) + 1;
    const len = Math.abs(bx - ax) + Math.abs(by - ay);
    for (let q = 0; q < n; q++) {
      const L = base + q;
      let t0 = 0, t1 = 1, f0 = va - L, f1 = vb - L, t = f0 / (f0 - f1), side = 0;
      for (let it = 0; it < 12; it++) {
        t = f1 === f0 ? 0.5 : t0 - f0 * (t1 - t0) / (f1 - f0);
        if (!(t >= t0 && t <= t1)) t = (t0 + t1) / 2;
        const f = un(phi(ax + (bx - ax) * t, ay + (by - ay) * t) - off - L, f0);
        if (Math.abs(f) * len < 0.002 * Math.max(0.2, Math.abs(vb - va)) / VW.scale) break;
        if ((f < 0) === (f0 < 0)) { t0 = t; f0 = f; if (side === 1) f1 /= 2; side = 1; }
        else { t1 = t; f1 = f; if (side === 2) f0 /= 2; side = 2; }
      }
      const id = first[e] + q;
      XS[id] = ax + (bx - ax) * t; YS[id] = ay + (by - ay) * t; LV[id] = L;
    }
  };
  for (let j = 0, k = 0; j < ny; j++) {
    const y = D.y0 + j * hy;
    for (let i = 0; i < nx; i++, k++) {
      const x = D.x0 + i * hx;
      if (i + 1 < nx) cross(k, k + 1, 2 * k, x, y, x + hx, y);
      if (j + 1 < ny) cross(k, k + nx, 2 * k + 1, x, y, x, y + hy);
    }
  }
  const link = (p, q) => {
    if (A[p] < 0) A[p] = q; else B[p] = q;
    if (A[q] < 0) A[q] = p; else B[q] = p;
  };
  const at = (a, b, e, m, L) => {        // the crossing of level L (of the cell) on an edge
    const va = F[a], vb = un(F[b], va), id = first[e] + (L - m - (Math.floor(Math.min(va, vb)) + 1));
    return id;
  };
  for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    const a = j * nx + i, b = a + 1, d = a + nx, cc = d + 1;
    const va = F[a], vb = un(F[b], va), vd = un(F[d], va), vc = un(F[cc], vb);
    if (wrap && Math.abs(vc - un(F[cc], vd)) > wrap / 2) continue;     // the middle of the seam
    const lo = Math.min(va, vb, vc, vd), hi = Math.max(va, vb, vc, vd);
    if (!(hi - lo < TIGHT)) continue;
    if (Math.abs(va - vb) >= TIGHT || Math.abs(vc - vd) >= TIGHT) continue;
    for (let L = Math.floor(lo) + 1; L <= hi; L++) {
      const m = (va >= L ? 1 : 0) | (vb >= L ? 2 : 0) | (vc >= L ? 4 : 0) | (vd >= L ? 8 : 0);
      if (m === 0 || m === 15) continue;
      const top = () => at(a, b, 2 * a, 0, L), left = () => at(a, d, 2 * a + 1, 0, L);
      const right = () => at(b, cc, 2 * b + 1, Math.round(vb - F[b]), L);
      const bottom = () => at(d, cc, 2 * d, Math.round(vd - F[d]), L);
      switch (m) {
        case 1: case 14: link(left(), top()); break;
        case 2: case 13: link(top(), right()); break;
        case 4: case 11: link(right(), bottom()); break;
        case 8: case 7:  link(bottom(), left()); break;
        case 3: case 12: link(left(), right()); break;
        case 6: case 9:  link(top(), bottom()); break;
        default: {
          const mid = (va + vb + vc + vd) / 4 >= L;
          if ((m === 5) === mid) { link(left(), bottom()); link(top(), right()); }
          else { link(left(), top()); link(right(), bottom()); }
        }
      }
    }
  }
  // the chains: the open ones from their ends, then the rings
  const done = new Uint8Array(M), tol = ON_LINE / VW.scale;
  const fine = (p, q, L, depth) => {
    // the middle of the piece, moved onto its line
    const ax = p[0], ay = p[1], bx = q[0], by = q[1];
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
    if (depth > 5 || l < 0.05 / VW.scale) return;
    const mx = (ax + bx) / 2, my = (ay + by) / 2, ux = -dy / l, uy = dx / l, e = 0.02 / VW.scale;
    const f0 = un(phi(mx, my) - off - L, 0), g = (un(phi(mx + ux * e, my + uy * e) - off - L, f0) - f0) / e;
    if (!g) return;
    const step = -f0 / g;
    if (!(Math.abs(step) > tol) || Math.abs(step) > l) return;
    const m = [mx + ux * step, my + uy * step];
    fine(p, m, L, depth + 1);
    LX.push(m[0]); LY.push(m[1]);
    fine(m, q, L, depth + 1);
  };
  let LX = [], LY = [];
  const walk = s => {
    LX = []; LY = [];
    let p = s, prev = -1;
    LX.push(XS[p]); LY.push(YS[p]);
    for (;;) {
      done[p] = 1;
      let n = A[p] !== prev ? A[p] : B[p];
      if (prev < 0 && n < 0) n = B[p];
      if (n < 0) break;
      fine([XS[p], YS[p]], [XS[n], YS[n]], LV[n], 0);
      LX.push(XS[n]); LY.push(YS[n]);
      if (done[n]) break;
      prev = p; p = n;
    }
    if (LX.length > 1) out(LX, LY, LX.length, LV[s]);
  };
  for (let p = 0; p < M; p++) if (!done[p] && (A[p] < 0) !== (B[p] < 0)) walk(p);
  for (let p = 0; p < M; p++) if (!done[p] && A[p] >= 0 && B[p] >= 0) walk(p);
}

////////////////////////////////////////////////////////////////////////////////////////
// Marks on a lattice
//
// The pattern's own coordinates are covered as far as the sheet reaches, and every mark is
// put down there, line by line, and carried onto the plan a place at a time, so it is bent
// and pushed exactly as a line through it would be. What a mark decides about itself it
// decides by its number, so two layers of one pattern decide alike — a moiré of marks strewn
// at random needs that: it is the same strewing twice.

function eachMark(Y, box, fn) {
  const { P, lattice } = Y, hexy = Math.sqrt(3) / 2;
  let n = 0;
  const salt = 40 + Y.seedOf;
  if (lattice === 'rings' || lattice === 'sunflower') {
    const r1 = Math.max(Math.hypot(box.x0, box.y0), Math.hypot(box.x1, box.y0), Math.hypot(box.x0, box.y1), Math.hypot(box.x1, box.y1));
    const inBox = (x, y) => x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1;
    if (lattice === 'rings') {
      for (let i = 0; i * P <= r1; i++) {
        const m = i ? Math.round(2 * Math.PI * i) : 1;
        for (let q = 0; q < m; q++) {
          const t = 2 * Math.PI * q / m, x = i * P * Math.cos(t), y = i * P * Math.sin(t);
          if (inBox(x, y)) { if (++n > MAX_MARKS) return n; fn(x, y, t, i, q); }
        }
      }
    } else {
      const c = P / Math.sqrt(Math.PI) * 0.97, g = Math.PI * (3 - Math.sqrt(5)), m = Math.min(4e6, (r1 / c) ** 2);
      for (let i = 0; i < m; i++) {
        const r = c * Math.sqrt(i + 0.5), t = i * g, x = r * Math.cos(t), y = r * Math.sin(t);
        if (inBox(x, y)) { if (++n > MAX_MARKS) return n; fn(x, y, t, i, 0); }
      }
    }
    return n;
  }
  const py = lattice === 'hex' ? P * hexy : P;
  const j0 = Math.floor(box.y0 / py) - 1, j1 = Math.ceil(box.y1 / py) + 1;
  const i0 = Math.floor(box.x0 / P) - 1, i1 = Math.ceil(box.x1 / P) + 1;
  const jig = lattice === 'random' ? 1 : lattice === 'jittered' ? 0.4 : 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    let x = i * P, y = j * py;
    if ((lattice === 'hex' || lattice === 'bricks') && j & 1) x += P / 2;
    if (jig) { x += jig * P * (hash01(i, j, salt) - 0.5); y += jig * P * (hash01(i, j, salt + 7) - 0.5); }
    if (++n > MAX_MARKS) return n;
    fn(x, y, 0, i, j);
  }
  return n;
}

// The strokes of one mark, in the pattern's coordinates.
function markStrokes(Y, x, y, t, i, j, put) {
  const P = Y.P, r = Math.max(0.02, Y.size * P / 2), TP = 2 * Math.PI;
  // plotly slows the pen down at every corner sharper than 20°: no curve may have one. Foreshortened
  // by a relief a ring turns faster at its ends.
  const FULL = VW.coarse ? 12 : VW.flat ? 24 : 48;
  const round = R => {
    const n = clamp(Math.ceil(TP * R / 0.4), FULL, 4 * FULL), xs = [], ys = [];
    for (let q = 0; q <= n; q++) { const a = t + TP * q / n; xs.push(x + R * Math.cos(a)); ys.push(y + R * Math.sin(a)); }
    put(xs, ys);
  };
  const poly = (n, R, rot) => {
    const xs = [], ys = [];
    for (let q = 0; q <= n; q++) { const a = t + rot + TP * q / n; xs.push(x + R * Math.cos(a)); ys.push(y + R * Math.sin(a)); }
    put(xs, ys);
  };
  const ray = (a, r0, r1) => put([x + r0 * Math.cos(t + a), x + r1 * Math.cos(t + a)],
                                 [y + r0 * Math.sin(t + a), y + r1 * Math.sin(t + a)]);
  const arc = (cx, cy, R, a0, a1) => {
    const n = clamp(Math.ceil(Math.abs(a1 - a0) * R / 0.4), Math.ceil(FULL * Math.abs(a1 - a0) / TP), 2 * FULL), xs = [], ys = [];
    for (let q = 0; q <= n; q++) { const a = a0 + (a1 - a0) * q / n; xs.push(cx + R * Math.cos(a)); ys.push(cy + R * Math.sin(a)); }
    put(xs, ys);
  };
  switch (Y.pat) {
    case 'dots': put([x], [y]); break;
    case 'circles': round(r); break;
    case 'double circles': round(r); round(r * 0.5); break;
    case 'squares': poly(4, r * Math.SQRT2 * 0.9, Math.PI / 4); break;
    case 'triangles': poly(3, r, -Math.PI / 2); break;
    case 'hexagons': poly(6, r, Math.PI / 6); break;
    case 'plus signs': ray(0, -r, r); ray(Math.PI / 2, -r, r); break;
    case 'crosses': ray(Math.PI / 4, -r, r); ray(-Math.PI / 4, -r, r); break;
    case 'dashes': ray(Math.PI / 2, -r, r); break;
    case 'stars': {
      const xs = [], ys = [], n = clamp(Y.n, 3, 16);
      for (let q = 0; q <= 2 * n; q++) {
        const a = t - Math.PI / 2 + Math.PI * q / n, R = q & 1 ? r * 0.42 : r;
        xs.push(x + R * Math.cos(a)); ys.push(y + R * Math.sin(a));
      }
      put(xs, ys);
      break;
    }
    case 'flowers': {
      const xs = [], ys = [], n = clamp(Y.n, 2, 16), m = clamp(Math.ceil(TP * r / 0.35), 8 * n, 140);
      for (let q = 0; q <= m; q++) {
        const a = TP * q / m, R = r * (0.68 + 0.32 * Math.cos(n * a));
        xs.push(x + R * Math.cos(a + t)); ys.push(y + R * Math.sin(a + t));
      }
      put(xs, ys);
      break;
    }
    case 'fish scales': arc(x, y, P / 2, 0, Math.PI); if (Y.size > 0.5) arc(x, y, P / 4, 0, Math.PI); break;
    case 'hexagon net': {
      // three sides of every hexagon: the other three are its neighbours'
      const R = P / Math.sqrt(3), at = q => [x + R * Math.cos(Math.PI / 6 + q * Math.PI / 3), y + R * Math.sin(Math.PI / 6 + q * Math.PI / 3)];
      const c = [0, 1, 2, 3].map(q => at(q - 1));
      put(c.map(p => p[0]), c.map(p => p[1]));
      break;
    }
    case 'tumbling blocks': {
      const R = P / Math.sqrt(3), at = q => [x + R * Math.cos(Math.PI / 6 + q * Math.PI / 3), y + R * Math.sin(Math.PI / 6 + q * Math.PI / 3)];
      const c = [0, 1, 2, 3].map(q => at(q - 1));
      put(c.map(p => p[0]), c.map(p => p[1]));
      for (const q of [1, 3, 5]) { const e = at(q); put([x, e[0]], [y, e[1]]); }
      break;
    }
    case 'truchet': {
      const h = P / 2;
      if (hash01(i, j, 60 + Y.seedOf) < 0.5) {
        arc(x - h, y - h, h, 0, Math.PI / 2); arc(x + h, y + h, h, Math.PI, 1.5 * Math.PI);
      } else {
        arc(x + h, y - h, h, Math.PI / 2, Math.PI); arc(x - h, y + h, h, -Math.PI / 2, 0);
      }
      break;
    }
    case '10 print': {
      const h = P / 2, d = hash01(i, j, 61 + Y.seedOf) < 0.5 ? 1 : -1;
      put([x - h, x + h], [y - d * h, y + d * h]);
      break;
    }
  }
}

function markLayer(Y, pen) {
  const place = layerPlace(Y), D = VW.dom, push = pushOf(Y);
  // as much of the pattern as reaches the sheet
  let box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) {
    const x = D.x0 + D.w * i / 24, y = D.y0 + D.h * j / 24;
    push(x, y);
    const X = x - PX - Y.tx, W = y - PY - Y.ty, u = X * Y.ca + W * Y.sa, v = (W * Y.ca - X * Y.sa) / Y.st;
    box.x0 = Math.min(box.x0, u); box.x1 = Math.max(box.x1, u);
    box.y0 = Math.min(box.y0, v); box.y1 = Math.max(box.y1, v);
  }
  box = { x0: box.x0 - Y.P, y0: box.y0 - Y.P, x1: box.x1 + Y.P, y1: box.y1 + Y.P };
  box.x0 -= Y.ph * Y.P; box.x1 -= Y.ph * Y.P;
  const sh = Y.ph * Y.P, pad = 1.5 * Y.P * Math.max(1, Y.st), step = VW.cell * (Y.pat === 'dots' ? 1 : 1);
  const bent = SWIRL || (Y.G && Y.share && settings.fringes) || !VW.flat;
  let xs = [], ys = [];
  COUNTS.marks[Y.k] = eachMark(Y, box, (u, v, t, i, j) => {
    place(u + sh, v);
    if (MX < D.x0 - pad || MX > D.x1 + pad || MY < D.y0 - pad || MY > D.y1 + pad) return;
    if (Y.pat === 'dots') { pen.dot(MX, MY); return; }
    markStrokes(Y, u + sh, v, t, i, j, (ux, uy) => {
      xs = []; ys = [];
      for (let q = 0; q < ux.length; q++) {
        if (q && bent) {
          const d = Math.hypot(ux[q] - ux[q - 1], uy[q] - uy[q - 1]), m = Math.ceil(d / step);
          for (let w = 1; w < m; w++) {
            place(ux[q - 1] + (ux[q] - ux[q - 1]) * w / m, uy[q - 1] + (uy[q] - uy[q - 1]) * w / m);
            xs.push(MX); ys.push(MY);
          }
        }
        place(ux[q], uy[q]);
        xs.push(MX); ys.push(MY);
      }
      pen.line(xs, ys, xs.length);
    });
  });
}

////////////////////////////////////////////////////////////////////////////////////////
// From the plan onto the sheet
//
// A line of the plan is kept where its layer is, where no hill hides it, inside the frame,
// and where it does not crowd its neighbours; the places it stops at are found by halving.
// What is left goes onto the paper, in the style of its layer, as many passes wide as its
// bar asks for.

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

// Where a layer is, on the plan.
function cutOf(Y) {
  if (Y.cut === 'everywhere') return null;
  const S = Math.min(area.w, area.h) / 2, cx = Y.cutX * area.w / 2, cy = Y.cutY * area.h / 2, R = Math.max(0.5, Y.cutSize * S);
  let f;
  switch (Y.cut) {
    case 'disc': f = (x, y) => R - Math.hypot(x - cx, y - cy); break;
    case 'square': f = (x, y) => R - Math.max(Math.abs(x - cx), Math.abs(y - cy)); break;
    case 'ring': f = (x, y) => R * 0.25 - Math.abs(Math.hypot(x - cx, y - cy) - R * 0.75); break;
    case 'stripes': f = (x, y) => Math.cos(Math.PI * (x - cx) / (R / 2)); break;
    case 'checker': f = (x, y) => Math.cos(Math.PI * (x - cx) / (R / 2)) * Math.cos(Math.PI * (y - cy) / (R / 2)); break;
    case 'noise patches': {
      const nz = makeSimplex3(settings.seed * 5 + 77 + Y.k);
      f = (x, y) => nz((x - cx) / R / 1.2, (y - cy) / R / 1.2, 0.3);
      break;
    }
    case 'the hills': {
      const G = Y.G || LAND;
      f = G ? (x, y) => bsp(G, G.H, x - cx, y - cy) - (1 - Y.cutSize) : () => 1;
      break;
    }
    default: {
      // where this layer and layer 1 (or, for layer 1, layer 2) fall together, or apart
      const other = layerOf(Y.k === 1 ? 2 : 1);
      if (!other.lines || !Y.lines) { f = () => 1; break; }
      const a = layerPhases(Y)[0].phi, b = layerPhases(other)[0].phi, sg = Y.cut === 'bright fringes' ? 1 : -1;
      f = (x, y) => sg * Math.cos(2 * Math.PI * (a(x, y) - b(x, y)));
    }
  }
  return Y.cutOut ? (x, y) => -f(x, y) : f;
}

// A pen that draws lines of the plan.
function planPen(o) {
  const V = VW, inset = o.nib / 2 + Math.max(0, (o.weight || 0) - o.nib) / 2;
  const framed = settings.frame !== 'rectangle', hide = !V.flat && settings.hidden;
  const phi = o.phi, wrap = o.wrap || 0, gap = o.crowd || 0, e = 0.05 / V.scale;
  const un = (v, r) => wrap ? v - wrap * Math.round((v - r) / wrap) : v;
  const block = V.block ? V.dom : null;
  const keep = (x, y) => {
    if (block && (x < block.x0 - 1e-6 || x > block.x1 + 1e-6 || y < block.y0 - 1e-6 || y > block.y1 + 1e-6)) return false;
    if (o.cut && o.cut(x, y) < 0) return false;
    if (gap && phi) {
      const p = phi(x, y), gx = (un(phi(x + e, y), p) - p) / e, gy = (un(phi(x, y + e), p) - p) / e, g2 = gx * gx + gy * gy;
      if (g2 > 0) {
        if (V.flat) { if (V.g / Math.sqrt(g2) < near) return false; }
        else {
          // on the paper: the neighbour's place, off this line's way
          const g1 = Math.sqrt(g2);
          mapTo(x, y);
          const x0 = MX, y0 = MY;
          mapTo(x - gy / g1 * 0.3, y + gx / g1 * 0.3);
          const tx = MX - x0, ty = MY - y0, tl = Math.hypot(tx, ty) || 1;
          mapTo(x + gx / g2 * 0.5, y + gy / g2 * 0.5);
          if (2 * Math.abs((MX - x0) * ty - (MY - y0) * tx) / tl < near) return false;
        }
      }
    }
    if (framed) { mapTo(x, y); if (inFrame(MX, MY) < inset) return false; }
    return !(hide && !seen(x, y));
  };
  const bare = settings.crowdHow === CROWDS[1];
  let near = gap;                   // the least this line keeps to its neighbours
  const free = !block && !o.cut && !(gap && phi) && !framed && !hide;
  let xs = [], ys = [];
  const flush = () => {
    if (xs.length > 1) o.out(xs, ys, xs.length);
    xs = []; ys = [];
  };
  const add = (x, y) => { mapTo(x, y); xs.push(MX); ys.push(MY); };
  const edge = (ax, ay, bx, by) => {      // from a place kept to one that is not
    for (let i = 0; i < 9; i++) {
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      if (keep(mx, my)) { ax = mx; ay = my; } else { bx = mx; by = my; }
    }
    add(ax, ay);
  };
  return {
    line(px, py, n, L) {
      // where they crowd every other line stops, and where those do, every other of them
      near = gap;
      if (!bare && L !== undefined) {
        for (let q = Math.abs(Math.round(L)), i = 0; i < 6 && !(q & 1); i++, q >>= 1) near /= 2;
      }
      let was = false;
      for (let i = 0; i < n; i++) {
        const now = free || keep(px[i], py[i]);
        if (now) {
          if (i && !was) edge(px[i], py[i], px[i - 1], py[i - 1]);
          add(px[i], py[i]);
        } else if (was) {
          edge(px[i - 1], py[i - 1], px[i], py[i]);
          flush();
        }
        was = now;
      }
      flush();
    },
    dot(x, y) {
      if (!(free || keep(x, y))) return;
      mapTo(x, y);
      o.dot(MX, MY);
    },
  };
}

// Onto the paper, as a layer is drawn.
function paperPen(Y) {
  const nib = penW(Y.pen), tol = (Y.lines && Y.style !== 'squiggle' ? SIMPLIFY : MARK_SIMPLIFY) * (VW.coarse ? 4 : 1);
  const bar = Math.max(nib, Y.weight), n = bar > nib + 1e-6 ? Math.ceil((bar - nib) / (0.85 * nib)) + 1 : 1;
  const dotAt = (x, y) => {
    if (inFrame(x, y) < nib / 2) return;
    // a dot wider than the pen is turned round on the spot
    const r = Y.pat === 'dots' && Y.weight > nib ? (Y.weight - nib) / 2 : 0;
    if (!r) { emitDot(x, y); return; }
    const xs = [], ys = [];
    const turns = Math.ceil(r / (0.85 * nib)), m = Math.max(24, Math.ceil(2 * Math.PI * r / 0.3));
    for (let t = turns; t >= 1; t--) for (let q = 0; q <= m; q++) {
      const a = 2 * Math.PI * q / m, R = r * t / turns;
      xs.push(x + R * Math.cos(a)); ys.push(y + R * Math.sin(a));
    }
    emit(xs, ys, xs.length);
  };
  const lay = (xs, ys, m) => {
    const k = simplify(xs, ys, m, tol);
    if (k < 2) return;
    if (n === 1) { emit(xs, ys, k); return; }
    const closed = k > 3 && Math.hypot(xs[0] - xs[k - 1], ys[0] - ys[k - 1]) < 1e-6;
    const NX = new Float64Array(k), NY = new Float64Array(k);
    for (let i = 0; i < k; i++) {
      const a = i ? i - 1 : closed ? k - 2 : 0, b = i < k - 1 ? i + 1 : closed ? 1 : k - 1;
      const d1x = xs[i] - xs[a], d1y = ys[i] - ys[a], d2x = xs[b] - xs[i], d2y = ys[b] - ys[i];
      const l1 = Math.hypot(d1x, d1y) || 1, l2 = Math.hypot(d2x, d2y) || 1;
      let tx = (d1x ? d1x / l1 : 0) + (d2x ? d2x / l2 : 0), ty = (d1y ? d1y / l1 : 0) + (d2y ? d2y / l2 : 0);
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      const cs = Math.abs(tx * d1x / l1 + ty * d1y / l1) || Math.abs(tx * d2x / l2 + ty * d2y / l2) || 1;
      const mit = Math.min(2, 1 / Math.max(0.3, cs));
      NX[i] = -ty * mit; NY[i] = tx * mit;
    }
    const ox = new Float64Array(k), oy = new Float64Array(k);
    for (let q = 0; q < n; q++) {
      const d = (bar - nib) * (q / (n - 1) - 0.5);
      for (let i = 0; i < k; i++) {
        const w = q & 1 ? k - 1 - i : i;
        ox[i] = xs[w] + NX[w] * d; oy[i] = ys[w] + NY[w] * d;
      }
      emit(ox, oy, k);
    }
  };
  const styled = (xs, ys, m) => {
    // every line begins at the same end, so the dashes of neighbours do not run against each other
    const a = xs[0] + 0.001 * ys[0], b = xs[m - 1] + 0.001 * ys[m - 1];
    const flip = a > b, X = i => xs[flip ? m - 1 - i : i], W = i => ys[flip ? m - 1 - i : i];
    let total = 0;
    for (let i = 1; i < m; i++) total += Math.hypot(X(i) - X(i - 1), W(i) - W(i - 1));
    const on = Math.max(0.1, Y.dash), gap = Math.max(0.1, Y.gap);
    if (Y.style === 'dashed') {
      const per = on + gap;
      let run = 0, bx = [], by = [];
      const end = () => { if (bx.length > 1) lay(bx, by, bx.length); bx = []; by = []; };
      bx.push(X(0)); by.push(W(0));
      for (let i = 1; i < m; i++) {
        const x0 = X(i - 1), y0 = W(i - 1), x1 = X(i), y1 = W(i), l = Math.hypot(x1 - x0, y1 - y0);
        let t = 0;
        while (t < l - 1e-9) {
          const at = (run + t) % per, down = at < on - 1e-9;
          const d = Math.min(l - t, (down ? on : per) - at + 1e-7), t2 = t + d;
          if (down) {
            if (!bx.length) { bx.push(x0 + (x1 - x0) * t / l); by.push(y0 + (y1 - y0) * t / l); }
            bx.push(x0 + (x1 - x0) * t2 / l); by.push(y0 + (y1 - y0) * t2 / l);
            if (t2 < l - 1e-9 || (run + t2) % per >= on - 1e-6) end();
          } else end();
          t = t2;
        }
        run += l;
      }
      end();
      return;
    }
    const step = Y.style === 'dotted' ? gap : Y.style === 'zigzag' ? on / 2 : on / (VW.coarse ? 8 : 24);
    let run = 0, next = 0, q = 0;
    const ox = [], oy = [];
    for (let i = 1; i < m; i++) {
      const x0 = X(i - 1), y0 = W(i - 1), dx = X(i) - x0, dy = W(i) - y0, l = Math.hypot(dx, dy);
      if (!l) continue;
      for (; next <= run + l; next += step, q++) {
        const t = (next - run) / l, x = x0 + dx * t, y = y0 + dy * t;
        if (Y.style === 'dotted') { dotAt(x, y); continue; }
        const d = gap / 2 * (Y.style === 'zigzag' ? (q & 1 ? 1 : -1) : Math.sin(2 * Math.PI * next / on));
        ox.push(x - dy / l * d); oy.push(y + dx / l * d);
      }
      run += l;
    }
    if (ox.length > 1) lay(ox, oy, ox.length);
  };
  const least = Y.lines ? settings.minPiece : 0;
  return {
    nib,
    out(xs, ys, m) {
      if (least > 0) {
        let len = 0;
        for (let i = 1; i < m && len < least; i++) len += Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
        if (len < least) return;
      }
      if (Y.style === 'line') lay(xs, ys, m); else styled(xs, ys, m);
    },
    dot: dotAt,
  };
}

////////////////////////////////////////////////////////////////////////////////////////
// One layer, kept until something it is made of changes

const LAYER_CACHE = new Map();
const SHARED_KEYS = ['paper', 'orientation', 'customW', 'customH', 'margin', 'frame', 'seed', 'pitch', 'angle', 'detail', 'crowd',
  'crowdHow', 'minPiece', 'zoom', 'moveX', 'moveY', 'relief', 'viewTilt', 'viewTurn', 'perspective', 'reliefFit', 'hidden', 'fringes',
  'landAngle', 'swirl', 'swirlScale'];
const ONE_KEYS = ['Pat', 'Pitch', 'Turn', 'X', 'Y', 'Phase', 'Stretch', 'Amp', 'Len', 'Count', 'Lattice', 'Size', 'Land', 'Slice',
  'Style', 'Dash', 'Gap', 'Weight', 'Cut', 'CutSize', 'CutX', 'CutY', 'CutOut'];

function layerKey(k) {
  const s = settings, one = q => ONE_KEYS.map(n => s[`l${q}${n}`]).join(',');
  const cut = s[`l${k}Cut`], other = /fringes/.test(cut) ? (k === 1 ? 2 : 1) : 0;
  return [k, SHARED_KEYS.map(n => s[n]).join(','), landOn() ? landKeyNow : '', GUARD.toFixed(6), VW.coarse, VW.cell.toFixed(4),
    one(k), one(1), other ? one(other) : '', s[`l${k}Pen`], penW(penIdx(s[`l${k}Pen`]))].join('|');
}

function drawLayer(k) {
  const key = layerKey(k), had = LAYER_CACHE.get(k);
  if (!had || had.key !== key) {
    const keepSink = SINK;
    SINK = makeSink();
    COUNTS.marks[k] = 0;
    const Y = layerOf(k), on = paperPen(Y), cut = cutOf(Y);
    PEN = Y.pen; LAY = k - 1;
    if (Y.lines) {
      for (const { phi, wrap } of layerPhases(Y)) {
        const pen = planPen({ ...on, cut, phi, wrap, crowd: settings.crowd, weight: Y.weight });
        traceLevels(phi, wrap, pen.line, 0, Y.P);
      }
    } else {
      markLayer(Y, planPen({ ...on, cut, weight: Y.weight }));
    }
    LAYER_CACHE.set(k, { key, sink: SINK, marks: COUNTS.marks[k] });
    SINK = keepSink;
  }
  const { sink, marks } = LAYER_CACHE.get(k);
  COUNTS.marks[k] = marks;
  SINK.parts.push(sink);
}

// The lines along the middle of the fringes of two layers.
function drawFringes() {
  const s = settings;
  if (s.fringeLines === 'none') return;
  const a = layerOf(clamp(Math.round(s.fringeA), 1, NL)), b = layerOf(clamp(Math.round(s.fringeB), 1, NL));
  if (!a.lines || !b.lines || a.k === b.k) return;
  const A = layerPhases(a)[0], B = layerPhases(b)[0], wrap = A.wrap || B.wrap ? 1 : 0;
  const phi = (x, y) => A.phi(x, y) - B.phi(x, y);
  PEN = penIdx(s.fringePen); LAY = L_FRINGE;
  const on = paperPen({ pen: PEN, weight: 0, style: 'line', lines: true, pat: '' });
  const un = (x, y) => phi(x, y);
  const gap = Math.max(settings.crowd, 4 * s.pitch * 0.5);
  const keepOwn = s.fringeLines;
  for (const off of keepOwn === 'bright' ? [0] : keepOwn === 'dark' ? [0.5] : [0, 0.5]) {
    traceLevels(un, wrap, planPen({ ...on, phi: un, wrap, crowd: gap }).line, off);
  }
}

// Contour lines of the land itself, and the edge of it where the whole block is shown.
function drawLandLines() {
  const s = settings;
  if (!landOn()) return;
  if (s.contours > 0) {
    PEN = penIdx(s.contourPen); LAY = L_CONTOUR;
    const n = Math.round(s.contours), on = paperPen({ pen: PEN, weight: 0, style: 'line', lines: true, pat: '' });
    traceLevels((x, y) => landAt(x, y) * n + 0.5, 0, planPen(on).line);
  }
  if (s.landEdgeLine && VW.block) {
    PEN = penIdx(s.edgePen); LAY = L_EDGE;
    const D = VW.dom, e = 1e-4, c = [[D.x0 + e, D.y0 + e], [D.x1 - e, D.y0 + e], [D.x1 - e, D.y1 - e], [D.x0 + e, D.y1 - e]], xs = [], ys = [];
    for (let q = 0; q < 4; q++) for (let i = 0; i < 400; i++) {
      const a = c[q], b = c[(q + 1) % 4];
      xs.push(a[0] + (b[0] - a[0]) * i / 400); ys.push(a[1] + (b[1] - a[1]) * i / 400);
    }
    xs.push(xs[0]); ys.push(ys[0]);
    planPen(paperPen({ pen: PEN, weight: 0, style: 'line', lines: true, pat: '' })).line(xs, ys, xs.length);
  }
}

////////////////////////////////////////////////////////////////////////////////////////
// The moiré, measured
//
// Two layers' phases differ; how fast the difference changes is how narrow the fringes are.
// It is read at a few hundred places over the picture.

let MOIRE = [];

function measureMoire() {
  MOIRE = [];
  const s = settings, on = [];
  for (let k = 1; k <= NL; k++) if (s[`l${k}On`]) on.push(k);
  const D = VW.dom, e = 0.05;
  for (let i = 0; i < on.length && MOIRE.length < 6; i++) for (let j = i + 1; j < on.length && MOIRE.length < 6; j++) {
    const a = layerOf(on[i]), b = layerOf(on[j]);
    const twin = a.lines === b.lines;
    if (!twin) continue;
    if (!a.lines && (a.lattice !== b.lattice || a.pat !== b.pat || ['sunflower', 'random', 'jittered', 'rings'].includes(a.lattice))) {
      MOIRE.push({ a: on[i], b: on[j], kind: 'marks' });
      continue;
    }
    // marks are measured as the two gratings their lattice is made of
    const phases = Y => Y.lines ? layerPhases(Y).slice(0, 1) : [0, Math.PI / 2].map(t => {
      const push = pushOf(Y), c = Math.cos(t) / Y.P, w = Math.sin(t) / Y.P;
      return { wrap: 0, phi: (x, y) => {
        push(x, y);
        const X = x - PX - Y.tx, W = y - PY - Y.ty;
        return (X * Y.ca + W * Y.sa) * c + (W * Y.ca - X * Y.sa) / Y.st * w;
      } };
    });
    const A = phases(a), B = phases(b), got = [];
    let least = Infinity, most = -Infinity;
    const rate = [];
    for (let q = 0; q < 24; q++) for (let w = 0; w < 18; w++) {
      const x = D.x0 + D.w * (q + 0.5) / 24, y = D.y0 + D.h * (w + 0.5) / 18;
      let g = 0, own = 0;
      least = Math.min(least, A[0].phi(x, y) - B[0].phi(x, y));
      most = Math.max(most, A[0].phi(x, y) - B[0].phi(x, y));
      for (let t = 0; t < A.length; t++) {
        const wrap = A[t].wrap || B[t].wrap ? 1 : 0;
        const f = (X, W) => A[t].phi(X, W) - B[t].phi(X, W), d = v => wrap ? v - Math.round(v) : v;
        const p = f(x, y), pa = A[t].phi(x, y);
        g = Math.max(g, Math.hypot(d(f(x + e, y) - p), d(f(x, y + e) - p)) / e);
        const da = v => A[t].wrap ? v - A[t].wrap * Math.round(v / A[t].wrap) : v;
        own = Math.max(own, Math.hypot(da(A[t].phi(x + e, y) - pa), da(A[t].phi(x, y + e) - pa)) / e);
      }
      if (Number.isFinite(g)) { got.push(1 / Math.max(g, 1e-6)); rate.push(own / Math.max(g, 1e-6)); }
    }
    got.sort((p, q) => p - q); rate.sort((p, q) => p - q);
    const at = (l, f) => l[Math.min(l.length - 1, Math.floor(l.length * f))];
    MOIRE.push({ a: on[i], b: on[j], kind: 'fringes', mid: at(got, 0.5) * VW.scale, low: at(got, 0.1) * VW.scale,
                 high: at(got, 0.9) * VW.scale, lines: at(rate, 0.5), span: most - least });
  }
}

////////////////////////////////////////////////////////////////////////////////////////
// The sink
//
// Everything is drawn into one sink as polylines in millimetres, each tagged with the pen
// and the layer it belongs to, clipped to that pen's own drawable box as it goes in.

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
  PEN = first === undefined ? penIdx(settings.l1Pen) : first; LAY = L_GUIDES;
  for (const [x, y] of cropMarkPlaces()) {
    pushPoly([x, x + (x > W / 2 ? -EPS : EPS)], [y, y + (y > H / 2 ? -EPS : EPS)], 2);
  }
}

function buildShapes() {
  area = drawArea();
  if (area.w < 2 || area.h < 2) return null;
  const s = settings, coarse = !!drag || busy;
  FR.cx = (area.x0 + area.x1) / 2; FR.cy = (area.y0 + area.y1) / 2;
  FR.hw = area.w / 2; FR.hh = area.h / 2; FR.S = Math.min(FR.hw, FR.hh);
  SEED_MIX = Math.imul((s.seed | 0) + 1, 0x2545f491);
  AREAS = [];
  for (let i = 0; i < SLOTS; i++) AREAS.push(penArea(i));
  SINK = makeSink();
  COUNTS = { marks: [] };
  makeView(coarse);
  ensureLand(coarse);
  landGuard();
  for (let k = 1; k <= NL; k++) if (s[`l${k}On`]) drawLayer(k);
  drawFringes();
  drawLandLines();
  if (!coarse || !MOIRE.length) measureMoire();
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

////////////////////////////////////////////////////////////////////////////////////////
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
function drawGuides(ctx) {
  if (!area || !VW) return;
  const s = settings, dark = luma(s.paperColor) < 0.25;
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = dark ? 'rgba(110, 200, 255, 0.85)' : 'rgba(26, 109, 209, 0.8)';
  ctx.lineWidth = 0.4;
  ctx.setLineDash([1.5, 1.5]);
  ctx.strokeRect(area.x0, area.y0, area.w, area.h);
  ctx.setLineDash([]);
  ctx.font = '4px sans-serif';
  for (let k = 1; k <= NL; k++) {
    if (!s[`l${k}On`]) continue;
    mapTo(s[`l${k}X`], s[`l${k}Y`]);
    const x = MX, y = MY, r = k === handLayer ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
    ctx.stroke();
    ctx.fillText(String(k), x + 1.2, y - 1.2);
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

let OVERLAY = null, TOOLBAR = null, toolSel = null, toolDoes = null;

function makeOverlay() {
  OVERLAY = document.createElement('canvas');
  OVERLAY.className = 'overlay';
  document.getElementById('sheet').appendChild(OVERLAY);
}

// Which layer the mouse moves, and what it would do, over the sheet.
function makeToolbar() {
  TOOLBAR = createDiv('').id('toolbar').elt;
  document.getElementById('canvas-container').insertBefore(TOOLBAR, document.getElementById('sheet'));
  createSpan('In hand').parent(TOOLBAR).class('label');
  toolSel = createSelect().parent(TOOLBAR);
  for (let k = 1; k <= NL; k++) toolSel.option(`layer ${k}`, String(k));
  toolSel.selected(String(handLayer));
  toolSel.changed(() => { setHand(Number(toolSel.value())); toolSel.elt.blur(); });
  toolDoes = createSpan('<kbd>drag</kbd> slide it · <kbd>shift</kbd>+<kbd>drag</kbd> turn · <kbd>wheel</kbd> pitch · ' +
    '<kbd>alt</kbd>+<kbd>drag</kbd> the land · <kbd>1</kbd>–<kbd>6</kbd> pick').parent(TOOLBAR).class('does');
}

function setHand(k) {
  handLayer = clamp(k, 1, NL);
  if (toolSel) toolSel.selected(String(handLayer));
  if (!settings[`l${handLayer}On`]) { settings[`l${handLayer}On`] = true; refreshControls(); update(); }
  drawOverlay();
}

// The layer in hand must be one that is drawn.
function checkHand() {
  if (settings[`l${handLayer}On`]) return;
  for (let k = NL; k >= 1; k--) if (settings[`l${k}On`]) { handLayer = k; break; }
  if (toolSel) toolSel.selected(String(handLayer));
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

function attachPointer() {
  const c = canvasEl();
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.button !== 1 && e.button !== 2) return;
    checkHand();
    const s = settings, k = handLayer;
    drag = {
      mode: e.button === 1 || e.ctrlKey || e.metaKey ? 'pan' : e.altKey ? 'land'
          : e.shiftKey || e.button === 2 ? 'turn' : 'slide',
      x: e.clientX, y: e.clientY, p: paperPoint(e), moved: false, k,
      vx: s.moveX, vy: s.moveY, lx: s[`l${k}X`], ly: s[`l${k}Y`], turn: s[`l${k}Turn`], ax: s.landX, ay: s.landY,
    };
    try { c.setPointerCapture(e.pointerId); } catch (err) { /* not a live pointer */ }
    c.classList.add('dragging');
    e.preventDefault();
  });
  c.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });   // no autoscroll
  c.addEventListener('pointermove', e => {
    if (!drag) return;
    const s = settings, k = drag.k;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    drag.moved = true;
    const p = paperPoint(e), z = VW ? VW.scale : 1, mx = (p[0] - drag.p[0]) / z, my = (p[1] - drag.p[1]) / z;
    if (drag.mode === 'pan') {
      s.moveX = +clamp(drag.vx + p[0] - drag.p[0], -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
      s.moveY = +clamp(drag.vy + p[1] - drag.p[1], -VIEW_SHIFT, VIEW_SHIFT).toFixed(2);
      showKeys(ZOOM_KEYS);
    } else if (drag.mode === 'land') {
      s.landX = +clamp(drag.ax + mx, -1000, 1000).toFixed(1);
      s.landY = +clamp(drag.ay + my, -1000, 1000).toFixed(1);
      showKeys(['landX', 'landY']);
    } else if (drag.mode === 'turn') {
      s[`l${k}Turn`] = +wrapDeg(drag.turn + dx * DRAG_DEG_PX).toFixed(2);
      showKeys([`l${k}Turn`]);
    } else {
      s[`l${k}X`] = +clamp(drag.lx + mx, -500, 500).toFixed(2);
      s[`l${k}Y`] = +clamp(drag.ly + my, -500, 500).toFixed(2);
      showKeys([`l${k}X`, `l${k}Y`]);
    }
    liveUpdate();
    e.preventDefault();
  });
  const end = e => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    c.classList.remove('dragging');
    try { c.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
    if (moved) update();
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
      checkHand();
      const key = `l${handLayer}Pitch`;
      settings[key] = +clamp(settings[key] * Math.exp(-delta * 0.00012), 10, 1000).toFixed(2);
      showKeys([key]);
      liveUpdate();
    }
    settle();
  }, { passive: false });
}

// The drawing zoomed by a factor, keeping what is under the paper point m where it is.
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

function nextLand(dir) {
  const s = settings;
  s.land = LANDS[(LANDS.indexOf(s.land) + dir + LANDS.length) % LANDS.length];
  refreshControls();
  update();
}

function nextPattern(dir) {
  checkHand();
  const key = `l${handLayer}Pat`, list = handLayer === 1 ? PATS : [SAME].concat(PATS);
  settings[key] = list[(list.indexOf(settings[key]) + dir + list.length) % list.length];
  refreshControls();
  update();
}

function toggleRelief() {
  const s = settings;
  if (s.relief && s.viewTilt) { s.relief = 0; s.viewTilt = 0; }
  else {
    if (!landOn()) s.land = 'simplex';
    if (!s.relief) s.relief = 45;
    if (!s.viewTilt) s.viewTilt = 48;
  }
  refreshControls();
  update();
}

function attachKeys() {
  window.addEventListener('keydown', e => {
    const t = e.target;
    if (t && (t.tagName === 'TEXTAREA' || t.isContentEditable ||
        (t.tagName === 'INPUT' && !['checkbox', 'button', 'color', 'range'].includes(t.type)))) return;
    // a list with the focus keeps its own arrows; a letter is a shortcut, not a jump to an option
    if (t && t.tagName === 'SELECT' && e.key.length > 1) return;
    if (t && t.tagName === 'SELECT') t.blur();
    if (e.metaKey || e.ctrlKey || e.altKey || drag) return;
    const s = settings;
    const add = (n, d, lo, hi) => {
      checkHand();
      const k = `l${handLayer}${n}`;
      s[k] = +clamp(s[k] + d, lo, hi).toFixed(2);
      refreshControls();
      update();
    };
    const step = e.shiftKey ? 5 : 0.2;
    switch (e.key) {
      case 'r': case 'R': s.seed = Math.floor(Math.random() * 100000); refreshControls(); update(); break;
      case '[': s.seed = Math.max(0, Math.round(s.seed) - 1); refreshControls(); update(); break;
      case ']': s.seed = Math.round(s.seed) + 1; refreshControls(); update(); break;
      case 'p': nextPattern(1); break;
      case 'P': nextPattern(-1); break;
      case 'n': nextLand(1); break;
      case 'N': nextLand(-1); break;
      case 't': case 'T': toggleRelief(); break;
      case 'd': case 'D': surprise(); break;
      case 'm': case 'M': tuneMoire(); break;
      case 'f': case 'F':
        s.fringeLines = FRINGE_LINES[(FRINGE_LINES.indexOf(s.fringeLines) + 1) % FRINGE_LINES.length];
        refreshControls(); update(); break;
      case 's': case 'S': {
        const n = SCENES.length - 1, i = SCENES.findIndex(sc => sc.label === lastScene);
        const j = e.key === 'S' ? (i <= 1 ? n : i - 1) : (i < 1 || i >= n ? 1 : i + 1);
        applyScene(SCENES[j]);
        break;
      }
      case '1': case '2': case '3': case '4': case '5': case '6': setHand(Number(e.key)); break;
      case 'ArrowLeft':  add('X', -step, -500, 500); break;
      case 'ArrowRight': add('X', step, -500, 500); break;
      case 'ArrowUp':    add('Y', -step, -500, 500); break;
      case 'ArrowDown':  add('Y', step, -500, 500); break;
      case ',': case '<': add('Turn', e.shiftKey ? -1 : -0.1, -180, 180); break;
      case '.': case '>': add('Turn', e.shiftKey ? 1 : 0.1, -180, 180); break;
      case '+': case '=': add('Pitch', 0.2, 10, 1000); break;
      case '-': case '_': add('Pitch', -0.2, 10, 1000); break;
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

function syncVisibility() {
  const s = settings;
  const show = (keys, on) => { for (const k of keys) setVisible(k, on); };
  setVisible('orientation', s.paper !== 'custom');
  show(['customW', 'customH'], s.paper === 'custom');
  show(['cropMarkAt', 'cropMarkGap'], s.cropMarks);
  show(['wetSafe'], s.optimiseOrder);
  show(['dryTime'], s.optimiseOrder && s.wetSafe);
  setVisible('borderPen', s.border !== 'none');

  const land = landOn(), simplex = s.land === 'simplex';
  show(['landHow', 'fringes', 'fringeMin', 'landX', 'landY', 'landPeak', 'landSteps', 'landSea', 'landEdge', 'subShape',
        'contours', 'relief'], land);
  show(['landScale', 'landKind', 'landOctaves', 'landGain', 'landWarp', 'landStretch', 'landTime'], simplex);
  setVisible('landLacunarity', simplex && s.landOctaves > 1);
  setVisible('landGain', simplex && s.landOctaves > 1);
  setVisible('landWarpScale', simplex && s.landWarp > 0);
  setVisible('landTurn', land && s.land !== 'photo' && s.land !== 'dome');
  setVisible('landStepSoft', land && s.landSteps > 0);
  setVisible('landAngle', land && (s.landHow === LAND_HOW[1] || s.landHow === LAND_HOW[0]));
  setVisible('rippleLen', s.land === 'ripples');
  show(['fnExpr', 'fnPreset'], s.land === 'formula');
  show(['word', 'wordSize', 'wordFace'], s.land === 'word');
  setVisible('photoLoad', s.land === 'photo');
  setVisible('landSoft', s.land === 'word' || s.land === 'photo');
  setVisible('swirlScale', s.swirl > 0);
  const rel = land && s.relief > 0;
  show(['viewTilt', 'viewTurn', 'perspective', 'reliefFit', 'hidden'], rel);
  setVisible('landEdgeLine', rel && s.reliefFit === FITS[1]);
  setVisible('edgePen', rel && s.reliefFit === FITS[1] && s.landEdgeLine);
  setVisible('contourPen', land && s.contours > 0);
  show(['fringeA', 'fringeB', 'fringePen'], s.fringeLines !== 'none');

  for (let k = 1; k <= NL; k++) {
    const on = s[`l${k}On`], K = n => `l${k}${n}`, own = k === 1 || s[K('Pat')] !== SAME, p = patOf(k);
    const lines = LINE_PATS.includes(p);
    show(['Pat', 'Pen', 'Pitch', 'Turn', 'X', 'Y', 'Phase', 'Stretch', 'Weight', 'Style', 'Cut'].map(K), on);
    const amp = ['sines', 'swaying sines', 'zigzag', 'waves quickening', 'breathing lines', 'cloth waves', 'noise lines', 'quilt',
                 'flower rings', 'ellipses', 'twisted rays', 'log spiral'];
    const len = ['sines', 'swaying sines', 'zigzag', 'waves quickening', 'breathing lines', 'cloth waves', 'parabolas',
                 'noise lines', 'quilt', 'twisted rays', 'confocal ellipses', 'confocal hyperbolas', 'dipole', 'two wells', 'noise contours'];
    setVisible(K('Amp'), on && own && amp.includes(p));
    setVisible(K('Len'), on && own && len.includes(p));
    setVisible(K('Count'), on && own && ['flower rings', 'polygon rings', 'spiral', 'stars', 'flowers'].includes(p));
    setVisible(K('Lattice'), on && own && !lines && !FIXED_LATTICE[p]);
    setVisible(K('Size'), on && !lines && p !== 'dots' && !FIXED_LATTICE[p]);
    show(['Land', 'Slice'].map(K), on && land);
    setVisible(K('Slice'), on && land && (simplex || s.land === 'ripples'));
    const st = s[K('Style')];
    setVisible(K('Dash'), on && st !== 'line' && st !== 'dotted');
    setVisible(K('Gap'), on && st !== 'line');
    const cut = s[K('Cut')], placed = cut !== 'everywhere' && !/fringes/.test(cut);
    show(['CutSize', 'CutX', 'CutY'].map(K), on && placed);
    setVisible(K('CutOut'), on && cut !== 'everywhere');
  }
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
  createDiv('The land, the swirl, the noise of the lines, where marks strewn at random stand. ' +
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
  inp.input(() => onInput(inp.value()));
  return { field, inp };
}

function updateFnNote() {
  if (!fnNote) return;
  const c = compileExpr(settings.fnExpr);
  fnNote.html(c.err
    ? `<span class="warn">${c.err}</span>`
    : 'x and y run from −1 to 1 across the picture\'s short side, y upward; r is the distance ' +
      'from the middle, a the angle. sin, cos, exp, hypot, noise(x, y), ^ for powers.');
}

function buildControls() {
  const root = select('#controls');
  const resync = () => { syncVisibility(); update(); };
  // the same strokes in another order
  const reorder = () => {
    if (shapes && plan) plan = orderShapes(shapes);
    syncVisibility(); wetSoon(); drawPreview(); updateStats(); syncUrl();
  };
  let sec;

  sec = addSection(root, 'Keys and mouse');
  createDiv('').parent(sec).class('note keys').html(
    '<div><kbd>1</kbd>–<kbd>6</kbd> take a layer in hand · <kbd>drag</kbd> slide it over the others</div>' +
    '<div><kbd>shift</kbd>+<kbd>drag</kbd> (or the right button) turn it · <kbd>wheel</kbd> its pitch, finely</div>' +
    '<div><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> slide it 0.2 mm, with <kbd>shift</kbd> 5 · <kbd>,</kbd> <kbd>.</kbd> turn it 0.1°, with <kbd>shift</kbd> 1 · <kbd>+</kbd><kbd>−</kbd> its pitch</div>' +
    '<div><kbd>P</kbd> its next pattern (with <kbd>shift</kbd> back)</div>' +
    '<div><kbd>alt</kbd>+<kbd>drag</kbd> slide the land under them all · <kbd>N</kbd> next land · <kbd>T</kbd> seen in relief</div>' +
    '<div><kbd>ctrl</kbd>+<kbd>wheel</kbd> zoom the drawing · <kbd>ctrl</kbd>+<kbd>drag</kbd> or the middle button move it · <kbd>Z</kbd> in, <kbd>shift</kbd>+<kbd>Z</kbd> out · <kbd>V</kbd> all of it</div>' +
    '<div><kbd>S</kbd> next scene, <kbd>shift</kbd>+<kbd>S</kbd> back · <kbd>D</kbd> the dice · <kbd>M</kbd> bring the moiré back · <kbd>F</kbd> fringe lines</div>' +
    '<div><kbd>R</kbd> new seed · <kbd>[</kbd> <kbd>]</kbd> step it · <kbd>X</kbd> cut guides · <kbd>G</kbd> guides</div>');

  sec = addSection(root, 'Scene');
  const sceneSel = createSelect().parent(createDiv('').parent(sec).class('field'));
  for (const sc of SCENES) sceneSel.option(sc.label);
  sceneSel.changed(() => {
    const sc = SCENES[sceneSel.elt.selectedIndex];
    if (sc && sc.s) applyScene(sc);
    sceneSel.elt.selectedIndex = 0;
    sceneSel.elt.blur();
  });
  addNote(sec, '<b>S</b> steps through them. The sheet and the pens stay as they are.');
  createButton('Roll the dice').parent(sec).mousePressed(surprise);
  addSeedField(sec);

  sec = addSection(root, 'The moiré');
  moireDiv = createDiv('').parent(sec).class('stats');
  createButton('Bring the moiré back').parent(sec).mousePressed(tuneMoire);
  addNote(sec, 'Where the layers differ so much that the fringes are too fine to see, or so little that there are none, ' +
    'their difference from layer 1 is scaled until there are. <b>M</b>.');
  addSlider(sec, 'Pitch of the lines (mm)', 'pitch', 0.5, 20, 0.05,
    'From one line to the next, for every layer — each takes a percentage of it. Marks want more: 3 mm or so.');
  addSlider(sec, 'Everything turned (°)', 'angle', -180, 180, 0.5, '0 — straight lines stand upright.');
  addSelect(sec, 'Draw the fringes out', 'fringeLines', FRINGE_LINES, resync,
    'A line along the middle of every fringe — <b>bright</b>, where two layers fall together, or <b>dark</b>, where ' +
    'one lies between the other\'s lines. For layers of lines. <b>F</b> steps.');
  addSlider(sec, 'Of layer', 'fringeA', 1, NL, 1);
  addSlider(sec, 'And layer', 'fringeB', 1, NL, 1);
  addPenSelect(sec, 'Fringe pen', 'fringePen');
  addSlider(sec, 'Lines never closer than (mm)', 'crowd', 0, 3, 0.05,
    'Towards the middle of rays, on the far slopes of a relief: a layer\'s own lines closer than this would only run ' +
    'together into black. 0 — draw them all.');
  addSelect(sec, 'Where they would be', 'crowdHow', CROWDS, update,
    '<b>thin them out</b> — every other line stops, and where those crowd, every other of them; <b>leave it bare</b> — ' +
    'the pen is up.');
  addSlider(sec, 'Shortest stroke (mm)', 'minPiece', 0, 10, 0.1);
  addSlider(sec, 'Pen kept down over (% of the nib)', 'penDown', 0, 400, 5,
    'A hop to the next stroke shorter than this is drawn. 100 for bars, so their passes become one stroke.');
  addSlider(sec, 'Read every (mm)', 'detail', 0.3, 3, 0.05,
    'How finely the phase is read. Every line is then pinned down to a hundredth of a millimetre whatever this is.');

  for (let k = 1; k <= NL; k++) addLayer(root, k, resync);

  sec = addSection(root, 'Land under the layers');
  addSelect(sec, 'The land', 'land', LANDS, resync,
    'What bends the moiré: <b>simplex</b> noise, rings of <b>ripples</b>, a <b>dome</b>, a <b>formula</b>, a ' +
    '<b>word</b> or a <b>photo</b>. <b>N</b> steps.');
  addSelect(sec, 'What it does', 'landHow', LAND_HOW, resync,
    '<b>as contour fringes</b> — added to the phase, each layer its own share, so the fringes are the contour lines of ' +
    'the land whatever the pattern; <b>pushed one way</b> — the lines slid sideways as the land rises, as a slanting ' +
    'projector would; <b>pushed up the slope</b> — spread round the hills as under a lens; <b>swept round the ' +
    'hills</b> — turned about them. Marks, which have no phase, are pushed one way instead of the first.');
  addSlider(sec, 'Fringes, valley to hill', 'fringes', 0, 60, 0.25,
    'So many for a layer with a share of 100 against one of 0. Half a fringe turns a word or a photo from bright to dark.');
  addSlider(sec, 'No fringe narrower than (lines)', 'fringeMin', 0, 20, 0.5,
    'Keeps the moiré in sight: where the land is steep the fringes crowd, and under four or five lines to one it is ' +
    'no longer seen. The fringes above are then held back as far as it takes — what is left is said under <b>The ' +
    'moiré</b>. 0 — never held back.');
  addSlider(sec, 'It pushes at (°)', 'landAngle', -180, 180, 1, '0 — across straight lines. Along them it would do nothing.');
  addSub(sec, 'Its shape', 'subShape');
  addSlider(sec, 'Hill to hill (mm)', 'landScale', 10, 1000, 1);
  addSelect(sec, 'Its noise', 'landKind', LAND_KINDS, resync,
    '<b>smooth</b> — rolling hills; <b>ridged</b> — crests; <b>billowed</b> — heaps with creases between; <b>pitted</b> — craters.');
  addSlider(sec, 'Octaves', 'landOctaves', 1, 8, 1, 'Finer and finer hills on the hills — and narrower fringes.');
  addSlider(sec, 'Each octave finer (×)', 'landLacunarity', 1.1, 4, 0.05);
  addSlider(sec, 'Each octave as high (%)', 'landGain', 5, 95, 1);
  addSlider(sec, 'Ring to ring (mm)', 'rippleLen', 5, 600, 1);
  const fnRow = createDiv('').parent(sec).class('field');
  fieldDivs.fnPreset = fnRow;
  const fnSel = createSelect().parent(fnRow);
  for (const f of FORMULAS) fnSel.option(f.label);
  fnSel.changed(() => {
    const f = FORMULAS[fnSel.elt.selectedIndex];
    fnSel.elt.selectedIndex = 0;
    fnSel.elt.blur();
    if (!f || !f.f) return;
    settings.fnExpr = f.f;
    setters.fnExpr(f.f);
    updateFnNote();
    update();
  });
  const fn = addTextField(sec, 'Formula', 'fnExpr', '', v => { settings.fnExpr = v; updateFnNote(); liveUpdate(); });
  fnNote = createDiv('').parent(fn.field).class('note');
  updateFnNote();
  addTextField(sec, 'Word', 'word', 'A bar | starts a new line.', v => { settings.word = v; liveUpdate(); });
  addSlider(sec, 'Its size (% of the height)', 'wordSize', 5, 200, 1);
  addSelect(sec, 'Its face', 'wordFace', FACES, resync);
  const ph = createDiv('').parent(sec).class('field');
  fieldDivs.photoLoad = ph;
  createSpan('Photo').parent(ph).class('label');
  const file = createFileInput(f => {}).parent(ph);
  file.elt.accept = 'image/*';
  file.elt.addEventListener('change', () => loadPhotoFile(file.elt.files && file.elt.files[0]));
  photoNote = createDiv('From disk, pasted with ctrl+V, or dropped on the page.').parent(ph).class('note');
  addSlider(sec, 'Blurred (mm)', 'landSoft', 0, 60, 0.5);
  addSlider(sec, 'Peaks (%)', 'landPeak', -100, 100, 1,
    'Above 0 sharp peaks over wide flat valleys; below 0 round tops over narrow gorges.');
  addSlider(sec, 'Terraces', 'landSteps', 0, 60, 1);
  addSlider(sec, 'Terrace slopes (%)', 'landStepSoft', 0, 100, 1);
  addSlider(sec, 'Swirled (%)', 'landWarp', 0, 400, 1, 'The land pushed about by noise of its own.');
  addSlider(sec, 'Swirls (% of a hill)', 'landWarpScale', 5, 1000, 1);
  addSlider(sec, 'Drawn out (%)', 'landStretch', 10, 1000, 1);
  addSlider(sec, 'Turned (°)', 'landTurn', -180, 180, 1);
  addSlider(sec, 'Slid across (mm)', 'landX', -1000, 1000, 1, '<b>Alt</b>-drag on the sheet.');
  addSlider(sec, 'And down (mm)', 'landY', -1000, 1000, 1);
  addSlider(sec, 'Further through the noise', 'landTime', 0, 20, 0.01);
  addSlider(sec, 'A flat sea at (%)', 'landSea', -100, 100, 1);
  addSlider(sec, 'Sinking at the edges (%)', 'landEdge', 0, 100, 1);
  addSub(sec, 'Carrying the whole moiré');
  addSlider(sec, 'All layers swirled by (mm)', 'swirl', 0, 120, 0.5,
    'Simplex noise that pushes every layer alike: the lines and their fringes bend together, so the moiré stays just ' +
    'what it is. Held back to a fifth of the size, or the sheet would fold over itself.');
  addSlider(sec, 'Swirl size (mm)', 'swirlScale', 10, 1000, 1);

  sec = addSection(root, 'Seen in relief');
  addSlider(sec, 'Hills (mm high)', 'relief', 0, 300, 0.5,
    'The layers lie on the land as a drawing on a model of it. Tilt it to see. <b>T</b> switches it.');
  addSlider(sec, 'Tilted back (°)', 'viewTilt', 0, 80, 1);
  addSlider(sec, 'Turned on the sheet (°)', 'viewTurn', -180, 180, 1);
  addSlider(sec, 'Perspective (%)', 'perspective', 0, 100, 1);
  addSelect(sec, 'Shown', 'reliefFit', FITS, resync,
    '<b>fill the picture</b> — the land goes on past its edges; <b>the whole block</b> — cut off square, and fitted in.');
  addCheckbox(sec, 'Leave out what is behind a hill', 'hidden');
  addCheckbox(sec, 'Draw the edge of the block', 'landEdgeLine', resync);
  addPenSelect(sec, 'Edge pen', 'edgePen');
  addSlider(sec, 'Contour lines', 'contours', 0, 60, 1, 'True ones, of the land itself, in a pen and a layer of their own.');
  addPenSelect(sec, 'Contour pen', 'contourPen');
  addNote(sec, 'Contour lines are drawn with or without the relief; the rest needs a land.');

  sec = addSection(root, 'Zoom');
  addSlider(sec, 'Zoom (%)', 'zoom', MIN_VIEW, 2000, 1,
    'The whole drawing enlarged, but not the pen. <b>ctrl</b>+wheel zooms about the cursor, <b>ctrl</b>+drag moves it.');
  addSlider(sec, 'Moved across (mm)', 'moveX', -2000, 2000, 0.5);
  addSlider(sec, 'Moved down (mm)', 'moveY', -2000, 2000, 0.5);
  createButton('The whole drawing').parent(sec).mousePressed(resetZoom);

  sec = addSection(root, 'Pens');
  addNote(sec, 'Six pens of the drawer; each layer picks one by number, here or under its own heading. Changing the ' +
    'kind sets its colour and a usual width.');
  for (let k = 1; k <= NL; k++) addPenSelect(sec, `Layer ${k}`, `l${k}Pen`);
  addPenSelect(sec, 'Border', 'borderPen');
  addCheckbox(sec, 'Preview inks through one another', 'inkMix', () => { drawPreview(); syncUrl(); });
  for (let i = 0; i < SLOTS; i++) addPenSlot(sec, i);

  sec = addSection(root, 'Paper');
  addSelect(sec, 'Size', 'paper', PAPERS, () => { syncVisibility(); resizeForPaper(); });
  addSelect(sec, 'Orientation', 'orientation', ['landscape', 'portrait'], resizeForPaper);
  addSlider(sec, 'Width (mm)', 'customW', 20, 2000, 1, '', resizeForPaper);
  addSlider(sec, 'Height (mm)', 'customH', 20, 2000, 1, '', resizeForPaper);
  addSlider(sec, 'Margin (mm)', 'margin', 0, 150, 1, 'The picture is the sheet less the margin.');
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
  addCheckbox(sec, 'Order the strokes for the plotter', 'optimiseOrder');
  addCheckbox(sec, 'Join the strokes that meet', 'joinStrokes');
  addNote(sec, 'One stroke instead of two where they end in the same place — scales, nets, truchet.');
  addCheckbox(sec, 'Never over wet ink', 'wetSafe');
  addSlider(sec, 'Ink is wet for (s)', 'dryTime', 10, 1800, 10,
    'Strokes of one pen that cross or lie on one another are drawn at least this long apart, in coats, and the pen ' +
    'works elsewhere meanwhile. Another program that sorts the lines would undo it.', reorder);
  addCheckbox(sec, 'Follow the sliders live', 'liveUpdate', () => syncUrl());
  addCheckbox(sec, 'Show the margin, the middles and the cut guides', 'showGuides', () => { drawOverlay(); syncUrl(); });
  createButton('Download SVG [everything]').parent(sec).class('primary')
    .mousePressed(() => exportSvg({ all: true }));
  createButton('Download SVG [one per pen]').parent(sec).mousePressed(() => exportSvg({ perPen: true }));
  const lb = createDiv('').parent(sec).class('layer-buttons');
  LAYERS.forEach((ly, li) => {
    layerButtons[li] = createButton('').parent(lb).mousePressed(() => exportSvg({ layer: li }));
  });
  addNote(sec, 'Everything is one file, a group per pen; a layer\'s file is that layer alone. The cut guides go with ' +
    'the first pen in use, so they are plotted once — but a file that would not reach the corners of the sheet repeats ' +
    'the dots there, so that plotly puts every file in the same place: a moiré shows a layer half a millimetre off. ' +
    'Start each from the same spot.');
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

function addLayer(root, k, resync) {
  const K = n => `l${k}${n}`, sec = addSection(root, `Layer ${k}`, k > 2);
  addCheckbox(sec, `Layer ${k} drawn`, K('On'), () => { checkHand(); resync(); });
  addSelect(sec, 'Pattern', K('Pat'), k === 1 ? PATS : [SAME].concat(PATS), resync,
    k === 1 ? 'Lines first, marks after. <b>P</b> steps the layer in hand.'
            : `<b>${SAME}</b> — the same pattern, so the two differ only by what is set below: the surest moiré. It turns with layer 1, too.`);
  addPenSelect(sec, 'Pen', K('Pen'));
  addSlider(sec, 'Pitch (%)', K('Pitch'), 50, 200, 0.05, k === 2 ? 'A little off 100 gives slow bands along the lines. The <b>wheel</b> does it finely.' : '');
  addSlider(sec, 'Turned (°)', K('Turn'), -180, 180, 0.05, k === 2 ? 'A degree or two against layer 1 gives wide bars across the lines. <b>Shift</b>-drag turns it.' : '');
  addSlider(sec, 'Slid across (mm)', K('X'), -300, 300, 0.1);
  addSlider(sec, 'And down (mm)', K('Y'), -300, 300, 0.1);
  addSlider(sec, 'Phase (% of the pitch)', K('Phase'), -100, 100, 1, k === 2 ? '50 turns every bright fringe dark.' : '');
  addSlider(sec, 'Stretched along the lines (%)', K('Stretch'), 20, 500, 0.5);
  addSlider(sec, 'How far it swings (mm)', K('Amp'), 0, 80, 0.1);
  addSlider(sec, 'Its length (mm)', K('Len'), 5, 500, 1, k === 1 ? 'Of a wave, a lump — or how far the two middles are.' : '');
  addSlider(sec, 'How many (arms, petals, sides)', K('Count'), 1, 24, 1);
  addSelect(sec, 'Lattice', K('Lattice'), LATTICES, resync, k === 1 ? 'Where the marks stand.' : '');
  addSlider(sec, 'Size of a mark (% of the pitch)', K('Size'), 2, 200, 1);
  addSlider(sec, 'Its share of the land (%)', K('Land'), -400, 400, 1,
    k <= 2 ? 'Two layers with the same share make no fringes out of the land; 100 apart makes as many as asked.' : '');
  addSlider(sec, 'Its own slice of the land', K('Slice'), 0, 20, 0.01, k <= 2 ? 'Another depth of the noise: a land of its own.' : '');
  addSlider(sec, 'A bar this wide (mm)', K('Weight'), 0, 10, 0.05,
    k === 1 ? 'Several passes of the pen; under the nib — one stroke. Half the pitch shows the fringes strongest. Dots become blots.' : '');
  addSelect(sec, 'Drawn as', K('Style'), STYLES, resync);
  addSlider(sec, 'Dash, or wave (mm)', K('Dash'), 0.2, 50, 0.1);
  addSlider(sec, 'Gap, or how wide (mm)', K('Gap'), 0.1, 30, 0.1);
  addSelect(sec, 'Where', K('Cut'), CUTS, resync,
    k <= 2 ? '<b>bright</b> and <b>dark fringes</b> — only where it falls together with layer ' + (k === 1 ? 2 : 1) + ', or apart.' : '');
  addSlider(sec, 'Size (%)', K('CutSize'), 2, 200, 1);
  addSlider(sec, 'Its middle, across (%)', K('CutX'), -100, 100, 1);
  addSlider(sec, 'Its middle, down (%)', K('CutY'), -100, 100, 1);
  addCheckbox(sec, 'Everywhere but there', K('CutOut'));
}

function loadPhotoFile(file, name) {
  if (!file) return;
  name = name || file.name || 'photo';
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    PHOTO = { img, name, ver: ++photoVer };
    settings.land = 'photo';
    if (photoNote) photoNote.html(name + ' — not part of the link; load it again to rebuild the sheet.');
    refreshControls();
    update();
  };
  img.src = url;
}

// A photograph can also be pasted (ctrl+V — a screenshot, an image copied in a browser) or
// dropped onto the page; either way it becomes the picture.
function firstImage(items) {
  for (const it of items || []) {
    const f = it.getAsFile ? (it.kind === 'file' ? it.getAsFile() : null) : it;
    if (f && /^image\//.test(f.type)) return f;
  }
  return null;
}

function attachPhotoInput() {
  window.addEventListener('paste', e => {
    const cd = e.clipboardData;
    const f = cd && (firstImage(cd.items) || firstImage(cd.files));
    if (!f) return;
    e.preventDefault();
    loadPhotoFile(f, f.name && f.name !== 'image.png' ? f.name : 'pasted image');
  });
  window.addEventListener('dragover', e => {
    if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault();
  });
  window.addEventListener('drop', e => {
    const f = firstImage(e.dataTransfer && e.dataTransfer.files);
    if (!f) return;
    e.preventDefault();
    loadPhotoFile(f);
  });
}

////////////////////////////////////////////////////////////////////////////////////////
// What the sheet costs

function updateMoire() {
  if (!moireDiv) return;
  const s = settings, rows = [], diag = area ? Math.hypot(area.w, area.h) : 0;
  let on = 0;
  for (let k = 1; k <= NL; k++) if (s[`l${k}On`]) on++;
  for (const m of MOIRE) {
    if (m.kind === 'marks') { rows.push(`<div>${m.a} × ${m.b} — marks; look, they are not measured</div>`); continue; }
    const n = v => v > 2 * diag ? '∞' : v >= 10 ? v.toFixed(0) : v.toFixed(1);
    let html = `<div>${m.a} × ${m.b} — fringes <b>${n(m.mid)}</b> mm wide`;
    if (m.high / m.low > 1.3 && m.low < diag) html += ` (${n(m.low)} … ${n(m.high)})`;
    html += '</div>';
    if (m.span < 0.4) html += `<div class="warn">Layers ${m.a} and ${m.b} hardly differ: there is less than one fringe over the picture. Turn one, or change its pitch.</div>`;
    else if (m.lines < 3) html += `<div class="warn">Layers ${m.a} and ${m.b} differ too much: a fringe is ${m.lines.toFixed(1)} lines wide, and the eye needs four or so.</div>`;
    rows.push(html);
  }
  if (on < 2) rows.push('<div class="warn">One layer alone makes no moiré — switch another on.</div>');
  else if (!rows.length) rows.push('<div>These layers are unlike one another; look, they are not measured.</div>');
  if (landOn() && s.fringes > 0 && GUARD < 0.995) {
    rows.push(`<div>The land gets <b>${GUARD_FULL.toFixed(1)}</b> fringes of the ${s.fringes} asked, so that none is ` +
      `narrower than ${s.fringeMin || 'it can be without the lines folding over'}${s.fringeMin ? ' lines' : ''}.</div>`);
  }
  moireDiv.html(rows.join(''));
}

function updateStats() {
  if (!statsDiv) return;
  const s = settings;
  updateMoire();
  if (!shapes && !strokes) {
    statsDiv.html('<div class="warn">The margin leaves nothing to draw on.</div>');
    refreshPenList();
    return;
  }
  if (!plan || !shapes) {
    statsDiv.html(`<div class="warn">${groupNum(strokes)} strokes — past the ` +
      `${groupNum(MAX_STROKES)} limit, so nothing was ordered or drawn.</div>`);
    refreshPenList();
    return;
  }
  const seconds = plan.downs * PEN_CYCLE_S + plan.ink / DRAW_SPEED + plan.travel / TRAVEL_SPEED;
  let html =
    `<div class="big"><b>${groupNum(strokes)}</b> strokes, ` +
    `<b>${(plan.ink / 1000).toFixed(1)}</b> m of line</div>` +
    `<div>The pen goes down <b>${groupNum(plan.downs)}</b> times, ` +
    `${(plan.travel / 1000).toFixed(1)} m in the air</div>` +
    `<div>Roughly <b>${formatDuration(seconds)}</b> to plot · ${lastMs.toFixed(0)} ms to build` +
    `${landMs > 1 ? ` (the land ${landMs.toFixed(0)} ms)` : ''}</div>`;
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
  // how much ink the paper takes
  let wet = 0;
  for (let i = 0; i < SLOTS; i++) if (perPen && perPen[i].strokes) wet += perPen[i].ink * penW(i);
  const full = wet / (area.w * area.h);
  html += `<div>Ink over ${Math.round(full * 100)} % of the picture, counted once for every pass</div>`;
  if (full > 1.1) html += '<div class="warn">That is a lot of ink — the paper may cockle. A wider pitch, or a finer pen.</div>';
  if (s.land === 'photo' && !PHOTO) {
    html += '<div class="warn">No photo loaded — load one under <b>Land</b>, paste it (ctrl+V) or drop it on the page. Until then: a ball of shade.</div>';
  }
  if (landNote && s.land === 'formula') html += `<div class="warn">The formula: ${landNote}.</div>`;
  for (let k = 1; k <= NL; k++) {
    if (!s[`l${k}On`]) continue;
    const Y = layerOf(k), nib = penW(Y.pen);
    if ((COUNTS.marks[k] || 0) > MAX_MARKS) {
      html += `<div class="warn">Layer ${k} has more than ${groupNum(MAX_MARKS)} marks; the rest are left out. A wider pitch.</div>`;
    }
    if (Y.lines && Y.P <= Math.max(nib, Y.weight) * 1.15) {
      html += `<div class="warn">Layer ${k}'s lines are ${Y.P.toFixed(2)} mm apart and ${Math.max(nib, Y.weight).toFixed(2)} mm wide: ` +
        'no paper is left between them, and no moiré. A wider pitch, or a finer pen.</div>';
    }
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

function layerNames() {
  const out = [];
  for (let k = 1; k <= NL; k++) if (settings[`l${k}On`]) out.push(patOf(k));
  return out;
}

function metaComment() {
  const s = settings, pens = [], lay = [];
  for (let i = 0; i < SLOTS; i++) if (perPen && perPen[i].strokes) pens.push(penLabel(i));
  for (let k = 1; k <= NL; k++) {
    if (s[`l${k}On`]) lay.push(`${k}:${patOf(k)} pitch=${s[`l${k}Pitch`]}% turn=${s[`l${k}Turn`]} pen${s[`l${k}Pen`]}`);
  }
  return `moire — pitch=${s.pitch}mm ${lay.join(' / ')} land=${s.land}${landOn() ? ` ${s.landHow} fringes=${GUARD_FULL.toFixed(1)}` : ''} ` +
    `${s.relief && landOn() ? `relief=${s.relief}mm tilt=${s.viewTilt} ` : ''}` +
    `${s.cropMarks ? `cutguides=${s.cropMarkAt}<=${s.cropMarkGap}mm ` : ''}seed=${s.seed} ` +
    `pens=[${pens.join('; ')}] strokes=${strokes}`;
}

function fileStem() {
  const s = settings;
  const paper = s.paper === 'custom' ? `${s.customW}x${s.customH}mm` : `${s.paper}-${s.orientation}`;
  return `moire ${[...new Set(layerNames())].join(' + ')}${landOn() ? ' ' + s.land : ''}${s.relief && landOn() ? ' relief' : ''} seed${s.seed} ${paper}`;
}

////////////////////////////////////////////////////////////////////////////////////////
// Controls, shared
//
// A section folds away under its heading; which ones are folded is remembered by the
// browser, not by the link.

function foldedSet() {
  try { return new Set(JSON.parse(localStorage.getItem('p5js27-folded') || '[]')); }
  catch (e) { return new Set(); }
}

function saveFolded(set) {
  try { localStorage.setItem('p5js27-folded', JSON.stringify([...set])); } catch (e) { /* no storage */ }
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
