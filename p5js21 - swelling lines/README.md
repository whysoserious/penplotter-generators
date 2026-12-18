# Swelling lines

A pen-plotter generator of a grating of lines that grow fat in the dark and thin in the
light. The picture it started from is nothing but upright lines, all the same distance
apart: through a dark place they swell until only a hair of paper is left between two of
them, through a light one they thin to a hair of ink. A few soft pillows lie in it — some
white, some grey, each with a black rim — and where a line runs into one it tapers to a
point, so every edge of every pillow is a row of long teeth.

A pen has one width, so a fat line is drawn as a **ribbon**: its two edges, a stroke down
its middle, and passes inside the edges, each beginning where the ribbon has grown wide
enough to need it. The **picture** the lines swell with can be pillows, blobs, noise,
ripples, a formula you type in, a word or a photograph; the lines that carry it are
straight, rings, rays or one spiral. A second set of lines — the **echo** — goes down in
another pen. The sheet is mostly black; the red is the echo.

The picture can also be printed on a **cloth**: the lines are laid on it flat, and then the
cloth is folded, crumpled, creased, bowed, rolled up, twisted, hung from pins, pushed
together, blown by the wind and laid over a ball or a box — and drawn as it is seen, the
lines behind a fold left out and fatter wherever the cloth turns from the light. Folds,
pinches, bumps and pins can be put on it by hand, on the sheet.

Or the flat picture can be **thrown onto a landscape of simplex noise**, as by a projector —
from straight above, from a slanted projector whose shadows are left bare, from a projector
at a point — or printed on a cloth laid over it; the hills smooth, ridged, billowed or
pitted, in octaves, drawn out, swirled, terraced, flooded by a sea, sunk at the edges into an
island, with contour lines in a pen of their own.

## Running it

No build step and no install — p5.js is bundled in `libraries/`.

**Straight from disk:** open `index.html` in a browser. Everything works from `file://`.

**Through a local server** (for the *Copy link* button in a strict browser): from the
repository root run `python3 -m http.server 8000` and open
<http://localhost:8000/p5js21%20-%20swelling%20lines/>.

## Using it

1. Pick a **Scene** — pillows with one of them red or all black, a red shadow leaning out,
   red between the black, hollow ribbons, onions and fans with their passes left open,
   zigzag, ladders, a lens of hairlines, pillows in relief, lines leaning into the dark,
   level lines over terraces of noise, rings over blobs, a sunburst over ripples, one
   spiral, an egg crate, a pinwheel in rings, a word, a curtain, two kinds of moiré, three
   photo scenes — upright bars whose black runs together, as in the picture this came from,
   level lines and one spiral — markers on black paper, and fourteen on cloth: a curtain on
   its rod, a flag, washing on a line, a tablecloth over a ball, a sheet over a box, a
   handkerchief picked up by the middle, cloth pushed together, drapery lapping over
   itself, accordion pleats, crumpled paper, a letter folded in three, a scroll, a corner
   turned over and a twisted ribbon — five on a landscape of simplex noise: pillows on
   rolling hills, a slanted projector over mountains, a terraced island with red contour
   lines, swirled dunes under a projector at a point, stripes on a cloth over craters — or
   set it up in the panel. A scene changes the picture only: the sheet, the pens, the seed
   and the output switches stay as they are, unless the scene names its own (the markers on
   black paper bring their paper and their pens). **Roll the dice** (<kbd>D</kbd>) rolls a
   picture at random — a carrier, a picture, an ink, an echo, the bending — within what keeps
   it a sheet of swelling lines; no photo, cloth or land.
   Each section folds away under its heading.
