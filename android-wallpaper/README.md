# Imago for Android

The whole Imago visualizer as an app, with a live wallpaper, for Android 8 and later. The page is inside the app, so it works offline; it has no internet permission. The wallpaper draws the same scenes on the phone's own graphics chip with the same shaders: the form moves, grows from dust each time the phone wakes, and ripples when touched.

## Install

[Download imago.apk](https://github.com/git-thsjstn/Imago/raw/main/imago.apk) on your phone and open it. Android may ask you to allow installs from your browser, and may warn you that the app is not from the Play Store. You get two icons: **Imago** is the visualizer, **Imago wallpaper** has the wallpaper and its settings. In the visualizer, Style, Keep, Use as my live wallpaper puts the look that you are working on behind your apps.

Version 1.1. SHA-256 of the file: `462b46ca4adbb9f1b303a058dcd9743f4cf8e2ad3dbe88925146429b7479a322`

`imago-wallpaper.apk` is version 1.0, with the wallpaper alone. Version 1.1 installs over it and keeps its settings.

## Build

`build.sh` makes `build/imago.apk`, signed with a key of your own, so uninstall the downloaded one before you install that. It needs a JDK, node, and Google's command line tools (`ANDROID_HOME` with `platforms;android-35` and `build-tools;35.0.0`). There is no Gradle project and there are no libraries.

| File | Holds |
| --- | --- |
| `tools/export.mjs` | Writes `assets/imago.json` (scenes, shaders, silhouettes for the wallpaper) and `assets/web` (the visualizer) out of the web app. `build.sh` runs it |
| `VisualizerActivity.java` | The visualizer: its page, files, microphone, saving to the gallery, and handing a look to the wallpaper |
| `Renderer.java` | `js/engine.js` for OpenGL ES 3 |
| `Motion.java` | Time, growth, touch, and what sound does to the form |
| `Look.java` | One scene, and the look codes that the web app copies |
| `ImagoWallpaper.java` | The wallpaper service and its drawing thread, which stops whenever the wallpaper cannot be seen |
| `Ear.java` | Levels of the music that is playing. Only with permission; nothing is recorded, and the app has no internet permission |
| `SettingsActivity.java` | The wallpaper's settings page |

`assets/italiana.ttf` and `fonts/` are Italiana by Santiago Orozco and Instrument Sans by Rodrigo Fuenzalida and Jordan Egstad, both under the SIL Open Font License 1.1 (https://openfontlicense.org).
