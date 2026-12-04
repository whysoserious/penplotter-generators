# Pen-plotter generators

p5.js sketches that draw pictures made of lines for a pen plotter. Every
`p5jsN - name/` is one generator; one point of its canvas is one millimetre of
paper, and it exports an SVG in millimetres that goes straight to
[plotly](../plotly/) and the iDraw 2.0.

## Running

```sh
npm start            # or: node server.js
```

and open <http://127.0.0.1:8080/>. Node 18 or newer, nothing to install.

- `PORT=9000 npm start` — another port (a taken one moves to the next free one by itself)
- `HOST=0.0.0.0 npm start` — reachable from other machines on the network

The front page is a gallery of every generator with a picture it made. A
generator lives under a short address — `/p5js21-swelling-lines/`, or just
`/p5js21/` — and the old paths (`/p5js21 - swelling lines/index.html#…`) still
work, so do the links with a state after `#`.

## Covers

The picture on each gallery card is `thumbs/<slug>.webp`. To change one, open
the generator, set up a sheet you like and press **Use as cover** in the bar at
the top; the server writes the file, commit it.

To make them without a browser window:

```sh
npm run covers                 # the generators that have none yet
npm run covers:all             # all of them again
node tools/thumbs.js p5js21    # just these
```

This opens each generator in headless Firefox as `/<slug>/?cover=auto`; the page
waits until the sheet stops changing and sends it in. A generator whose opening
state is not the one to show can be given another in `gallery.json`
(`"thumb": "#scene=…"`).

## What is where

```
server.js        the server — static files, short addresses, /api/generators, /api/thumb
site/            the gallery (index.html, gallery.*), the theme every sketch wears
                 (theme.css over base.css) and the bar over it (nav.js)
gallery.json     titles and blurbs for the generators that have no README
thumbs/          the covers
tools/thumbs.js  covers in headless Firefox
tools/check.mjs  load a page headless: an expression, a screenshot, the console
p5jsN - name/    the generators: index.html, sketch.js, style.css, libraries/, README.md
```

A sketch's own `style.css` stays as it was; `site/theme.css` is loaded after it
and only changes how the controls and the table look. The gallery text for a
generator is the first paragraph of its README.