2. **Drag** on the sheet to slide the picture under the lines; the **wheel** enlarges it
   about the cursor and <kbd>0</kbd> puts it back. **Shift-drag** (or a right-drag) turns
   the lines, **alt-drag** moves the middle the rings, rays and spiral go round. The arrow
   keys slide the picture by 1 mm, or 10 with <kbd>shift</kbd>; <kbd>+</kbd> <kbd>−</kbd>
   enlarge it. <kbd>S</kbd> steps through the scenes, <kbd>C</kbd> through the carriers,
   <kbd>F</kbd> through the pictures, <kbd>I</kbd> through the inks, <kbd>E</kbd> through
   the echoes; <kbd>D</kbd> rolls the dice, <kbd>X</kbd> switches the cut guides, <kbd>G</kbd> shows the margin, the
   middle and where the cut guides stand, <kbd>R</kbd> rolls a seed, <kbd>[</kbd>
   <kbd>]</kbd> step it. <kbd>N</kbd> puts a landscape of simplex noise under the picture
   (and takes it away), <kbd>shift</kbd>+<kbd>N</kbd> makes another one.
   <kbd>K</kbd> switches the cloth on and off, <kbd>T</kbd> steps
   through the tools for shaping it by hand (see **By hand** below), <kbd>U</kbd> undoes,
   <kbd>Esc</kbd> puts the tool down. Every key and what the mouse does is listed at the
   top of the panel.
3. **Zoom** the whole drawing — lines, nib and all — so that a part of it fills the sheet:
   <kbd>ctrl</kbd>+wheel (or a pinch on a touchpad) zooms about the cursor, so whatever is
   under it stays put; <kbd>ctrl</kbd>+drag or a drag with the middle button moves the
   zoomed drawing; <kbd>Z</kbd> zooms in about the middle, <kbd>shift</kbd>+<kbd>Z</kbd> out,
   <kbd>V</kbd> brings back the whole drawing. A plain drag and the plain wheel still slide
   and enlarge the picture under the lines — on the cloth too. The zoom keeps the passes of
   a ribbon as far apart on the paper as before, and works flat or on cloth.
4. **Download SVG [everything]** writes the sheet, a group per pen; **[one per pen]** a file
   per pass; a button per layer writes the lines, the echo, the border, the cut guides,
   the cloth's edge or the contour lines alone. **Download PNG** saves the preview. **Copy link** puts every setting in the
   clipboard as a URL — all but a loaded photograph, which has to be loaded again.

The paper is any of A0–A6 and B0–B6, either way round, or **custom**: its width and height
typed in mm or in cm (**Custom size in**), or with the unit after the number — `58 cm`,
`120 mm`, `24 in` — and a row of ready sizes (50×70, 50×50, 30×30, 10×15 and 100×70 cm). It
is kept in millimetres whatever it was typed in. The picture is the sheet less the
**Margin**, and **Picture cut to** gives it a shape: a rectangle, a rounded one, a disc, an
ellipse, a hexagon, an octagon, a diamond or an arch. Everything is in millimetres, and the
SVG is the sheet at 1:1.

## How it is made

### The lines

**Carried by**:

- **lines** — straight and parallel, as in the picture this came from;
- **rings** — circles round a middle, a pitch apart; every ring's seam is somewhere else;
- **rays** — out of the middle. They are further apart the further they go, and a ray is as
  fat as the room it has, so a sunburst is thin at heart and broad at the edge;
- **spiral** — one line wound outward, or a few **Arms** of it.

