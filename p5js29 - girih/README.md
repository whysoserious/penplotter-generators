# Girih

A pen-plotter generator of Islamic star patterns, laid by Hankin's method on tilings that repeat
and on quasicrystals that never do: straps woven over and under through stars, rosettes, kites
and darts, the shapes between them filled solid, hatched, echoed inwards or carved in a low
relief lit from one side. On the rhombs of de Bruijn's multigrid the same few rules give
Penrose girih, eight- and twelve-fold patterns as the medieval craftsmen drew them — and seven,
nine and eleven-fold ones nobody ever has, with rosettes of fourteen, eighteen and twenty-two
points. The angle that makes the stars can change across the sheet, so stars open into rosettes
from one side to the other; and the whole plane can be bent round a ball, through a lens, into a
swirl, or wound into a spiral that falls for ever into its middle, the way Escher's *Print
Gallery* does.

## Running it

No build step and no install — p5.js and Clipper are bundled in `libraries/`.

From the repository root, `npm start` and open <http://127.0.0.1:8080/p5js29-girih/> (the
gallery of all the generators is at <http://127.0.0.1:8080/>). Opening `index.html` straight from
disk works too, without the bar over the sheet.

## Using it

1. Pick a **Scene** (<kbd>S</kbd>, <kbd>shift</kbd>+<kbd>S</kbd> back) or **Roll the dice**
   (<kbd>D</kbd>). Scenes keep the paper, the pens of the straps, the border pen and the seed (the spiral and
   the ball cut the picture to a disc).
2. Over the sheet: the **wheel** opens and closes the stars (the angle of contact),
   **shift-wheel** sizes the tiles, **alt-wheel** sets the two rays of an edge apart. **Drag**
   slides the tiling under the picture, **shift-drag** turns it; a **click** puts the middle of
   the change (when the angle changes from the middle, or in rings) where it falls. **ctrl-wheel**
   and **ctrl-drag** zoom and move the whole drawing; <kbd>Z</kbd>, <kbd>shift</kbd>+<kbd>Z</kbd>,
   <kbd>V</kbd> too. While the mouse is busy only the straps are drawn; the fills come back when
   it stops.
3. Keys: <kbd>T</kbd> next tiling, <kbd>N</kbd> more families of lines (<kbd>shift</kbd>: fewer),
   <kbd>F</kbd> <kbd>O</kbd> <kbd>K</kbd> the fill of the stars, rosettes and kites, <kbd>M</kbd>
   the change across the sheet, <kbd>W</kbd> the bend, <kbd>B</kbd> lines in a strap,
   <kbd>I</kbd> over-and-under on and off, <kbd>+</kbd> <kbd>−</kbd> the angle by a degree,
   <kbd>R</kbd> new seed, <kbd>[</kbd> <kbd>]</kbd> step it, <kbd>X</kbd> cut guides,
   <kbd>G</kbd> guides.
4. **Download SVG** — everything, a file per pen, or a layer at a time — and plot it with
   plotly. The file is ready as it is: strokes ordered, joined where they meet, kept off wet ink.

## How a pattern is made

**The tiling.** The periodic ones are the regular and semi-regular tilings, named by the polygons
that meet at a corner — squares 4.4.4.4, hexagons 6.6.6, triangles 3.3.3.3.3.3, octagons and
squares 4.8.8, dodecagons and triangles 3.12.12, dodecagons, hexagons and squares 4.6.12,
hexagons and triangles 3.6.3.6, hexagons and squares 3.4.6.4 — and a hexagon cut into three rhombs.
The **quasicrystal** is de Bruijn's multigrid: *n* families of parallel lines a unit apart, at
equal angles; every crossing of two lines becomes a rhomb, its corners the sums of the families'
unit vectors counted by the strip each family puts the crossing in. Five families are Penrose's
rhombs, four the eight-fold Ammann–Beenker tiling, six a twelve-fold one; seven, nine, eleven and
thirteen give tilings with no name. With the lines **centred** (all moved by the same amount; 50 %
makes them symmetric) the tiling turns about the middle of the picture — a rosette of 2*n* (or *n*)
points sits there; **random** moves every family by the seed, and the middle goes.

**The rays.** From the middle of every edge two rays go into the tile at the **angle of
contact** to the edge, one leaning toward each end. In every tile the rays are paired — one that
leans forward with one that leans back — the cheapest pairs first, by how far both run before they
meet, and only where they meet inside the tile (C. S. Kaplan's form of E. H. Hankin's method). At
the edge the rays of the two tiles go on straight through each other, so every edge is a crossing.
**Rays of an edge apart** starts the two rays from two places either side of the middle; then the
lines bounce off the edge instead of crossing it, and the straps double.

