# Chamfer glyphs

A pen-plotter generator of black strips cut by a lattice of 45°: notches out of the edges,
wedges, diagonal bars, chamfered blocks and strokes that walk the eight ways of the lattice,
thin white kerfs along them, black islands left inside. Every corner stands on one lattice and
every slope is 45°, so the cuts read as letters of one alphabet nobody can read. The strips are
laid out as a specimen sheet of bands with codes under them, as a receipt tape cut into strips
printed side by side, as a round logo, as a grid of tiles or as one poster.

## Running it

No build step and no install — p5.js and Clipper are bundled in `libraries/`.

**Straight from disk:** open `index.html` in a browser. Everything works from `file://`.

**Through a local server** (for the *Copy link* button in a strict browser): from the repository
root run `python3 -m http.server 8000` and open <http://localhost:8000/p5js28%20-%20chamfer%20glyphs/>.

## Using it

1. Pick a **Scene** (<kbd>S</kbd>), or **Roll the dice** (<kbd>D</kbd>). Scenes keep the sheet,
   the pens and the seed as they are.
2. **Click a panel** to cut it again — its own dice rolled once more; **shift-click** goes back,
   <kbd>0</kbd> brings every panel back. Which panels were rolled is part of the link
   (*Panels cut again*, `number:times`).
3. The **wheel** over the sheet changes the module, <kbd>+</kbd> <kbd>−</kbd> how much is cut
   away. <kbd>L</kbd> layout, <kbd>F</kbd> fill, <kbd>H</kbd> the kind of line, <kbd>Y</kbd> symmetry, <kbd>A</kbd> accent,
   <kbd>I</kbd> invert (with <kbd>shift</kbd> backwards).
4. **Download SVG** — everything, a file per pen, or a layer at a time — and plot it with plotly.

Also: <kbd>R</kbd> new seed, <kbd>[</kbd> <kbd>]</kbd> step it, <kbd>X</kbd> cut guides,
<kbd>G</kbd> guides with the panels' numbers, **ctrl-wheel** and **ctrl-drag** zoom and move the
drawing, <kbd>Z</kbd> <kbd>V</kbd> too.

## Layouts

- **bands** — the specimen sheet: so many bands, in one or more columns, a row of labels under
  each (or above).
- **tape** — a receipt. One long strip of the width asked (58 mm by default, as a till roll; 40,
  80 and 112 a click away) is made along its length — a header, sections of a row of labels, a
  panel and a tear, a footer with a total and a barcode — and then cut into as many strips as fit
  the picture, laid side by side. It runs **down** (columns side by side) or **across** (rows one
  under another; the labels then lie under each panel). **Cut where the column ends** cuts the
  tape wherever a strip ends, panels and all, as scissors would; **whole sections** keeps every
  section in one strip and stretches the last of a strip to its end. Sections are between the
  shortest and longest length asked; tears are a line, dashes, a perforation or a zigzag; the
  strips' edges may be drawn, or dotted at their corners, to cut them out by.
- **round logo** — from the outside in: a black rim, words written round the circle (repeated
  evenly), rings of panels bent round the middle — each ring so many copies of one panel, every
  other one mirrored if asked — and in the middle a glyph (with its own symmetry, cut to a disc),
  a black disc, rings of kerf, or nothing.
- **grid** — rows and columns of tiles, each with its labels.
- **poster** — one panel filling the picture.

## The glyphs

A panel is laid over with a lattice of **module**-sized steps (stretched a hair to fit). The cuts:

- **notches** out of the top or bottom edge, each side upright or leaning 45° in or out — a V
  where both lean in far enough — their inner corners chamfered;
- **wedges and hexagons** — Vs, and long hexagons inside;
- **bars at 45°**, right across or part way, their ends cut flat;
- **blocks**, chamfered at random, some run out of an edge;
- **strokes** — paths of two to four legs, turning by 45° or 90°, some run out of an edge.

Cuts are added until about the share asked (**cut away**) is white. **Plain to busy** makes the
first panel plainer and the last busier, with smaller cuts, as down the specimen sheet in the
picture this came from. **Symmetry** mirrors or turns the cuts within a panel; **invert** inks the
cuts and leaves the rest white.

**Kerfs**: thin white lines of the kerf's width. **Inlines** follow a cut — or the panel's own
edge — a little way off it, for one to three of its edges; **slashes** come out of an edge at 45°.
**Islands** are black left inside a cut, a kerf off its walls, cut straight across one of the
eight ways. The black's outer corners and inner corners can be rounded (black narrower than twice
the outer radius goes; a kerf narrower than twice the inner closes), and the panels' own corners.

## Ink

