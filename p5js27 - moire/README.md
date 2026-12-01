# Moiré

A pen-plotter generator made of nothing but moiré: up to six layers of fine lines — or of small
marks — laid over one another, each a little turned, a little wider, a little off, each in a
pen of its own. Where the lines of two layers fall together there is paper between them, where
they fall apart the paper is covered, and the eye joins those places into broad soft fringes
that are in neither layer. A landscape of simplex noise can be put under the layers so that the
fringes become its contour lines, and the generator keeps them wide enough to be seen.

## Running it

No build step and no install — p5.js is bundled in `libraries/`.

**Straight from disk:** open `index.html` in a browser. Everything works from `file://`.

**Through a local server** (for the *Copy link* button in a strict browser): from the repository
root run `python3 -m http.server 8000` and open <http://localhost:8000/p5js27%20-%20moire/>.

## Using it

1. Pick a **Scene** (<kbd>S</kbd>), or **Roll the dice** (<kbd>D</kbd>). Scenes keep the sheet
   and the pens as they are.
2. One layer is **in hand**, named over the sheet; <kbd>1</kbd>–<kbd>6</kbd> pick another.
   **Drag** slides it over the others, **shift-drag** turns it, the **wheel** changes its pitch
   finely — and the moiré moves many times further than the hand. Arrows slide it by 0.2 mm,
   <kbd>,</kbd> <kbd>.</kbd> turn it by 0.1°, <kbd>+</kbd> <kbd>−</kbd> change its pitch,
   <kbd>P</kbd> steps its pattern. **Alt-drag** slides the land under all the layers.
3. **The moiré** says how wide the fringes of every pair are, and warns when there are none or
   when they are too fine to see; **Bring the moiré back** (<kbd>M</kbd>) scales the difference
   between the layers until they are seen again.
4. **Download SVG** — everything, a file per pen, or a layer at a time. **Copy link** puts every
   setting into the clipboard (a photo is not part of it).

Also: <kbd>N</kbd> next land, <kbd>T</kbd> relief, <kbd>F</kbd> fringe lines, <kbd>R</kbd> new
seed, <kbd>[</kbd> <kbd>]</kbd> step it, <kbd>X</kbd> cut guides, <kbd>G</kbd> guides,
**ctrl-wheel** and **ctrl-drag** zoom and move the drawing, <kbd>Z</kbd> <kbd>V</kbd> too.

## The patterns

**Lines** — straight, sines, swaying sines, zigzag, waves quickening, breathing lines, cloth
waves, parabolas, noise lines, quilt; rings, flower rings, ellipses, polygon rings, zone plate;
rays, twisted rays, spiral, log spiral; hyperbolas, confocal ellipses and hyperbolas, dipole,
two wells, noise contours; square grid, triangle grid.

**Marks** — dots, circles, double circles, squares, triangles, hexagons, plus signs, crosses,
dashes, stars, flowers, fish scales, hexagon net, tumbling blocks, truchet, 10 print — on a
**lattice**: square, hex, bricks, rings, sunflower, jittered, random. A jittered or random
lattice is the same strewing in every layer of the same pattern, which is what makes a Glass
pattern of it. Marks want a wider pitch, 3 mm or so.

A layer set to **as layer 1** copies its pattern and turns with it, so the two differ only by
what is set on the copy — the surest moiré. Every layer has its own pitch (% of the shared one),
turn, place, phase, stretch, pen, **style** (line, dashed, dotted, zigzag, squiggle), **bar** — so
many millimetres wide, in passes 85 % of a nib apart — and **where** it is drawn: everywhere, a
disc, a square, a ring, stripes, a checker, patches of noise, the hills, or only the **bright**
or the **dark fringes** it makes with another layer.

## The land

**What it does** decides how the land bends the moiré:

- **as contour fringes** — the height is added to the phase of every layer, times the layer's
  **share**. The fringes of two layers become the contour lines of the land, whatever the
  pattern. **Fringes, valley to hill** says how many for shares 100 apart. Half a fringe over a
  word or a photo turns it from bright to dark.
