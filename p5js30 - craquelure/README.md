# Craquelure

A pen-plotter generator of a plate that cracks — a glaze, an old varnish, a sheet of glass, a
layer of drying mud. The largest piece breaks first, across its long way, and every later crack
runs from one older crack to another and meets both square, the T-junctions every craquelure is
made of. Where the plate was struck, cracks run out from the blow and the wedges between them
break across into a web; along a fault it is crushed fine; one side breaks finer than the other,
and the size wanders in lumps — so nothing repeats and no two places on a sheet are alike. Cracks
are white gaps, lines or black seams, some mended in gold as kintsugi mends a bowl; the pieces
are hatched by how the light falls on each, ringed, crazed again finely, or flaked away to the
ground beneath.

## Running it

No build step and no install — p5.js and Clipper are bundled in `libraries/`.

From the repository root, `npm start` and open <http://127.0.0.1:8080/p5js30-craquelure/> (the
gallery of all the generators is at <http://127.0.0.1:8080/>).

## Using it

1. Pick a **Scene** (<kbd>S</kbd>, <kbd>shift</kbd>+<kbd>S</kbd> back) or **Roll the dice**
   (<kbd>D</kbd>). Scenes keep the paper, most pens and the seed.
2. **Click** the sheet to strike the plate there — a new blow, cracks running out of it;
   **shift-click** takes the nearest blow back, <kbd>0</kbd> takes them all; **drag** a blow to
   move it. The blows are part of the link (*Struck at*, `across:down` in % of half the picture).
3. The **wheel** sizes the pieces (<kbd>+</kbd> <kbd>−</kbd> too), **shift-wheel** the cracks.
   <kbd>C</kbd> how the cracks are drawn, <kbd>F</kbd> how the pieces are filled, <kbd>K</kbd>
   kintsugi (with <kbd>shift</kbd> backwards), <kbd>H</kbd> shadows. **ctrl-wheel** and
   **ctrl-drag** zoom and move the drawing; <kbd>Z</kbd>, <kbd>V</kbd> too. While the mouse is
   busy only the cracks are drawn.
4. **Download SVG** — everything, a file per pen, or a layer at a time — and plot it with
   plotly. The file is ready as it is: strokes ordered, joined where they meet, kept off wet ink.

Also: <kbd>R</kbd> new seed, <kbd>[</kbd> <kbd>]</kbd> step it, <kbd>X</kbd> cut guides,
<kbd>G</kbd> guides (the margin and the blows).

## How it breaks

The plate is the picture (its frame: a disc is a dish). It is broken in the order a drying layer
breaks — the largest pieces first, then the pieces they leave, generation after generation —
until every piece is smaller than the size wanted where it lies:

- **Largest pieces** — the size, about, beyond which a piece breaks; **one piece unlike the
  next** loosens it piece by piece.
- **Finer toward one side** — at 100 the pieces at that side are a quarter the size of the ones
  at the other; **toward** sets the side.
- **Finer and coarser in lumps** — the size wanders with noise of the size of the **lumps**.
- **Drawn out along a grain** — the length along the grain counts for less, so the pieces grow
  long that way, as old paint on wood does.

A piece breaks along a crack from one point of its edge to another. The crack runs across the
piece's long way (found from the spread of its area), a little off its middle and up to **stray
from straight across** askew. **Meet the older cracks square** bends it so it leaves one crack and
reaches the next at right angles; **wavering** adds a slow wobble. If the bent crack would leave the
piece, it goes straight instead.

**Blows** come before all of this: from every blow so many cracks (**cracks out of a blow**, a couple
more or fewer each) run out, wavering, to the edge of the plate or to an older crack; the plate
breaks finer round the blow (**broken fine to**, **how fine at the blow**), so the wedges between the
rays break across into a web. **Faults** come first of all: long cracks right across the plate,
with the plate crushed fine beside them.

## Cracks

- **gaps** — every piece is outlined, and the crack is the white between two outlines. A crack is a
  band as wide as its generation asks: the **first cracks** this wide, **each generation** a share of
  the last, never under the **narrowest**; narrowing toward its ends (**taper**) and wider and
  narrower along it (**wobble**). **Pieces moved** sets every piece a little out of place, as in a
  bowl glued back together.
- **lines** — one line a crack.
- **black seams** — the bands filled with the pen, in lines along the crack a pass of the nib
  apart; never narrower than one stroke of the seam pen.

**Kintsugi** mends some cracks in gold — the red pen by default: **the first cracks** (up to a
generation; 0 is the faults and the rays of the blows), **some cracks** (a share, by the seed), or
**every crack**. The gold is wider and wavers more, is filled along the crack, and pools where
cracks meet (**pooled**). The pieces are cut back from it.

## Pieces

- **hatched** — how dark a piece is comes from the sheet (**dark, on the whole**, **darker toward
  one side**, **darker in lumps**) and from the piece itself: each is **tilted** a little its own
  way, so the light (**light from**) falls on each differently. Lines are as far apart as the
  **darkest piece** asks, divided by how dark this one is; they run **along the piece**, **across**,
  **by its tilt** or at **one angle**; the darkest pieces are cross-hatched.
- **contours** — the piece's outline again and again inwards, more rings the darker it is.
- **crazed** — the piece broken again, finely (**crazing**), its cracks drawn as lines.
- **mixed** — the three in patches across the sheet.

**Shadows** darken the edge of every piece that faces away from the light — lines running along
it, as wide as asked — so the pieces stand up from the sheet. **Flaked away**: a share of the area,
in patches, has come off, and the **ground** shows: wavering lines of a grain.

## Paper, pens, output

As in the other generators: A0–A6, B0–B6 or any size in mm or cm; margin, paper tone (the
preview only), border, the picture cut to a rectangle, rounded rectangle, disc, ellipse, hexagon,
octagon, diamond or arch; **cut guide dots** round the sheet or the picture, plotted first, by
the first pen in use.

Six pen slots, the drawer's rapidographs by default: black 0.35, red 0.35, black 1.0, red 1.0,
black 0.25, red 0.25. The cracks are black 0.35, the seams black 1.0, the gold red 1.0, the
hatching and shadows black 0.25, the crazing and the ground red 0.25. The default A3 sheet is
about fifty minutes at the plotter.

Strokes are ordered for the plotter, joined where they meet and kept off wet ink; **pen kept down
over** draws short hops instead of lifting, **shortest stroke** drops crumbs. The SVG is in
millimetres, a group per pen, its header holding the link that rebuilds the sheet — every setting
that differs from its default is in the hash of the address.