**Pitch** is the distance from one line to the next (for rays: at a quarter of the
picture's short side from the middle). **Angle** is 0 for upright and 90 for level;
**Slid across** moves the whole set by a share of the pitch. Rings, rays and the spiral have
a **Middle** and a **Hole** round it. **Read every** is how often along a line the picture
is looked at — finer follows it more closely and takes longer to build.

### Swelling

A line's width is a share of the pitch: **Thinnest** in the lightest place, **Widest** in
the darkest, and in between as the picture's tone says, bent by **Curve** (over 100 keeps
the lines thin longer). Under 100 % a hair of paper stays between two lines; over it they
run together. **Paper between, at least** closes a hair thinner than that on the sheet
(0.3 mm unless set): the two lines swell to just past the middle between them and run
together there, and the hair ends in a point where it grows thin enough. A plotter cannot
leave a much thinner hair clean — it comes out as a row of torn slivers — and the preview,
a few pixels to the millimetre, cannot show one at all, so a dark place that looks solid on
the screen is solid on paper too. Each hair is weighed where it lies, with both lines as
wide as their tone makes them and where each of them really runs: a line bent by the lean,
the crowding, the wave or the wobble has its neighbour bent its own way, often nearer, and
the hair is measured between the two as they are drawn, across their slant (the arms of a
spiral are taken as bent alike). Set it to 0.5 and no hair under half a millimetre is left
between two lines. The echo is a set of its own, and the paper between it and the lines
is not closed; nor is the paper inside a ribbon whose passes are left open. 0 keeps every
hair. Anything narrower than the nib is one
stroke of it, so a white place is
crossed by hairlines — unless **Pen up below** lifts the pen wherever the picture is
lighter than that and leaves the paper bare. **Shortest stroke** drops the crumbs.

### Ink

**A fat line is**:

- **solid** — one stroke down the middle while the ribbon is no wider than the nib; then
  its two edges, half a nib inside its outline; then, once the edges are too far apart to
  close the paper between them, the middle again and passes inside each edge that follow
  it, one pass further in each time. A pass peels off the middle where the ribbon has
  swollen enough to need it — those are the teeth — and the passes are everywhere the same
  distance apart, so the ink is even;
- **fan** — the passes spread evenly across the ribbon whatever its width: they run
  together where it thins, and each begins where its neighbours have come too far apart;
- **outline** — the two edges alone: hollow ribbons, about a third of the ink;
- **zigzag**, **wave** — one stroke swinging from edge to edge, in step from line to line;
- **ladder** — the edges and rungs across; **rungs** — the rungs alone, with a dot where
  the line is a hair;
- **hairline** — no swelling at all: the middle only, for the echo of a moiré.

**Passes apart** is the distance between two passes in nibs: 85 % closes the paper, as a
filled shape wants; over 100 % the passes stand apart, and a solid line opens into rings
like an onion's, a fan into a fan. **Swing or rung every** sets the zigzag, the wave and
the ladder.

**Pen kept down over**: a hop to the next stroke that is shorter than this many nibs is
drawn instead of lifted over. Up to 100 % the hop lies inside ink that is there anyway, so
nothing shows — and the passes of a ribbon, whose ends are a pass apart, become one stroke
drawn back and forth. It cuts the pen's ups and downs to about a third.

**Fill the black evenly** (on by default). Where a pen's strokes run together into black and
lie on one another many times over — above all the passes of ribbons a cloth crowds into its
folds — the preview shows plain black, but the paper does not: it gets a heap of separate,
wet, shiny strokes with hairs of paper between them. Such black is taken out and filled again
with **rings a pass apart**, each the same distance in from the edge of the black: the outer
one half a nib in, so the ink reaches the edge and no further, the next a pass further in, and
so on to the middle. On the sheet the ink then lies once and evenly, follows the shape of the
black, and the lines that run into it are cut at its edge.

- The black is found on a raster of the pen's ink (up to 10 pixels a millimetre): hairs of
  paper thinner than a pixel and a half count as ink, and only black at least two nibs wide
  is a zone.
- **Where the ink lies (× over)** (1.4): a zone is filled again only if the length of line in
  it, times the nib, is this many times its area. Black inked evenly lies about 1.2 over, so a
  ribbon on a flat sheet is left as it is; lower takes in more of it.
- Where the black is a little wider than the last ring reaches, a strip would be left down its
  middle; a ring half a pass further in covers it, there only.
- The rings are smoothed of the raster's steps, so their corners slow the plotter no more than
  the lines did. The edge lands within about 0.05 mm of where the old black ended.
