package app.imago.wallpaper;

/** Time, growth, touch and sound: turns them into the numbers that a frame is drawn from. */
final class Motion {
    /** Fills `mag` with the strength of each frequency (0 to about 128) and returns the width of one step in Hz, or 0 if there is nothing to hear. */
    interface Ear { float hear(float[] mag); }

    final Renderer.Frame f = new Renderer.Frame();
    final float[] spec = new float[Renderer.BINS];
    Look look, before;
    float speed = 1, size = 1, lift = 0;        // from the settings
    boolean ripples = true;
    float mix = 1;                              // 0 to 1 while one scene turns into the next

    private final Renderer.Layer[] layers = {new Renderer.Layer(), new Renderer.Layer()};
    private float form = .1f, formBefore, live, peak = .4f, shortLoud, longLoud, brief, onsetMean, onsetVar, quiet, yawTo, viewW = 1, viewH = 1, bufW = 1;
    private double t, flow, comet, bead, spin, auto, dust, cycle, rows, since = 9;
    private final float[] mag = new float[512], prev = new float[Renderer.BINS], row = new float[Renderer.BINS];
    private final float[][] waves = new float[3][4];     // x, y, radius, strength
    private float px, py, pk;
    private boolean down;
    private int due;

    void view(int w, int h, int buffer) { viewW = w; viewH = h; bufW = buffer; }

    void show(Look k, boolean fade) {
        if (k == look) return;
        if (fade && look != null) { before = look; formBefore = form; mix = 0; form = Math.min(form, .35f); }
        else { before = null; mix = 1; }
        look = k;
    }

    /** The screen came on: start again from dust. `whole` is false when an app was only closed. */
    void wake(boolean whole) {
        form = Math.min(form, whole ? .06f : .55f);
        brief = whole ? .9f : 0;
        t %= 600; flow %= 400; comet %= 400; bead %= 100; dust %= 100; cycle %= 100;
        spin %= 2 * Math.PI * 100;
        auto %= 2 * Math.PI * 10;
        down = false;
    }

    void turn(float yaw) { yawTo = yaw; }

    /** x and y in pixels of the screen, from the top left. */
    void touch(int what, float x, float y) {
        if (!ripples || look == null) return;
        float u = unit(look) * look.d[Look.ZOOM], cx = viewW * (.5f + f.ox / 2), cy = viewH * (.5f - f.oy / 2);
        px = (x - cx) / u - look.d[Look.POSX] / look.d[Look.ZOOM];
        py = (cy - y) / u - look.d[Look.POSY] / look.d[Look.ZOOM];
        if (what == 0) { down = true; wave(px, py, .8f); }
        if (what == 2) down = false;
    }

    private void wave(float x, float y, float s) {
        float[] last = waves[2];
        waves[2] = waves[1];
        waves[1] = waves[0];
        waves[0] = last;
        last[0] = x; last[1] = y; last[2] = 0; last[3] = s;
    }

    private float unit(Look k) { return Math.min(viewH / 2 / 1.17f, viewW / 2 / (k.fit * 1.03f)) * size; }

