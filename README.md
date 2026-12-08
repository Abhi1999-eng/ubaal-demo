# Ubaal: a concept site by Scaleqode

Ubaal is a made-up chai brand. Scaleqode built this page as a portfolio piece: scroll, and a
pot of chai gets made on screen (water, ginger, leaves, the boil, milk, kulhad).

- No video files and no animation library. One `<canvas>` is drawn from the scroll position
  (`app.js`, function `state(p)`), plus a clock for the flame, bubbles and steam.
- Plain HTML, CSS and JavaScript, no build step. About 42 KB before fonts.
- With reduced motion switched on, the clock stops; the scroll still tells the story.
- `noindex`: it is a demo, not a shop, and should not compete with real brands in search.

Run it locally with any static server, e.g. `python3 -m http.server -d .`.

Made by [Scaleqode](https://scaleqode.com).
