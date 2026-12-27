# Dithered orbs

A pen-plotter generator of a table of balls, shaded by dithering and broken by glitches. Each
ball has a pattern: blue noise, halftone, grid, worms, scales, circuit and 26 more. Damage grows
along each ball and along the table. The generator plots the pixels in as few strokes as it can.

## Start it

There is no build step. p5.js is in `libraries/`. From the repository root, run `npm start` and
open <http://127.0.0.1:8080/p5js32-dithered-orbs/>.

## Use it

1. Set **Columns** and **Rows** in *Table*.
2. Select a **Scene** (<kbd>S</kbd>, <kbd>shift</kbd>+<kbd>S</kbd> back) or click **Roll the
   dice** (<kbd>D</kbd>). A scene does not change the paper, the pens, the pixel or the seed.
3. **Click** a ball to give it the next pattern. **Shift-click** goes back.
4. **Drag** across to turn the light. Drag up or down to move the horizon.
5. Turn the **wheel** to change the size of the pattern. Turn it with **shift** to change the
   damage.
6. Click **Download SVG** and plot the file with plotly. The file is ready to plot.

| Key | What it changes |
|---|---|
| <kbd>C</kbd> <kbd>W</kbd> | one more column, one more row (with <kbd>shift</kbd> one less) |
| <kbd>P</kbd> <kbd>O</kbd> <kbd>0</kbd> | the pattern, how patterns are dealt, no patterns by hand |
| <kbd>L</kbd> <kbd>I</kbd> | the shade, ink on the light or on the shadow |
| <kbd>T</kbd> <kbd>B</kbd> <kbd>+</kbd> <kbd>−</kbd> | where the damage grows (table, ball), how much |
| <kbd>R</kbd> <kbd>[</kbd> <kbd>]</kbd> | new seed, previous seed, next seed |
| <kbd>Z</kbd> <kbd>V</kbd>, ctrl-wheel, ctrl-drag | zoom and move the drawing |
| <kbd>X</kbd> <kbd>G</kbd> | cut guide dots, guides with the name of each pattern |

## Few strokes

A pen lift takes about 0.3 s. In that time the pen can draw 18 mm of line. Thus the number of
lifts sets the plot time. The generator does four things to keep that number low:

1. **It joins pixels.** Two pixels that touch, by a side or by a corner, need no lift. The
   generator looks for the fewest paths that go through each pixel once (a *path cover*). It takes
   the longest runs first. Then it cuts and joins the ends of paths again where that saves a stroke.
2. **It wastes no ink.** The dots of the blue-noise mask do not touch while there is room.
   The thresholds of each pattern are ranked over the ball. Thus a tone of 30 % is 30 % of the
   pixels for each pattern.
3. **It moves small marks.** A mark smaller than **Smallest mark** goes to the nearest ink. The
   tone stays the same, but there is one stroke less.
4. **It draws stairs as slants.** The plotter slows down at each corner.

The default A3 sheet has 254 000 pixels of ink:

| Method | Strokes | Time |
|---|---|---|
| one dot for each pixel | 254 000 | about 21 h |
| fewest strokes, marks of 1 pixel | 9 600 | 1 h 12 min |
| fewest strokes, marks of 4 pixels (default) | 7 600 | 1 h 5 min |

*The sheet* shows these numbers for each drawing. *Morse*, *bricks*, *grid* and *barcode* need the
fewest strokes. *Bayer*, *stipple* and *floyd* need three to five times as many.

## Parameters

### Table

- **Columns**, **Rows**, **Between**: the balls are as large as the places permit.
- **Spread over the whole picture**: if it is off, the gaps are equal and the table is in the
  middle.
- **Some smaller**, **Every other row half a place along**, **Balls in the second pen**.

### Shade

- **Shade**: *horizon*, *lit ball*, *crescent*, *hollow*, *core* or *even*.
- **What is inked**: *the light* looks like white ink on black paper. *The shadow* looks like a
  usual drawing on white paper.
- **Half-tones, wide**: a low value gives a hard edge. A high value gives more pattern.
- **Horizon moves along the table** and **Light turns**: the balls change step by step, as the
  phases of a moon.

### Pattern

- **Dealt**: *in order* (one pattern for each ball), *shuffled*, *one*, *a row each* or
  *a column each*.
- **Bent round the ball**: 0 is flat.
- **Dissolved in noise**: the edges of the pattern become grains. 0 gives fewer strokes.

### Damage

- **Damage** sets all of it together.
- **Along the table**: *ball by ball*, *left to right*, *top to bottom*, *from the middle out*,
  *by the seed* or *the same everywhere*. **How much of it comes that way** 100 keeps the first
  ball whole.
- **On a ball**: toward an angle, toward the edge, toward the middle or in lumps.
- **Strips slipped**: strips move sideways or down, also past the edge of the ball.
- **Blocks**: copied from elsewhere, coarse, stuck (one column drawn out into lines), inside out.
- **Flaked off**, **Dirt**, **Scratches**: wear.
- **Broken pieces in that pen**: this part of the damage goes to the red pen.

### Pixels and strokes

- **Pixel**: use a value just under the nib, 0.31 mm for a 0.35 mm pen. One pass then inks one
  pixel. A wider pixel looks coarser and takes several passes.
- **Plotted as**: *rows* and *a dot a pixel* are there to compare.
- **Wide black in a wide pen**: a 1 mm pen fills the large black areas and the thin pen does the
  rest. On the default sheet the line is 60 m and not 79 m, but you must change the pen.
- **Longest stroke**: 2 m by default. A rapidograph fades if it stays down too long.

*Paper*, *Pens*, *Zoom* and *Output* are the same as in the other generators: A0–A6, B0–B6 or a
custom size in mm or cm, six pen slots, cut guide dots that plot first, and an order that keeps
the pen off wet ink. By default the balls are black and a part of the damage is red, all at
0.35 mm.

## Time

The page makes an A3 sheet in less than one second. An A0 sheet with 48 balls takes about 8
seconds and has about 105 000 strokes.