- **pushed one way** — lines slid sideways as the land rises, as by a slanting projector;
- **pushed up the slope** — spread round every hill as under a lens;
- **swept round the hills** — turned about them.

Marks have no phase; for the first they are pushed one way.

**No fringe narrower than** is what keeps the moiré in sight. Fringes crowd where the land is
steep, and below four or five lines to a fringe nobody sees one; so the steepness of the land
is measured (the 95th percentile of its slope) and the fringes asked for are held back as far as
that takes. The panel says how many are left. Whatever is asked, the push is also held back
short of where the lines would fold over each other.

**Swirl** is the other way to project onto noise: all layers are pushed alike, so lines and
fringes bend together and the moiré stays exactly what it was.

The land is **simplex** noise (smooth, ridged, billowed, pitted; octaves, peaks, terraces, swirl,
drawn out, a sea, sinking edges), or ripples, a dome, a formula, a word, a photo (loaded, pasted
or dropped). A layer may take **its own slice** of the noise.

**Seen in relief** the layers lie on the land as on a model of it, tilted back, turned, in
perspective, filling the picture or as a whole block, what is behind a hill left out. Both
layers are carried by the same land, so a fringe keeps as many lines as it had.

## How it is made

A line pattern is a **phase**: a number φ at every place, whole numbers being the lines. Two
layers make a fringe wherever φ₁ − φ₂ is whole. So fringes can be measured, drawn out as lines
of their own, and used to cut a layer. Lines are found by marching squares: every edge of the
grid is crossed by each whole number between its ends, each crossing is pinned down on the true
phase, and each piece halved until its middle lies within 0.012 mm of the line. Crossings are
numbered, so pieces chain without searching. Phases that go round a middle have a seam where
they jump by a whole number; the jump is taken out edge by edge.

Marks are laid on their lattice and carried onto the sheet place by place, the push undone by
walking back to it, so they are bent just as a line through them would be.

In relief a place is seen if the way to the viewer stays above the land; the walk goes as far at
a time as the steepest of the land allows.

**Lines never closer than**: toward the middle of rays, or on a slope turning away, lines would
run together into black. **Thin them out** stops every other line, and where those crowd, every
other of them; **leave it bare** lifts the pen.

## Sheet, pens, files

**Paper** and **Pens** are those of *Swelling lines* (p5js21): A0–A5, B0–B5 and custom sizes,
tone, border, cut guide dots; here six pens, 0.35 mm by default, with buttons for the nibs in
the drawer, and a **frame** the picture is cut to. **Preview inks through one another** shows
crossing inks multiplied, on light paper.

Everything is in millimetres at 1:1, no fills, no background. The cut guides are drawn first,
in a group of their own, with the first pen in use. A file that would not reach the corners of
the sheet repeats the dots there, so plotly puts all files of one sheet on the same spot — a
moiré shows a layer half a millimetre off. **Never over wet ink** orders the crossing strokes of
one pen into coats. The file goes straight to plotly, which draws the strokes in its order.

**Join the strokes that meet** (on by default) makes one stroke of two of a pen and layer that
end within 0.05 mm of each other, before the order is settled: sorted into coats, one of the two
might come an hour after the other, and the pen would be lifted for nothing. Two ends at a place
are joined, the rest left, so no stroke runs twice through one spot. While the pen is kept off wet
ink a join is refused where the two would lie on one another, between long strokes, and at a
corner of strokes that are not short; and where fewer than one stroke in fifty would go, the
order is left as it was. Not a millimetre of what is drawn changes but the joints themselves.

plotly slows the pen down at every corner sharper than 20°, so rings, arcs and waves are drawn in
pieces that turn less than that.

On a screen fine lines beat against the pixels as well: zoom the browser before trusting a
fringe that moves with the window. Those on paper do not.