    /** Moves everything on by dt seconds. Returns how many rows of sound to push to the renderer first. */
    int step(float dt, Ear ear) {
        if (look == null) return 0;
        float slow = Math.min(dt, .05f) * speed;
        listen(dt, ear);
        float[] D = look.d, b = f.band;
        float e = 1 + b[6] * .9f * live;
        t += slow;
        flow += slow * D[Look.FLOW] * e;
        comet += slow * D[Look.COMETRATE] * (.6f + b[6]);
        bead += slow * D[Look.BEADFLOW] * .22f * (.6f + b[3] * 1.4f);
        spin += slow * (.35f + b[6] * .9f * D[Look.REACT]);
        auto += slow * D[Look.SPIN] * .8f;
        dust += slow * D[Look.DRIFT] * .12f;
        cycle += slow * .12f;

        float to = live > .5f ? Look.clamp(.72f + (shortLoud - .07f) / .8f, .72f, 1) : .94f;
        form = Look.clamp(form + Look.clamp(to - form, -dt / 6, dt / (form < .7f ? 2.6f : 5)), 0, 1);
        if (mix < 1) { mix = Math.min(1, mix + dt / 1.8f); if (mix >= 1) { before = null; } }
        if (brief > 0) { brief -= dt; if (brief <= 0) wave(0, look.anchor, .7f); }

        for (int i = 0; i < 3; i++) {
            float[] w = waves[i];
            w[2] += dt * 1.35f;
            w[3] *= (float) Math.exp(-dt * 1.5);
            if (w[3] < .02f) w[3] = 0;
            System.arraycopy(w, 0, f.shock, i * 4, 4);
        }
        pk += ((down ? 1 : 0) - pk) * Math.min(1, dt * (down ? 7 : 4));
        java.util.Arrays.fill(f.ptr, 0);
        if (pk > .02f) for (int i = 0; i < (look.mirror ? 2 : 1); i++) { f.ptr[i * 4] = i == 0 ? px : -px; f.ptr[i * 4 + 1] = py; f.ptr[i * 4 + 2] = pk * .8f; f.ptr[i * 4 + 3] = 1; }

        f.yaw += (yawTo - f.yaw) * Math.min(1, dt * 4);
        f.t = (float) t; f.flow = (float) flow; f.comet = (float) comet; f.bead = (float) bead; f.spin = (float) spin; f.auto = (float) auto; f.dust = (float) dust; f.cycle = (float) cycle;
        f.dt = Look.clamp(dt, .001f, .05f);
        float fit = before == null ? unit(look) : unit(before) + (unit(look) - unit(before)) * ease(mix);
        f.unit = fit * bufW / viewW;
        f.ox = 0;
        f.oy = lift;
        rows += dt * 30;
        due = (int) Math.min(8, Math.floor(rows));
        rows -= Math.floor(rows);
        f.headFrac = (float) rows;
        return due;
    }

    Renderer.Layer[] layers() {
        Renderer.Layer a = layers[0], b = layers[1];
        if (before != null) {
            float e = ease(mix);
            a.look = before; a.form = formBefore * (1 - e * .8f); a.alpha = (float) Math.pow(1 - mix, 1.6); a.scatter = e * .55f; a.share = .6f;
            b.look = look; b.form = form * ease(Math.min(1, mix * 1.15f)); b.alpha = ease(Math.min(1, mix * 1.4f)); b.scatter = (1 - e) * (1 - e) * .4f; b.share = .6f;
        } else { a.look = look; a.form = form; a.alpha = 1; a.scatter = 0; a.share = 1; }
        return layers;
    }

    int count() { return before == null ? 1 : 2; }

    float form() { return form; }

    float graded() { return before == null ? 1 : ease(mix); }

    private static float ease(float x) { return x * x * (3 - 2 * x); }

