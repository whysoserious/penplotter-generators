# Datamosh

A pen-plotter generator of broken pictures. It takes your photo and breaks it as a damaged video
file does: the picture loses its key frame and the motion pushes the wrong pixels. It also has
sorted pixels, coarse pixels, serrated edges, torn strips and lost bytes. It draws with a black
pen and a red pen.

## Start it

There is no build step. p5.js is in `libraries/`. From the repository root, run `npm start` and
open <http://127.0.0.1:8080/p5js33-datamosh/>.

## Use it

1. Paste a photo (<kbd>ctrl</kbd>+<kbd>V</kbd>), drop it on the page, or click **Load a photo**.
2. Select a **Scene** (<kbd>S</kbd>, <kbd>shift</kbd>+<kbd>S</kbd> back) or click **Roll the
   dice** (<kbd>D</kbd>). Your photo and its position stay the same.
3. **Drag** on the sheet to push the pixels by hand. Press <kbd>backspace</kbd> to remove the last
   push.
4. Turn the **wheel** to play more frames or fewer. Turn it with **shift** to change all the
   damage.
5. Click **Download SVG** and plot the file with plotly. The file is ready to plot.

The photo stays in your browser. A reload keeps it, but the link does not contain it. Without a
photo, the generator uses its own pictures: a bust, an eye, a rose, a test card, a word and more.

| Key | What it changes |
|---|---|
| <kbd>I</kbd> <kbd>N</kbd> | the picture, negative |
| <kbd>M</kbd> <kbd>W</kbd> | the motion, the place of the damage |
| <kbd>C</kbd> <kbd>P</kbd> | what the red pen draws, the pattern |
| <kbd>+</kbd> <kbd>−</kbd> <kbd>0</kbd> | more damage, less damage, no pushes by hand |
| <kbd>R</kbd> <kbd>[</kbd> <kbd>]</kbd> | new seed, previous seed, next seed |
| <kbd>Z</kbd> <kbd>V</kbd>, ctrl-wheel, ctrl-drag | zoom and move the picture |
| <kbd>X</kbd> <kbd>G</kbd> | cut guide dots, guides with the motion of each block |

## How it works

A video codec keeps a full picture only at times. Between these pictures it keeps the motion of
each block. If the full picture is lost, the motion moves the pixels that are there. The
generator does the same:

1. It cuts the picture into blocks and gives a motion to each block.
2. In each frame, a block takes the pixels that are one step back along its motion.
3. The other types of damage follow in this order: pushes by hand, lost bytes, blocks, lines,
   sorted pixels, coarse pixels.
4. The result is one tone for the black pen and one tone for the red pen.
5. A pattern cuts the tones into pixels. The two pens do not ink the same pixel.
6. The pen draws pixels that touch in one stroke. The generator looks for the fewest strokes, as
   in p5js32.

## Parameters

### Picture

- **Laid**: *cover* fills the frame. *Whole* does not cut the photo.
- **Stretch the tones from paper to black**: uses the full range of tones and makes a dark photo
  lighter.
- **Detail**: makes faces and folds easier to see. **Soften** removes noise.
- **Second picture**: gives its motion, its edges, the blocks that come back whole, or the red
  tone. To load it, drop two photos at the same time, or hold <kbd>shift</kbd> when you paste or
  drop.

### Where it breaks

- **Damage** sets all the damage together.
- **Where**: *in lumps*, *in bands*, *toward an angle*, *from the middle out*, *in the shadows*,
  *in the lights*, *on the edges of things* or *everywhere*.
- **How much of it comes that way**: at 100, some places stay whole.

### Datamosh

- **Frames** and **Speed**: how far the blocks go.
- **Motion**: *flow*, *drift*, *fall*, *zoom*, *swirl*, *wave*, *apart* or *second picture*. The
  last one looks for each block of the first picture in the second picture, as a codec does.
- **Block** and **Cut in four**: the size of the blocks.
- **Come back whole**: some blocks show the picture again (or the second picture).
- **Edges left in their place**: the edges of the picture stay visible below the motion.

### Glitches

- **Broken data**: lost bytes (all blocks that follow move along), copied blocks, stuck columns,
  inverted blocks and coarse blocks.
- **Broken signal**: strips that slip, teeth (*comb*, *saw* or *steps*), lines that waver and
  lost lines.
- **Sorted pixels**: puts the tones along a line in order. **On through other tones** gives
  longer streaks.
- **Coarse pixels**: large pixels, or smaller pixels where the picture has detail. **Tones left**
  in *Picture* makes them easier to see.

### Red

- **ghost**: the picture again, moved to the side.
- **reds of the picture**: the red parts of the photo.
- **mid-tones**: black draws the shadows and red draws the mid-tones.
- **second picture**: the second picture in red.
- **Broken pieces in red**: a part of the damage goes to the red pen.

### Pattern

There are 34 patterns. *Worms* and *scanlines* need the fewest strokes. *Floyd* and *stipple* show
the most detail, but they need two to four times as many strokes. *Text* writes the picture with
letters.

- **Where the picture has moved** and **In red**: a different pattern for these parts.
- **Blocks with one of their own**: some blocks get a different pattern.
- **The pattern moves with the blocks**: the lines of the pattern break at the edges of the blocks.

*Pixels and strokes*, *Pens*, *Paper* and *Output* are the same as in p5js32: A0–A6, B0–B6 or a
custom size in mm or cm, six pen slots, cut guide dots that plot first, and an order that keeps
the pen off wet ink. The default pens are 0.35 mm.

## Time

The page makes an A3 sheet in approximately half a second. An A0 sheet takes 15 seconds. The plot
time of an A3 sheet is approximately 1 hour for the bust, and 2 to 3 hours for a photo that fills
the sheet.
