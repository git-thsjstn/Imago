# Imago.

An audio visualizer that grows symmetrical bodies of light from thousands of glowing strands: dust gathers into lines, lines into veils, in time with the music.

Open `index.html` in a browser, or serve this folder (`python3 -m http.server`) if you want the microphone or tab audio, which need `localhost` or https. There is no build step and nothing to install. It needs WebGL2.

## What is where

| File | Holds |
| --- | --- |
| `js/scenes.js` | The fourteen scenes, eleven strand types, palettes, silhouettes, and the table every slider is built from |
| `js/shaders.js` | The strand paths, beads, dust, long exposure, glow and final grade |
| `js/engine.js` | WebGL2 renderer |
| `js/audio.js` | Listening (spectrum, beat, tempo, note), the three built-in pieces, the harp |
| `js/main.js` | State, undo, growth, touch, transitions, autopilot, poster, film |
| `js/ui.js` | Every control |

To add a scene, add a `scene(...)` entry to `js/scenes.js`. To add a slider, add a line to `IM.DIALS` there and read the value where it is used.