    /* ---------- sound (js/audio.js), from the phone's own mix ---------- */
    private void listen(float dt, Ear ear) {
        float hz = ear == null ? 0 : ear.hear(mag);
        since += dt;
        f.beatAge += dt;
        float top = 0;
        if (hz > 0) for (int i = 1; i < mag.length; i++) top = Math.max(top, mag[i]);
        quiet = top > 1.5f ? 0 : quiet + dt;
        if (hz <= 0 || quiet > 1.2f) { calm(dt); return; }
        live = Math.min(1, live + dt * 2);
        float mx = 0, flux = 0, low = 0;
        for (int i = 0; i < Renderer.BINS; i++) {
            double a = 34 * Math.pow(470, i / 64.0) / hz, b = 34 * Math.pow(470, (i + 1) / 64.0) / hz;
            float m;
            if (b - a < 1.2) { double c = (a + b) / 2; int k = (int) c; float q = (float) (c - k); m = k + 1 < mag.length ? mag[Math.max(1, k)] * (1 - q) + mag[k + 1] * q : 0; }
            else { double s = 0; int n = 0; for (int k = Math.max(1, (int) a); k <= Math.min(mag.length - 1, (int) Math.ceil(b)); k++) { s += mag[k] * mag[k]; n++; } m = n == 0 ? 0 : (float) Math.sqrt(s / n); }
            float v = Look.clamp((20 * (float) Math.log10(m / 128 + 1e-4) + 44 + i * .3f) / 44, 0, 1);
            row[i] = v;
            mx = Math.max(mx, v);
            float d = v - prev[i];
            if (d > 0) { flux += d * (i < 14 ? 1.7f : .75f); if (i < 14) low += d; }
            prev[i] = v;
        }
        peak = Math.max(.28f, mx > peak ? peak + (mx - peak) * Math.min(1, dt * 6) : peak - dt * .025f);
        float rise = 1 - (float) Math.exp(-dt / .03), fall = 1 - (float) Math.exp(-dt / .22);
        for (int i = 0; i < Renderer.BINS; i++) {
            float v = Look.clamp((row[i] / peak - .08f) / .92f, 0, 1.25f);
            v = (float) Math.pow(v, 1.5);
            spec[i] += (v - spec[i]) * (v > spec[i] ? rise : fall);
        }
        float sum = 0;
        int[] at = CUTS;
        for (int k = 0; k < 6; k++) {
            float s = 0;
            for (int i = at[k * 2]; i < at[k * 2 + 1]; i++) s += spec[i];
            float v = Look.clamp(s / (at[k * 2 + 1] - at[k * 2]), 0, 1.4f);
            f.band[k] += (v - f.band[k]) * (v > f.band[k] ? rise : fall);
            sum += v;
        }
        float loud = Look.clamp(sum / 5, 0, 1);
        f.band[6] += (loud - f.band[6]) * Math.min(1, dt * 7);
        float dev = flux - onsetMean, sd = (float) Math.sqrt(onsetVar);
        if (flux > onsetMean + sd * 1.55f && flux > .5f && since > .24 && low > .1f) {
            since = 0;
            f.beat = 1;
            f.beatStr = Look.clamp(.45f + dev / (sd * 6 + .01f) * .4f, 0, 1);
            f.beatAge = 0;
        }
        float g = Math.min(1, dt * 1.6f);
        onsetMean += dev * g;
        onsetVar += (dev * dev - onsetVar) * g;
        f.beat *= (float) Math.exp(-dt * 6.5);
        f.band[7] = f.beat;
        if (f.beatAge > 1.6f) f.beatStr *= .9f;
        shortLoud += (loud - shortLoud) * Math.min(1, dt * 1.4f);
        longLoud += (loud - longLoud) * Math.min(1, dt * .16f);
    }

    private static final int[] CUTS = {0, 7, 6, 18, 18, 29, 29, 43, 43, 54, 54, 64};
    private static final float[] CALM = {.22f, .7f, 0, .3f, .9f, 1, .3f, .6f, 2, .28f, .8f, 3, .25f, 1.1f, 4, .2f, 1.3f, 5};

    /** With no music the form breathes by itself. */
    private void calm(float dt) {
        live = Math.max(0, live - dt * 1.5f);
        double s = t;
        for (int k = 0; k < 6; k++) { float v = CALM[k * 3] * (float) (.5 + .5 * Math.sin(s * CALM[k * 3 + 1] + CALM[k * 3 + 2])); f.band[k] += (v - f.band[k]) * Math.min(1, dt * 2.5f); }
        f.band[6] += (.3f - f.band[6]) * Math.min(1, dt * 2.5f);
        f.beat *= (float) Math.exp(-dt * 5);
        f.band[7] = f.beat;
        f.beatStr *= (float) Math.exp(-dt);
        for (int i = 0; i < Renderer.BINS; i++) {
            double x = i / 63.0, v = .3 * Math.exp(-x * 1.6) * (.5 + .5 * Math.sin(x * 13 - s * 1.4 + Math.sin(s * .37 + x * 5))) + .06;
            spec[i] += ((float) v - spec[i]) * Math.min(1, dt * 3);
        }
    }
}
