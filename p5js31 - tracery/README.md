# Tracery

A pen-plotter generator of interlocking geometric ornament that fills any shape and never
overlaps. Lines walk between the cells of a Voronoi diagram and branch like a river. Each cell
holds one figure: a compass star, a whirl, a dartboard, a string figure, a facet or a chevron.
The shape can be the whole sheet, words, a star, a ring, stripes or checkers.

The method comes from
[Filling Arbitrary Shapes with Non-Overlapping Procedural Floral Patterns](https://www.media.mit.edu/projects/non-overlapping-floral-patterns/overview/)
by Lingdong Huang (MIT Media Lab, Future Sketches). That work draws flowers and leaves. This
generator draws geometry. The code is new.

## Start it

There is no build step. p5.js and Clipper are in `libraries/`. From the repository root, run
`npm start` and open <http://127.0.0.1:8080/p5js31-tracery/>.

## Use it

1. Select a **Scene** (<kbd>S</kbd>, <kbd>shift</kbd>+<kbd>S</kbd> back) or click **Roll the
   dice** (<kbd>D</kbd>). A scene does not change the paper, the pens, the words or the seed.
2. **Click** the sheet to put a heavy point there. It becomes a large rosette. **Drag** it to move
   it. **Shift-click** to remove the nearest one. <kbd>0</kbd> removes them all.
3. Turn the **wheel** to change the size of the cells (<kbd>+</kbd> <kbd>−</kbd> too). Turn it
   with **shift** to change the width of the lines.
4. Click **Download SVG** and plot the file with plotly. The file is ready to plot.

| Key | What it changes |
|---|---|
| <kbd>L</kbd> <kbd>C</kbd> | how the lines are drawn, their curve |
| <kbd>O</kbd> <kbd>U</kbd> <kbd>B</kbd> | rosettes, buds, blades |
| <kbd>P</kbd> <kbd>M</kbd> | the layout of the points, the shape |
| <kbd>R</kbd> <kbd>[</kbd> <kbd>]</kbd> | new seed, previous seed, next seed |
| <kbd>Z</kbd> <kbd>V</kbd>, ctrl-wheel, ctrl-drag | zoom and move the drawing |
| <kbd>X</kbd> <kbd>G</kbd> | cut guide dots, guides with the cells |

With <kbd>shift</kbd>, a key that steps through a list goes back. While you move a slider, the
figures are outlines only.

## How it works

1. **Points.** The generator puts points on the shape with Mitchell's best-candidate method. Each
   new point is the one of 14 random places that is farthest from all the others. Some points are
   *heavy*: they get more room.
2. **Cells.** A power diagram (a Voronoi diagram with weights) gives each point a cell. Clipper
   cuts the cells to the shape.
3. **Corners.** A second Voronoi diagram, of the corners, spaces the corners more evenly. Short
   edges close up. If a move folds a cell, the generator takes the move back.
4. **Lines.** A line walks from corner to corner along the edges of the cells. It always takes the
   least abrupt way. It stops at a heavy cell, or where each way on is too sharp. Then a new line
   branches off. In the end there is a forest that does not cross itself.
5. **Curves.** Each line becomes a Hobby spline, a natural cubic, a Catmull-Rom curve or a polyline
   with rounded, cut or sharp corners. On the edge of the shape a line is always straight. The
   cells take their sides from the curves.
6. **Figures.** A heavy cell gets a *rosette*. The end of any other line gets a *bud*. Each other
   cell gets a *blade*. A blade stands on the line whose far corner is the farthest.
7. **Room.** Each figure stays in its own room: the cell, less the gap, less each line near it, less
   each figure made before it. Thus two figures cannot overlap.

## Parameters

### Shape

- **Filled**: whole picture, letters, ring, star, cross, triangle, stripes or checkers. The frame
  in *Paper* cuts all of them.
- **Which side**: inside, outside or both. With *both*, each side has its own points and lines.
- **Words**: `|` starts a new line. **Weight** sets how thick the letters are.
- **Outside**: the size of the cells, lines only, or one pen for all.
- **Clear on either side of its edge** and **Draw its outline** keep the shape easy to read.

### Cells

- **Points**: *scattered*, *hexagons*, *squares*, *rings* or *spiral* (phyllotaxis).
- **Cells**: the distance between two points in mm. It can become finer toward one side or in lumps
  (scattered points only).
- **Heavy** and **Their cells larger**: how many rosettes there are, and how large.
- **Points evened**, **Corners evened**, **Short edges closed**: more rounds give more regular
  cells.

### Lines

- **Drawn as**: solid, line, double, ladder, braid, beads or none.
- **Wide**, **Left at the end**, **Thinning**: the width comes from the length of all the lines
  that hang on that place, as in a river. *Thinning* 0 gives one width everywhere.
- **Sharpest turn**: a low value gives smooth lines and more trees.
- **Rather left or right**: winding lines, as in brain coral.
- **Start at**, **Branch from**: *the newest line* gives long lines. *The oldest line* gives bushes.

### Figures

- **Rosettes**, **Buds**, **Blades**, **The rest**: one figure for each, or *mixed*.
- **Blades cut to**: the whole cell, a kite or a triangle.
- **Lines apart**: the distance at half dark. It is smaller where the sheet is darker.
- **Filled black**: how many facets, compasses, kites and dartboards are solid.
- **Light from**: the side of a facet away from the light is the dark side.
- **Passes drawn in one go**: the longest solid run without a lift, 2 m by default. A rapidograph
  fades if it stays down too long.

*Paper*, *Pens* and *Output* are the same as in the other generators: A0–A6, B0–B6 or a custom size
in mm or cm, six pen slots, cut guide dots that plot first, joined strokes, and an order that keeps
the pen off wet ink. By default the lines and blades are black and the rosettes and buds are red,
all at 0.35 mm.

## Time

The default A3 sheet has about 5 000 strokes and 120 m of line. It takes a little more than one hour
to plot. The page makes it in about half a second. An A3 sheet with 7 mm cells (1 900 figures)
takes 2 to 4 seconds.