- Patches of black smaller than 50 nib² (the tips of a zigzag, a crossing) are left as they are.
- It is worked out in the worker, together with the order, a moment after the sheet is left
  alone, and an export waits for it; the panel says in how many places and how much line it
  took. A flat sheet mostly has nothing to fill. On the cloth scenes a third to a half of the
  line goes, and the plot is shorter for it — the plotted A2 cloth this was made for: 418 m of
  line and about 4 h 55 min became 303 m and 4 h 10 min, even though the pen goes down more
  often, at every edge of the black a line runs into.
- Down the middle of a wide band two rings can still stand a few hundredths of a millimetre too
  far apart; the ink closes that on paper.

### Bending

All of it pushes a line sideways, across itself, before the picture is read under it:

- **Lean with the tone** — across as the picture goes dark under it, so the line slants
  wherever the tone changes;
- **Crowd to the dark** — towards its darker side: the lines gather on the rims and leave
  the light places, which turns a flat picture into a lens. Below 0, towards the light;
- **Wave** with its **length**, and **Wave slips** — how much further on it is on the next
  line: a curtain;
- **Wobble** — a slow shake of the hand.

### The picture

Whatever the lines swell with is painted first into a grid of greys over the margin box —
0 paper, 1 ink — and read back between its cells. **Made of**:

- **pillows** — the frame cut into **Columns** and **Rows**, **Uneven**ly, **every row on
  its own** if asked, every other row **slid**. In each cell a box that **fills** so much of
  it, **rounded**, with a **soft edge** (the softer, the longer the teeth) and **lighter in
  the middle**. Pillows come in so many **kinds** between the **lightest** and the
  **darkest** tone, with **more light** or **more dark** ones; some **cells are left
  empty**. **Between the pillows** is the tone of the ground, and the **Rim** is the dark
  ring round every pillow. The grid goes on past the frame, each frame of it cut
  differently, so sliding or shrinking the picture brings new pillows in;
- **blobs** — light balls in the dark; **noise** — with a **lump size**, **octaves** and a
  **swirl**; **ripples** — from one **stone** or several, meeting;
- **formula** — `f(x, y)` of your own: x and y run from −1 to 1 across the picture's short
  side, y upward, `r` is the distance from the middle and `a` the angle, `noise(x, y)` is
  Perlin noise, `^` is a power. Only numbers, those names and the functions of `Math` are
  let through. Whatever range the formula has is stretched from paper to ink;
- **word** — set large in a bold face; a bar `|` starts a new line;
- **photo** — chosen under **Photo**, pasted with <kbd>ctrl</kbd>+<kbd>V</kbd> (a screenshot,
  an image copied in a browser) or dropped anywhere on the page; laid over the frame and cut
  to cover it, and the sheet is turned the way the photograph is. It is not part of the link;
- **even** — one tone all over, for the bending and the echo to work on.

**Where it lies** slides, enlarges and turns the picture under the lines — the same as
dragging and the wheel.

### Tones

**Inside out** swaps dark and light; **Level**, **Contrast** and **Gamma** shape the tones;
**Bands** cuts them into steps, so a line changes width at once; **Soften** blurs the whole
picture; **Rims** overdoes every edge in it — darker on its dark side, lighter on its
light one — as far as **Rims reach**.

### Echo

A second set of lines in another pen:

- **everywhere**;
- in **patches** — a **share** of the pillows (of those lying in the picture never fewer
  than one), rim and all; for the other pictures, blots of the sheet;
- in a **tone band** of the picture, **from** one tone **to** another;
- on **every n-th line**;
- in a **disc**.

**Instead of the lines there** makes the lines stop where the echo is drawn, so the sheet
changes colour; without it the echo lies beside or under them. The echo has **its own ink**,
is **as wide as the lines** by a percentage and **wider by** a share of the pitch, can be
**slid across** (50 % puts it between the lines), has **its own lean**, and can be
**turned** by a few degrees or given a slightly different **pitch** — both make the two
sets beat against each other: moiré.

