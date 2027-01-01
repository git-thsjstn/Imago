<img src="brand/icon-1024.png" width="120" alt="The Imago mark: a chrysalis of nested strands around one point of light">

# Imago.

An audio visualizer that grows symmetrical bodies of light from thousands of glowing strands: dust gathers into lines, lines into veils, in time with the music.

**Use it:** [in your browser](https://git-thsjstn.github.io/Imago/), or [download the Android app](https://github.com/git-thsjstn/Imago/raw/main/imago.apk) (Android 8 or later).

To run it yourself, open `index.html` in a browser, or serve this folder (`python3 -m http.server`) if you want the microphone or tab audio, which need `localhost` or https. There is no build step and nothing to install. It needs WebGL2.

## What is where

| File | Holds |
| --- | --- |
| `js/scenes.js` | The fourteen scenes, eleven strand types, palettes, silhouettes, and the table every slider is built from |
| `js/shaders.js` | The strand paths, beads, dust, long exposure, glow and final grade |
| `js/engine.js` | WebGL2 renderer |
| `js/audio.js` | Listening (spectrum, beat, tempo, note), the three built-in pieces, the harp |
| `js/main.js` | State, undo, growth, touch, transitions, autopilot, poster, film |
| `js/ui.js` | Every control |
| `imago.apk`, `android-wallpaper/` | The Android app, with the visualizer and a live wallpaper, and its code |
| `icons/`, `manifest.webmanifest` | Browser tab, home screen and app icons |
| `brand/` | The logo: `logo.svg` for dark backgrounds, `logo-on-light.svg` for light ones, `mark.svg` alone, PNGs, and `link-preview.jpg`, the picture shown when the address is shared |

Add a scene's id to the address to open on it: `#mask`, `#regalia`, `#medusa`. `android-widget/` is the code of the Android home screen widget, which runs inside the Claude app, and `widget/` holds the picture of each scene that it shows.

To add a scene, add a `scene(...)` entry to `js/scenes.js`. To add a slider, add a line to `IM.DIALS` there and read the value where it is used.