**The straps.** A strap is followed ray by ray from tile to tile until it closes or runs off the
tiling. Where two straps cross, one goes **over and under** alternately all along each strap and
the opposite at every crossing — a two-colouring of the crossings; where the straps do not allow it (an odd loop, which a
changing angle can make) the sheet's notes say how many crossings could not keep to it. Where a
strap goes under, every line of it is cut away wherever it is nearer to the strap going over than
half a strap and the gap kept clear — measured to that strap itself, bends and all, and never
past halfway to the next crossing either way. A strap is **one line**, or a band of two or more
(the middle ones in a pen of their own), mitred at its corners; a band can be **filled** along
its length, with lines a pass of the nib apart (solid) or a hatching apart, cut at the crossings as
its edges are.

**Between the straps.** The plane less every strap (as wide as its outer lines with their ink,
and a gap more) falls into shapes. A shape that holds the middle of a tile is a **star**; one that
holds a corner of the tiling is a **rosette**; the rest are **kites and darts**. Each kind is
filled in its own pen: **solid** (the shape pulled in by half a nib, gone round, crossed by passes
85 % of a nib apart), **hatched**, **cross-hatched**, **echo** (the outline again and again,
inwards), **relief** (a low pyramid on the shape, a face from every edge up to its middle, each
face shaded by the light with lines along its foot — closer the darker it is; below 0° the shape
is cut into the plane instead). **Stars of** picks the stars of the largest or smallest tiles
where there are several sizes; **filled** leaves a share of the shapes white, chosen by the seed.
**The tiling itself** can be drawn under the pattern, between the straps or over everything — the
construction, as an architect's drawing shows it.

**Changing across the sheet.** The angle of contact — and the rays' gap — go from their first
value to their second **across** the sheet (at an angle), **from the middle** out, in **rings**,
in **waves**, or in lumps of **noise**. Each edge takes the value at its own middle, so the two
tiles of an edge agree and the straps stay straight through it. Where the angle grows too wide or
narrow for a tile its rays find nobody to meet, and the notes say how many were left out.

**The plane bent.** Everything with a width — straps, gaps, echoes, carved faces — is built on the
flat plane and then bent with it, so it shrinks and grows as the plane does; solid fills and
hatchings are laid after the bend, at the pen's own pitch. Every piece of line is halved until it
falls within a hundredth of a millimetre of the bent curve.

- **ball** — the plane laid on a sphere from its middle and seen from the front: an arc *r* from
  the middle lands *R* sin(*r*/*R*) from it. The rim is drawn.
- **lens** — the middle enlarged (or shrunk, below 0) inside a circle, the rest untouched.
- **swirl** — turned by an angle that grows toward the middle.
- **waves** — sheared both ways by sines, never far enough to fold.
- **spiral** — for a tiling that repeats: a strip of it one period long is wound once round the
  middle by *w* = exp(2π*i z*/*v*), *v* being so many repeats of the tiling round (**tiles once
  round**) and so many rows climbing in a turn (**climbs in a turn** — 0 gives rings, more gives
  arms). Every ring is smaller than the last by the same ratio, for ever; it is drawn until a tile
  is smaller than the **smallest tile drawn**, and the middle left is a black disc, a ring or
  nothing. The strap width is true halfway out.

## Paper, pens, output

As in the other generators: A0–A6, B0–B6 or any size typed in mm or cm, turned either way;
margin, paper tone (the preview only), a border round the picture (a line or a double one), the
picture cut to a rectangle, rounded rectangle, disc, ellipse, hexagon, octagon, diamond or arch;
**cut guide dots** round the sheet or the picture, a dot in each corner and the sides split so no
two are further apart than asked — they are plotted first, by the first pen in use.

Six pen slots, by default the drawer's rapidographs: black 0.35, red 0.35, black 1.0, red 1.0,
black 0.25, red 0.25. Each layer — strap edges, strap middles, strap fill, stars, rosettes, kites,
the tiling, the border — has its pen. The default sheet draws the straps in black 0.35, the
rosettes solid in black 1.0 and echoes the stars in red 0.25: about forty minutes on A3.

The strokes are ordered for the plotter (nearest next, cut guides first), strokes that end where
the next begins are joined into one, and the order keeps the pen off ink still wet — strokes of a
pen that cross are drawn a set time apart, in coats. **Pen kept down over** draws short hops
instead of lifting; **shortest stroke** drops crumbs. The SVG is in millimetres, a group per pen,
`stroke-width` the nib, and its header holds the link that rebuilds the sheet.

The link is the document: every setting that differs from its default is in the hash of the
address. **Copy link** copies it.