**solid** fills the black as every generator here does: the shape is pulled in by half a nib, gone
round once (that takes ink into the corners), and crossed by passes **85 % of a nib** apart at the
angle asked, on a grid shared by the whole sheet. By default every pass is drawn on its own and the
pen is lifted after it: a rapidograph kept down on black for minutes, line after line, fades and
then stops (air cannot get into the cartridge fast enough), and a lift lets it breathe. **Passes
drawn in one go** (`trainMax`, metres) joins them into trains, back and forth, where the next pass
starts beside the end of the last and the shape does not fork between them, up to that much line;
50 m means no limit, as it was before. On an A3 of bands that is 6 700 lifts instead of 140 and
roughly half an hour more; 2 m costs almost nothing.
Checked on a raster at 0.04 mm: no bare paper inside the black, no ink past its edge. A strip of
black narrower than the nib is one touch of the pen along its middle (the ink then a little wider
than the strip, as such a nib must be); what is neither a strip nor large enough — the tip of a
sharp corner — is left out, and the panel says how much.

Also **hatched**, **cross-hatched**, **rings** (round and round inwards, the last half a pass in)
and **outline**. A solid A4 with a 0.35 mm nib is about 100 m of line and half an hour; a 1 mm nib
(pen 3 or 4) does it in a third of the time.

A hatching is lines **so far apart** (mm, square to them) **at the angle asked** (0 along the bands,
90 across; cross-hatched adds a second set turned by so much), and its **lines** are of one kind:

- **straight** — passes, as the solid's, joined back and forth where the outline is drawn;
- **dashed** — dashes so much of the **period** long;
- **dotted** — a touch of the pen every period: a stipple, and slow (every dot is a lift);
- **waves** — sines of that period, swinging so far (**swing**) each way;
- **zigzag** — at 45° when the swing is a quarter of the period;
- **steps** — square waves;
- **loops** — a point on a rolling wheel: coils where the swing is over a sixth of the period.

**Every other line shifted by half a period** lays dashes as bricks, dots as a triangular lattice and
waves against each other. Every line is in step with the sheet (its period counted from the sheet's
corner), so a line runs on from one shape into the next across a cut. The lines are cut to the shape
exactly — a wave that pokes out of it is cut where it leaves — and curves turn under 15° at a point.

**Outlined too** draws the outline round a hatching (rings and outline always have it). **Outline
width**: up to the nib it is one pass half a nib in, as the solid's; wider, it is passes side by
side from the edge inwards, as close as the solid's passes, and the hatching ends on the innermost.
**Outline pen** draws the black's outline in a pen of its own — a red one, or a 1 mm nib that draws
a 1 mm outline in one go (the hatching then ends on its middle, never past the shape). The accent's
outline stays in the accent pen.

**Accent pen**: some **islands** in it, some **cuts** filled with it a kerf in from the black,
**whole panels**, or the **labels**.

## Labels

Three to a panel — left, middle, right — in a stroke font of the glyphs' own kind (capitals,
figures and the usual signs, corners cut at 45°). Templates: `{n}` `{nn}` `{nnn}` the panel's
number, `{frac}` how much of the panel is left paper (3/8 — the simplest fraction within
1/50, over 2, 3, 4, 5, 6, 8, 10, 12 or 16), `{m}` an odd number, `{mod}` the module, `{w}` `{h}` the panel in mm,
`{seed}`, `{date}`; the tape's header and footer also know `{count}`, and `|` starts a new line.
A **weight** wider than the nib fills the letters as shapes; otherwise each is one stroke.

## Sheet, pens, files

**Paper**: A0–A6, B0–B6, or a custom size typed **in mm or in cm** (or with the unit after the
number: `58 cm`, `120 mm`, `24 in`), with a few sizes a click away; orientation, margin, the
shape the picture is cut to, tone, border, cut guide dots round the sheet or the picture.
**Pens**: six slots, by default what is in the drawer — black and red rapidographs at 0.35, 1.0,
0.25 and 0.5 mm; a pen each for the black, the accent, the labels, the tears and the border.

Everything is in millimetres at 1:1, no fills, no background. The cut guides are drawn first, in a
group of their own, with the first pen in use. Strokes that meet are joined before the order is
settled, **never over wet ink** orders the strokes of a pen into coats, and curves turn less than
20° at a point (plotly slows down at sharper corners). The file goes straight to plotly.

Wet ink is wider than the line: the paper round it stays damp, and a rapidograph run along damp
paper beside a fresh line clogs bit by bit until it stops (shaking it clears the tube). So a line
counts as wet across **Wet round a line** (`wetZone`) times its width, 2 by default, for **Ink is
wet for** (`dryTime`) seconds, 120 by default. With a solid fill at 70 % that is one coat more and
no time lost; on an A3 of bands it moved 100 m of line that had run within that zone of ink under
10 s old to ink over two minutes old.

## How it is made

The shapes are polygons in micrometres, put together and cut by
[Clipper](http://www.angusj.com/clipper/) (Angus Johnson, Boost licence, `libraries/clipper.js`):
the cuts are unions of lattice polygons, the kerfs are offsets of open paths subtracted from the
black, the islands are cuts shrunk by a kerf and cut by a half-plane, the rounding is an opening
and a closing, the fill's inset and rings are offsets. In the logo a panel is cut into pieces no
longer than 0.8 mm and bent round the middle point by point.
