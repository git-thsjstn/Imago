package app.imago.wallpaper;

import android.app.WallpaperColors;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Rect;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLSurface;
import android.os.Build;
import android.os.PowerManager;
import android.service.wallpaper.WallpaperService;
import android.util.Log;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

import java.util.ArrayDeque;
import java.util.List;

/** The live wallpaper, for the Home screen, the lock screen or both. */
public final class ImagoWallpaper extends WallpaperService {
    @Override
    public Engine onCreateEngine() { return new Live(); }

    private final class Live extends Engine implements SharedPreferences.OnSharedPreferenceChangeListener {
        private Painter painter;
        private SharedPreferences prefs;
        private boolean slept = true;
        private final BroadcastReceiver screen = new BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent i) { slept = true; }
        };

        @Override
        public void onCreate(SurfaceHolder holder) {
            super.onCreate(holder);
            prefs = Settings.of(ImagoWallpaper.this);
            prefs.registerOnSharedPreferenceChangeListener(this);
            registerReceiver(screen, new IntentFilter(Intent.ACTION_SCREEN_OFF));
            setTouchEventsEnabled(true);
            painter = new Painter(getApplicationContext(), isPreview());
            painter.start();
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int w, int h) {
            super.onSurfaceChanged(holder, format, w, h);
            painter.surface(holder, w, h);
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            painter.surface(null, 0, 0);
            super.onSurfaceDestroyed(holder);
        }

        @Override
        public void onVisibilityChanged(boolean visible) {
            painter.visible(visible, slept);
            if (visible) slept = false;
        }

        @Override
        public void onOffsetsChanged(float x, float y, float xStep, float yStep, int xPixels, int yPixels) { painter.turn((x - .5f) * -.7f); }

        @Override
        public void onTouchEvent(MotionEvent e) {
            int a = e.getActionMasked();
            if (a == MotionEvent.ACTION_DOWN) painter.touch(0, e.getX(), e.getY());
            else if (a == MotionEvent.ACTION_MOVE) painter.touch(1, e.getX(), e.getY());
            else if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) painter.touch(2, e.getX(), e.getY());
        }

        @Override
        public void onSharedPreferenceChanged(SharedPreferences p, String key) {
            if (Settings.AT.equals(key) || Settings.FAULT.equals(key)) return;
            painter.reload();
            if (Build.VERSION.SDK_INT >= 27 && (Settings.SCENES.equals(key) || Settings.OWN.equals(key))) notifyColorsChanged();
        }

        /** The phone's own colours follow the first chosen scene. */
        @Override
        public WallpaperColors onComputeColors() {
            if (Build.VERSION.SDK_INT < 27) return null;
            try {
                Look k = Settings.looks(ImagoWallpaper.this).get(0);
                float[] c = new float[3];
                Color[] out = new Color[2];
                for (int i = 0; i < 2; i++) { k.colour(i == 0 ? .45f : .2f, k.d[Look.HUE], c); out[i] = Color.valueOf(c[0], c[1], c[2]); }
                return new WallpaperColors(out[0], out[1], Color.valueOf(.02f, .016f, .012f));
            } catch (Exception e) { return null; }
        }

        @Override
        public void onDestroy() {
            unregisterReceiver(screen);
            prefs.unregisterOnSharedPreferenceChangeListener(this);
            painter.quit();
            super.onDestroy();
        }
    }

    /** Draws on a thread of its own, and only while the wallpaper can be seen. */
    static final class Painter extends Thread {
        private final Context context;
        private final boolean preview;
        private final Object lock = new Object();
        private final ArrayDeque<float[]> touches = new ArrayDeque<>();
        private SurfaceHolder holder;
        private int width, height;
        private boolean begun, seen, quit, surfaceNew, letGo, reload = true, woke, wokeWhole;
        private float yaw;

        private EGLDisplay display = EGL14.EGL_NO_DISPLAY;
        private EGLContext gl = EGL14.EGL_NO_CONTEXT;
        private EGLSurface surface = EGL14.EGL_NO_SURFACE;
        private EGLConfig config;
        private Renderer renderer;
        private final Motion motion = new Motion();
        private Ear ear;
        private List<Look> looks;
        private Settings.Values set;
        private float scale = 1, load;
        private int slow, faults;
        private long changed;

        Painter(Context c, boolean preview) { super("imago"); context = c; this.preview = preview; }

        void surface(SurfaceHolder h, int w, int hh) {
            synchronized (lock) {
                holder = h;
                width = w;
                height = hh;
                surfaceNew = h != null;
                if (h == null) letGo = true;
                lock.notifyAll();
                long end = System.currentTimeMillis() + 1500;    // the surface is gone when this returns
                while (h == null && letGo && isAlive() && System.currentTimeMillis() < end) try { lock.wait(100); } catch (InterruptedException e) { return; }
            }
        }

        void visible(boolean v, boolean whole) { synchronized (lock) { if (v && !seen) { woke = true; wokeWhole = whole; } seen = v; lock.notifyAll(); } }

        void turn(float y) { synchronized (lock) { yaw = y; } }

        void touch(int what, float x, float y) { synchronized (lock) { if (touches.size() < 32) touches.add(new float[]{what, x, y}); } }

        void reload() { synchronized (lock) { reload = true; } }

        void quit() { synchronized (lock) { quit = true; lock.notifyAll(); } try { join(1500); } catch (InterruptedException ignored) { } }

        @Override
        public void run() {
            long last = 0;
            try {
                while (true) {
                    SurfaceHolder h;
                    int w, hh;
                    boolean fresh, re, wake, whole;
                    synchronized (lock) {
                        while (!quit && !letGo && !(seen && holder != null)) { deaf(); last = 0; lock.wait(); }
                        if (quit) break;
                        if (letGo) { dropSurface(); letGo = false; lock.notifyAll(); continue; }
                        h = holder; w = width; hh = height;
                        fresh = surfaceNew; surfaceNew = false;
                        re = reload; reload = false;
                        wake = woke; woke = false; whole = wokeWhole;
                        motion.turn(yaw);
                    }
                    long start = System.nanoTime();
                    try {
                        if (re || set == null) settings();
                        if (wake) wake(whole);
                        if (!bind(h, fresh)) { nap(200); continue; }
                        synchronized (lock) { for (float[] t; (t = touches.poll()) != null; ) motion.touch((int) t[0], t[1], t[2]); }
                        float dt = last == 0 ? .016f : Look.clamp((start - last) / 1e9f, .001f, .25f);
                        last = start;
                        draw(w, hh, dt);
                        if (!EGL14.eglSwapBuffers(display, surface)) { int e = EGL14.eglGetError(); dropSurface(); if (e == EGL14.EGL_CONTEXT_LOST) dropContext(); synchronized (lock) { surfaceNew = true; } }
                        faults = 0;
                    } catch (RuntimeException | org.json.JSONException | java.io.IOException e) {
                        Log.e("Imago", "frame", e);
                        if (++faults >= 3) { still(h, e); break; }
                        dropSurface();
                        dropContext();
                        nap(300);
                        continue;
                    }
                    long gap = 1000000000L / (set.saver ? 20 : set.fps), used = System.nanoTime() - start;
                    pace(used / 1e6f, gap / 1e6f);
                    if (gap - used > 1000000) nap((gap - used) / 1000000);
                    if (set.change > 0 && motion.count() == 1 && System.currentTimeMillis() - changed > set.change * 60000L) next();
                }
            } catch (InterruptedException ignored) {
            } finally {
                deaf();
                dropSurface();
                dropContext();
                synchronized (lock) { quit = true; letGo = false; lock.notifyAll(); }
            }
        }

        private void nap(long ms) { try { Thread.sleep(ms); } catch (InterruptedException ignored) { } }

        private void settings() throws org.json.JSONException, java.io.IOException {
            String was = motion.look == null ? "" : motion.look.id;
            if (looks != null && renderer != null) for (Look k : looks) renderer.dropPalette(k);
            set = Settings.values(context);
            PowerManager pm = context.getSystemService(PowerManager.class);
            set.saver = pm != null && pm.isPowerSaveMode();
            looks = Settings.looks(context);
            motion.size = set.size;
            motion.lift = set.lift;
            motion.speed = set.speed;
            motion.ripples = set.touch;
            motion.f.strands = set.strands;
            motion.f.seg = set.seg;
            motion.f.beads = set.beads;
            scale = 1;
            Look k = looks.get(Math.floorMod(Settings.of(context).getInt(Settings.AT, 0), looks.size()));
            motion.show(k, !was.isEmpty() && !was.equals(k.id));
            changed = System.currentTimeMillis();
            if (!set.music) deaf();
        }

        private void next() {
            if (looks.size() < 2) { changed = System.currentTimeMillis(); return; }
            int at = Math.floorMod(Settings.of(context).getInt(Settings.AT, 0) + 1, looks.size());
            Settings.of(context).edit().putInt(Settings.AT, at).apply();
            motion.show(looks.get(at), true);
            changed = System.currentTimeMillis();
        }

        private void wake(boolean whole) {
            PowerManager pm = context.getSystemService(PowerManager.class);
            set.saver = pm != null && pm.isPowerSaveMode();
            int at = Settings.of(context).getInt(Settings.AT, 0);
            if (whole && begun && set.change == 0 && looks.size() > 1 && !preview) Settings.of(context).edit().putInt(Settings.AT, at = Math.floorMod(at + 1, looks.size())).apply();
            motion.show(looks.get(Math.floorMod(at, looks.size())), false);
            motion.wake(whole);
            begun = true;      // the first scene is the one that the preview showed
        }

        private void draw(int w, int h, float dt) throws org.json.JSONException, java.io.IOException {
            if (renderer == null) renderer = new Renderer(Settings.book(context));
            float px = set.saver ? 400000 : set.pixels, k = Math.min(1, (float) Math.sqrt(px / ((float) w * h))) * scale;
            renderer.size(Math.round(w * k), Math.round(h * k));
            motion.view(w, h, renderer.width());
            if (set.music && ear == null) ear = Ear.open(context);
            int rows = motion.step(dt, ear);
            for (int i = 0; i < rows; i++) renderer.push(motion.spec);
            renderer.frame(motion.layers(), motion.count(), motion.graded(), motion.f, set.bright, 0, w, h);
        }

        /** If the phone cannot keep up, draw fewer pixels. */
        private void pace(float ms, float want) {
            load += (ms - load) * .06f;
            slow = load > want * .95f ? slow + 1 : 0;
            if (slow > 40 && scale > .45f) { scale *= .84f; slow = 0; load = want * .7f; }
        }

        private void deaf() { if (ear != null) { ear.close(); ear = null; } }

        private boolean bind(SurfaceHolder h, boolean fresh) {
            if (gl == EGL14.EGL_NO_CONTEXT) {
                display = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
                int[] v = new int[2];
                if (!EGL14.eglInitialize(display, v, 0, v, 1)) throw new RuntimeException("no EGL");
                EGLConfig[] c = new EGLConfig[1];
                int[] n = new int[1];
                int[] want = {EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_SURFACE_TYPE, EGL14.EGL_WINDOW_BIT, EGL14.EGL_RENDERABLE_TYPE, 0x40, EGL14.EGL_NONE};
                if (!EGL14.eglChooseConfig(display, want, 0, c, 0, 1, n, 0) || n[0] == 0) throw new RuntimeException("no OpenGL ES 3");
                config = c[0];
                gl = EGL14.eglCreateContext(display, config, EGL14.EGL_NO_CONTEXT, new int[]{EGL14.EGL_CONTEXT_CLIENT_VERSION, 3, EGL14.EGL_NONE}, 0);
                if (gl == EGL14.EGL_NO_CONTEXT) throw new RuntimeException("no OpenGL ES 3");
                renderer = null;
                if (looks != null) for (Look k : looks) k.palTex = 0;
                if (motion.look != null) motion.look.palTex = 0;
                if (motion.before != null) motion.before.palTex = 0;
                fresh = true;
            }
            if (fresh || surface == EGL14.EGL_NO_SURFACE) {
                dropSurface();
                if (!h.getSurface().isValid()) return false;
                surface = EGL14.eglCreateWindowSurface(display, config, h.getSurface(), new int[]{EGL14.EGL_NONE}, 0);
                if (surface == EGL14.EGL_NO_SURFACE) return false;
            }
            if (!EGL14.eglMakeCurrent(display, surface, surface, gl)) { dropSurface(); return false; }
            return true;
        }

        private void dropSurface() {
            if (surface == EGL14.EGL_NO_SURFACE) return;
            EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
            EGL14.eglDestroySurface(display, surface);
            surface = EGL14.EGL_NO_SURFACE;
        }

        private void dropContext() {
            if (gl == EGL14.EGL_NO_CONTEXT) return;
            EGL14.eglDestroyContext(display, gl);
            gl = EGL14.EGL_NO_CONTEXT;
            renderer = null;
        }

        /** This phone cannot draw it: show the scene as a picture, and tell the settings page why. */
        private void still(SurfaceHolder h, Exception why) {
            dropSurface();
            dropContext();
            Settings.of(context).edit().putString(Settings.FAULT, String.valueOf(why.getMessage())).apply();
            Bitmap b = Settings.picture(context, motion.look == null ? "chrysalis" : motion.look.id);
            try {
                Canvas c = h.lockCanvas();
                if (c == null) return;
                c.drawColor(Color.BLACK);
                if (b != null) { int w = c.getWidth(), hh = w * b.getHeight() / b.getWidth(), y = (c.getHeight() - hh) / 2; c.drawBitmap(b, null, new Rect(0, y, w, y + hh), null); }
                h.unlockCanvasAndPost(c);
            } catch (RuntimeException ignored) { }
        }
    }
}
