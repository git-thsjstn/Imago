# Imago live wallpaper

A live wallpaper for Android 8 and later. It draws Imago's scenes on the phone's own graphics chip with the web app's shaders, so the form moves, grows from dust each time the phone wakes, and ripples when touched.

`build.sh` makes `build/imago-wallpaper.apk`. It needs a JDK, node, and Google's command line tools (`ANDROID_HOME` with `platforms;android-35` and `build-tools;35.0.0`). There is no Gradle project and there are no libraries.

| File | Holds |
| --- | --- |
| `tools/export.mjs` | Writes `assets/imago.json` (scenes, shaders, silhouettes) out of the web app's `js/` folder. Run it after changing a scene; `build.sh` does |
| `Renderer.java` | `js/engine.js` for OpenGL ES 3 |
| `Motion.java` | Time, growth, touch, and what sound does to the form |
| `Look.java` | One scene, and the look codes that the web app copies |
| `ImagoWallpaper.java` | The wallpaper service and its drawing thread, which stops whenever the wallpaper cannot be seen |
| `Ear.java` | Levels of the music that is playing. Only with permission; nothing is recorded, and the app has no internet permission |
| `SettingsActivity.java` | The settings page |

`assets/italiana.ttf` is Italiana by Santiago Orozco, under the SIL Open Font License 1.1 (https://openfontlicense.org).