### Cloth

**The picture printed on a sheet of cloth** turns it all into cloth. Every line is laid down
on the flat cloth exactly as before; then the cloth is shaped, and each stroke is carried to
wherever its place on the cloth went. The cloth is a grid of points over the picture, about
a millimetre apart, shaped in four steps.

**A landscape of simplex noise.** **Hills** gives the land a height in mm, from its lowest
valley to its highest hill (0 — no land); the land is 3D simplex noise read in mm from the
middle of the picture. Tilt the view (**Seen from**, below) to see it — from straight above,
a picture thrown down from straight above looks just as it did flat. <kbd>N</kbd> puts a
land 60 mm high under the picture and tilts the view if it was not.

*The picture thrown on it*:

- **from straight above** — every place of the picture lands right under where it was.
- **from a slanted projector** — far off, its rays parallel, standing at **the projector
  stands at** (0 over the top of the sheet, 90 the right, 180 the viewer's side) and **that
  high** over the land. Each place goes along its ray until it meets the land, so the
  picture slides away from the projector as the land rises, and stretches on slopes it
  grazes. The far sides of the hills, in its shadow, get none of the picture: the cells of
  the grid whose rays fell on both sides of a shadow (stretched more than six times) are
  torn out, and the land in the shadow is kept as a grid of its own that hides what lies
  behind it but takes no lines. Put the projector on the viewer's side, or most of what is
  seen is shadow.
- **from a projector at a point** — the same, but the rays spread from a point **that far**
  off (in % of the picture's diagonal): nearer is larger.
- **laid on, as cloth** — the picture is printed on a cloth laid over the land: it keeps
  its length, so it draws in where the land is steep, like **Crumpled**.

**Shaded by the projector**: with a projector, the shade (under **Light**) is the
projector's light — the land turned from it or grazed by it gets less of the picture and
its lines swell — instead of the lamp's.

The noise: **hill to hill** in mm; **its noise** — **smooth** rolling hills, **ridged**
mountain crests (1 − |n|, squared), **billowed** round heaps with creases between (|n|) or
**pitted**, the same upside down, craters; **octaves** of finer hills on the hills, each
**finer** by a factor (lacunarity) and **as high** by a share (gain). **Peaks** above 0
sharpens the peaks over flat valleys, below 0 rounds the tops over narrow gorges.
**Terraces** cuts the height into so many level steps, each with a **slope** taking a share
of it (0 — sheer cliffs). **Swirled** pushes the noise about by noise of its own, with
swirls a share of a hill across; **drawn out** stretches the hills into long ridges running
at an angle; **slid across** and **down** move the land under the picture; **further
through the noise** takes a slice deeper in the third dimension, so the land changes slowly,
as from frame to frame; **which land** is its own seed, apart from the picture's. **A flat
sea** floods the valleys up to a height (−100 — none), and **sinking at the edges** lowers
the land towards the edge of the picture, over a share of half its short side — an island.

**Contour lines** draws the land's level lines at so many heights, evenly between its lowest
and its highest, on the land as it is seen (hidden behind hills like everything else), in a
pen and a layer of their own.

The land is part of the cloth: everything below — folds, crumpling, bending, hanging, the
view, light and what shows — goes on working on top of it.

**Folds.** Across a set of folds the slope of the cloth swings to and fro, and the cloth is
wound out of that slope step by step — so it keeps its length: where it climbs it is drawn
in, and past 90° every fold laps over the next. **Folds** is that steepest slope; **Fold to
fold** the spacing; **Running at** the direction (0 upright); **Sharp** goes from soft waves
to pleats with flat sides; **Uneven** varies the depth and spacing, **Wandering** lets the
folds drift along their length, **Dying out** flattens them towards one end — a skirt, a
fan — and **Leaning** makes one side of every fold steeper. **Folds across** is a second set
with its own spacing, direction and sharpness.

**Crumpled and creased.** **Crumpled** crushes the cloth to so many mm: into **facets** —
little pyramids raised and sunk, the way paper crumples — **creased** winding ridges, or
**soft** lumps, a **facet size** across, with **finer crumpling** on top. **Creases** are
folds pressed flat and opened again, **still bent** by a few degrees: **random**, a
**letter** (in three and once across), or a **grid** like a map, mountain and valley by
turns. After this relief is laid on, the cloth is drawn in on itself until no stretch of it
is longer than it was flat, so a crumpled sheet shrinks where it is steep.

**Bent as a whole.** **Bowed** turns each side up by so many degrees (below 0, down),
**across** or along; **Rolled up** rolls an edge round a cylinder toward the viewer (below
0, under) — past 360° it winds into a scroll, each turn inside the last; **The edge rolled**
picks it (0 the top, 90 the right, 180 the bottom; 45 a corner) and **How much of it** how
far in the roll reaches; **Twisted** turns the sheet end to end about an axis.

**Hanging.** A coarser grid of the same cloth is let fall under its weight. **It falls**
**down the sheet** — it hangs before the viewer, a curtain or a flag — or **into the
sheet**: seen from above, onto **a table** (**The table below it**) and over what it **lies
over**: a ball, three balls, a box, a rod or a pole, of a **size** and in a **place**. It
**hangs from** the top edge, pegs on a line, two top corners, one corner, the middle, four
corners or the left edge, **Gathered** draws those together (a curtain on its rod, in
pleats); **Pushed together** holds two edges, or all of them, and pushes them in, so the
cloth buckles. **Wind** pushes against whichever way the cloth faces, **toward** a
direction on the sheet and **out of** it, in **gusts**. **Stiff** is how much of its shape
— the folds and bends above — the cloth keeps while it hangs (0 is silk). **Let hang for**
is the moment it is drawn: short, and it is caught still falling, and a flag in the wind is
never still. **Hanging grid** is how fine the falling cloth is — finer folds, slower. The
fine shape rides on the hanging one, each point keeping its place against it.

**Seen from.** **Tilted back** (seen from below its bottom edge), **turned on the sheet**,
**from the side**, in **perspective**; **fitted to the picture** or not. The zoom at the top
of the panel enlarges and moves it as it does the flat sheet.

**Crowded lines.** Where the cloth turns away from the viewer the lines crowd on the
sheet, and so does the paper between them: a hair that is clear on the flat picture can
come out a few hundredths of a millimetre wide. It is weighed as it comes out on the sheet —
where the cloth crowds it, and with the pen as wide as ever there, so its ink reaches past
the crowded outline — and closed under **Paper between, at least**. Where the cloth comes
nearer than the rest and spreads the lines, the passes of a ribbon are laid closer on the
flat picture, so they are still 85 % of a nib apart on paper.

**Light.** The tone a line swells with is darkened by **Shade** where the cloth turns from
the light, and lightened where it turns toward it, the **light** coming **from** a
direction on the sheet and so **high** above it; **Dark in the hollows** darkens wherever
the cloth lies deeper than the cloth round it. So the lines themselves draw the shape.

**What shows.** **Lines behind the folds** are left out: a depth buffer of the cloth says
which part of it is nearest the viewer at every tenth of a millimetre or so of the sheet,
and a point of a line is drawn only if it is that part. Where a fold or a roll turns the
cloth over, **the back** is the lines **printed through**, left **bare**, or in an **other
pen**. **Outlined** draws the **hem** round the cloth, and the **folds** — wherever it
turns out of sight — in a pen of its own, as a layer of its own.

**By hand.** Pick a tool — in the bar over the sheet, which is there while the picture is on
a cloth and names the tool in hand and what it does, or in **Tool on the sheet** here, or
step through them with <kbd>T</kbd> — and the mouse shapes the cloth instead of sliding the
picture:

- **fold** — drag along the cloth: a ridge, or with <kbd>shift</kbd> a valley;
- **pinch** — the cloth gathered at a point into folds round a peak, as far as the drag
  reaches;
- **bump** — raised, with <kbd>shift</kbd> dented, as far as the drag reaches;
- **pin** — holds the place clicked, and a drag moves it; the wheel over it lifts it toward
  the viewer or lets it back. A pin makes the cloth hang (and lets it fall down the sheet if
  nothing else was falling);
- **erase** — a click takes away what is under it.

Over anything made by hand the **wheel** deepens or flattens it, <kbd>shift</kbd>+wheel
widens or narrows it, a drag moves it (a fold by either end or its middle), a right-click
or <kbd>Delete</kbd> takes it away, <kbd>U</kbd> or **Undo** brings back what was before.
What was made is drawn over the sheet while a tool is in hand (or the guides are shown) —
folds blue as ridges and orange as valleys, pins violet — and is never plotted. **All of it
as deep as** scales every fold, pinch and bump at once. It all rides in the link as one
string, shown under **As it rides in the link**, and can be edited there.

The pitch, the nib and the passes are kept as they are on the flat cloth: the passes of a
ribbon are as far apart on the paper as where the cloth faces the viewer, and closer where
it turns away.

What it costs, and how it is kept quick:

- The shape of the cloth is kept apart from how it is seen. Turning it, tilting it,
  zooming, moving the light, sliding the picture under it, changing the pens or what shows
  never lets it fall again — only the settings at work in its shape do (the wind's angle
  while there is no wind changes nothing). The last few shapes are kept, so going back to
  one is instant.
- A cloth that hangs, or is crumpled, creased or shaped by hand, is made by a worker on
  another core, so the page never stops. The sheet stays as it was until the new cloth
  comes — a third of a second to half a second for the hanging scenes. While a slider or a
  tool is moving, the worker makes a coarser cloth, and the sheet shows the newest one it
  has brought. Saving the SVG or the PNG always waits for the fine one.
- The hanging and the drawing-in of a relief are put right by a few lines of WebAssembly,
  link by link in the very order the script would take — the cloth falls exactly as it
  would without them, two or three times as fast in Firefox.
- The strokes of the preview are drawn by the graphics card (WebGL2); without one, the
  canvas draws them as before. The PNG is always drawn by the canvas.

### Pens

Six pens of the drawer — rapidographs, black and red, at 0.35, 1 and 0.25 mm by default —
each a kind, a width and a colour; the buttons under the width set one of the nibs there are
(0.25, 0.35, 0.5, 1 mm). Other colours and the markers (red, silver, white) can still be
picked as kinds; no default and no scene on white paper counts on the markers. The lines,
the echo and the border pick one by number. Every pen is clipped to the margin box less half
its own nib, and, when the picture is cut to a shape, to that shape less half its nib: a
stroke stops where it leaves it, the place found by halving.

**Preview inks through one another** (on) multiplies each pen's ink over what is already on
the sheet, so red over black comes out darker, as it does on paper. On dark paper it does
nothing — the inks lie over one another.

### Paper and cut guides

A **Border** is a line, or two, round the picture, on the edge the lines are cut at — the
margin box, or the shape the picture is cut to, a ring of points every quarter of a degree
round its middle.

**Cut guide dots** are for trimming the plot on a guillotine: a dot in every corner, and
each side split evenly so that no two dots are further apart than **Most between two dots**
— lay the blade through two of them and cut. **Dots round** the **sheet** is for a plot
made on a larger piece of paper and trimmed back to size; round the **picture** cuts the
margin off and keeps the picture to its very edge. A dot is one touch of the pen that
plots first, and no margin clips it. The dots are **plotted first**, round the sheet, before
any line — a plot stopped half way still leaves the sheet marked for the cut.

## What ends up in the files

No fills and no background rectangle — everything in a file is meant to be plotted.
`stroke-width` is the nib and the caps are round, so the file previews as the finished plot
looks. **everything** is one `<g>` per pen; a layer's file or a pen's file is one group —
but the cut guides, which stand in a group of their own ahead of their pen's lines.
Every file is the same sheet — the same `width`, `height` and `viewBox` in millimetres.

The cut guides are a layer of their own in the pen that plots first: they are in
**everything** and in that one pen's file, so they are plotted once (but see the place marks
below). Every group carries an
`inkscape:label` that starts with its place in the file (`1 cut-guides-pen1-black`,
`2 pen1-black`, …), so the dots are the first thing plotted. A dot is a 0.01 mm stub pointing
into the sheet.

`plotly` puts the top left corner of what a file *draws* — not of its sheet — under the pen,
and shrinks the drawing if it must. So a file that would not reach as far as the whole sheet's
drawing does (the second pen's, a layer's) starts with **place marks**: dots in the top left
and the bottom right corner, where the first file has its own — cut guides, if there are any.
Every file of a sheet then lands in the same place, as long as each is started from the same
spot.

### Never over wet ink

Strokes come out in the order the pen should visit them, each already flipped to the end
it should be entered from, one pen at a time. With **Never over wet ink** on (it is, unless
switched off) the order first of all keeps the pen off ink it has just put down — the
neighbouring pass of a ribbon, the other grating, lines a cloth crowds together — and only
then keeps the way through the air short:

- The strokes are sorted into **coats**; no two strokes of a coat touch. A coat is drawn whole,
  nearest stroke first, before the next.
- A stroke counts as over wet ink when it comes within **Wet round a line** (2 × its width,
  1–4) of it: the damp paper round a fresh line takes ink badly too, so a stroke that only
  comes near waits as well. At 1 two lines may just touch.
- A stroke over ink younger than **Ink is wet for** (120 s) is left for later. The smallest
  coats go first, and while nothing of theirs is dry the pen works on the big ones elsewhere.
- When everything left lies on wet ink the stroke whose ink dries soonest is drawn all the
  same; the panel says how many there were. It is none or a few on most flat sheets (up to 9 %
  where there is little to draw elsewhere), up to 14 % where a cloth piles line on line.
- The passes of a ribbon are no longer one stroke back and forth, so the pen is lifted more: a
  fifth longer on the usual solid sheet, up to 3.6 times on a landscape of tiny pieces.
- The clock is each pen's own, and counts 60 mm/s; a slower plotter only dries the ink longer.

The order comes from a worker a moment after the sheet is left alone; an export waits for it.
With it off the order is greedy nearest-neighbour over the endpoints. A hop the pen stays down over is written as a line, so the path goes on. The header comment of every file carries the link that rebuilds the sheet.

**Join the strokes that meet** (on by default) makes one stroke of two of a pen and layer that
end within 0.05 mm of each other, before the order is settled: sorted into coats, one of the two
might come an hour after the other, and the pen would be lifted for nothing. Two ends at a place
are joined, the rest left, so no stroke runs twice through one spot. While the pen is kept off wet
ink a join is refused where the two would lie on one another, between long strokes, and at a
corner of strokes that are not short; and where fewer than one stroke in fifty would go, the
order is left as it was. Not a millimetre of what is drawn changes but the joints themselves.
On a cloth or a land nothing is joined while the pen keeps off wet ink: crowded together, joined
strokes would lie on it more often.

## What the sheet costs

The panel says how many strokes and metres of line the sheet is, how fat the fattest line
gets and in how many passes, how much paper is left between two lines, how often the pen
goes down and roughly how long the plot takes. A solid sheet costs what it covers: the
length of line is the inked area over the distance between two passes, whatever the pitch.
The default A3 is about 190 m and an hour; hollow ribbons, zigzags and open passes are a
quarter to a half of that.
