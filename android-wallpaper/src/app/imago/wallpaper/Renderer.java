package app.imago.wallpaper;

import android.opengl.GLES30;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import java.util.HashMap;
import java.util.Iterator;

/** The web app's renderer (js/engine.js) on the phone's own graphics chip: strands, long exposure, glow, grade. */
final class Renderer {
    static final int HIST = 256, BINS = 64;
    private static final float REF_STRANDS = 3400;

    /** Everything that changes from frame to frame. Filled in by Motion. */
    static final class Frame {
        float t, flow, comet, bead, spin, auto, dust, cycle, headFrac, yaw, tilt, unit, ox, oy, dt, touchR = .3f;
        float beat, beatAge = 9, beatStr, note;
        final float[] band = new float[8], ptr = new float[16], shock = new float[12];
        int strands = 1700, seg = 60, beads = 9, dustN = 900;
    }

    static final class Layer {
        Look look;
        float form, alpha, scatter, share;
    }

    private static final class Prog {
        int p;
        final HashMap<String, Integer> u = new HashMap<>();
        int at(String n) { Integer i = u.get(n); return i == null ? -1 : i; }
    }

    private static final class Target { int t, f, w, h; }

    private final HashMap<String, Prog> strands = new HashMap<>();
    private Prog pDust, pMem, pDown, pUp, pFin;
    private int vao, tHist, tImp, tProf, head;
    private boolean half;
    private Target now, memA, memB;
    private Target[] dn, up;
    private float[] shapes;
    private Object drawnNow = this;
    private float[] drawnDefault;
    private final FloatBuffer row = floats(BINS);
    private final float[] c3 = new float[3], grade = new float[Look.DIALS.length];
    private int W, H;

    Renderer(JSONObject book) throws JSONException {
        String ext = GLES30.glGetString(GLES30.GL_EXTENSIONS), ver = GLES30.glGetString(GLES30.GL_VERSION);
        half = ext != null && ext.contains("EXT_color_buffer_") || ver != null && ver.contains("ES 3.2");
        int[] id = new int[1];
        GLES30.glGenVertexArrays(1, id, 0);
        vao = id[0];
        JSONObject vs = book.getJSONObject("vs");
        for (Iterator<String> it = vs.keys(); it.hasNext(); ) { String k = it.next(); strands.put(k, program(vs.getString(k), book.getString("fs"))); }
        String quad = book.getString("quadVS");
        pDust = program(book.getString("dustVS"), book.getString("dustFS"));
        pMem = program(quad, book.getString("memFS"));
        pDown = program(quad, book.getString("downFS"));
        pUp = program(quad, book.getString("upFS"));
        pFin = program(quad, book.getString("finFS"));
        tHist = data(BINS, HIST, GLES30.GL_R16F, GLES30.GL_RED, floats(BINS * HIST), GLES30.GL_REPEAT);
        tImp = data(BINS, HIST, GLES30.GL_RG16F, GLES30.GL_RG, dream(), GLES30.GL_CLAMP_TO_EDGE);
        JSONArray s = book.getJSONArray("shapes"), d = book.getJSONArray("drawn");
        shapes = new float[128 * 16];
        for (int i = 0; i < shapes.length; i++) shapes[i] = (float) s.getDouble(i);
        drawnDefault = new float[48];
        for (int i = 0; i < 48; i++) drawnDefault[i] = (float) d.getDouble(i);
        tProf = data(128, 16, GLES30.GL_R16F, GLES30.GL_RED, floats(128 * 16), GLES30.GL_CLAMP_TO_EDGE);
        drawn(null);
    }

    /** The outline that a person drew goes into the last two rows of the silhouette table. */
    private void drawn(float[] src) {
        if (drawnNow == src) return;
        drawnNow = src;
        float[] a = src == null ? drawnDefault : src;
        for (int i = 0; i < 128; i++) {
            float x = i / 127f * 47;
            int k = (int) Math.floor(x);
            float t = x - k, p0 = a[lim(k - 1)], p1 = a[lim(k)], p2 = a[lim(k + 1)], p3 = a[lim(k + 2)];
            float v = Math.max(0, .5f * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t));
            shapes[14 * 128 + i] = v;
            shapes[15 * 128 + i] = v;
        }
        FloatBuffer b = floats(shapes.length);
        b.put(shapes).position(0);
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0);
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, tProf);
        GLES30.glPixelStorei(GLES30.GL_UNPACK_ALIGNMENT, 4);
        GLES30.glTexSubImage2D(GLES30.GL_TEXTURE_2D, 0, 0, 0, 128, 16, GLES30.GL_RED, GLES30.GL_FLOAT, b);
    }

    private static int lim(int i) { return i < 0 ? 0 : Math.min(i, 47); }

    /** A made-up track for the scene that is built from one. */
    private static FloatBuffer dream() {
        FloatBuffer b = floats(BINS * HIST * 2);
        for (int c = 0; c < HIST; c++) for (int i = 0; i < BINS; i++) {
            double x = i / 63.0, y = c / 256.0, v = .75 * Math.exp(-x * 1.5) * (.45 + .55 * Math.sin(x * 11 + y * 19 + 2 * Math.sin(y * 7))) * (.35 + .65 * Math.pow(Math.sin(y * 9.4), 2));
            b.put((float) Math.max(0, v)).put(1);
        }
        b.position(0);
        return b;
    }

    /** One moment of sound: 64 levels. The strands ripple with the last 256 of them. */
    void push(float[] spec) {
        head = (head + 1) % HIST;
        row.position(0);
        row.put(spec, 0, BINS).position(0);
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0);
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, tHist);
        GLES30.glPixelStorei(GLES30.GL_UNPACK_ALIGNMENT, 4);
        GLES30.glTexSubImage2D(GLES30.GL_TEXTURE_2D, 0, 0, head, BINS, 1, GLES30.GL_RED, GLES30.GL_FLOAT, row);
    }

    void size(int w, int h) {
        w = Math.max(16, w);
        h = Math.max(16, h);
        if (w == W && h == H) return;
        freeTargets();
        W = w;
        H = h;
        now = target(w, h);
        memA = target(w, h);
        memB = target(w, h);
        int n = 0;
        for (int x = w, y = h; n < 7 && Math.min(x, y) > 12; n++) { x >>= 1; y >>= 1; }
        dn = new Target[n];
        up = new Target[n];
        int x = w, y = h;
        for (int i = 0; i < n; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); dn[i] = target(x, y); up[i] = target(x, y); }
    }

    int width() { return W; }

    int height() { return H; }

    void dropPalette(Look k) {
        if (k.palTex != 0) { GLES30.glDeleteTextures(1, new int[]{k.palTex}, 0); k.palTex = 0; }
    }

    private void look(Layer l, Frame s) {
        Look k = l.look;
        float[] D = k.d;
        float S = s.unit, rad = (float) (Math.PI / 180);
        int folds = Math.max(1, Math.round(D[Look.FOLDS])), copies = folds * (k.mirror ? 2 : 1);
        float share = 0;
        for (Look.Part p : k.parts) if (p.on) share += p.n;
        if (share <= 0) share = 1;
        boolean own = false;
        for (Look.Part p : k.parts) own |= p.sh == 14;
        if (own) drawn(k.drawn);
        palette(k);
        float total = s.strands * D[Look.DENSITY] * l.share, px = S / 420;
        float yaw = D[Look.YAW] * rad + s.yaw + s.auto, sway = D[Look.YAW] * rad + s.yaw + (float) Math.sin(s.auto * 1.3) * .2f, tilt = D[Look.TILT] * rad + s.tilt, roll = D[Look.ROLL] * rad;
        float zoom = D[Look.ZOOM] * (1 + s.beat * D[Look.PUNCH] * .09f);
        float vx = S * 2 / W * zoom, vy = S * 2 / H * zoom, ox = s.ox + D[Look.POSX] * S * 2 / W, oy = s.oy + D[Look.POSY] * S * 2 / H;
        float comp = (float) Math.pow(REF_STRANDS / Math.max(100, total), .7) * .042f, shift = D[Look.SHIFT] + s.cycle * D[Look.CYCLE] + D[Look.CPITCH] * (s.note - .5f) * .9f;
        GLES30.glEnable(GLES30.GL_BLEND);
        GLES30.glBlendFunc(GLES30.GL_ONE, GLES30.GL_ONE);
        GLES30.glBindVertexArray(vao);
        for (Look.Part p : k.parts) {
            if (!p.on || p.n <= 0) continue;
            Prog u = strands.get(p.type);
            GLES30.glUseProgram(u.p);
            tex(0, tHist, u.at("uHist"));
            tex(1, tImp, u.at("uImp"));
            tex(2, tProf, u.at("uProf"));
            tex(3, k.palTex, u.at("uPal"));
            boolean nest = p.type.equals("nest");
            int cnt = Math.max(copies * 2, Math.round(total * p.n / share / copies) * copies), seg = Math.round(s.seg * (p.closed || p.type.equals("strata") ? 1.35f : 1));
            float hh = Math.abs(p.h) * .6f;
            float area = (float) Math.pow(Math.min(1.2f, Math.max(.02f, Math.min(p.type.equals("ray") ? p.h * .6f : p.w, hh == 0 ? 1 : hh))) / .3f, .62);
            float drive = Math.min(1.6f, s.band[p.band] * p.re * D[Look.REACT]), top = p.type.equals("vessel") && p.y > k.anchor + .02f ? 1 : 0;
            GLES30.glUniform4f(u.at("uView"), vx, vy, ox, oy);
            float ya = p.flat || Math.abs(p.x) > .02f ? sway : yaw;
            GLES30.glUniform4f(u.at("uRot"), cos(ya), sin(ya), cos(tilt), sin(tilt));
            GLES30.glUniform4f(u.at("uClock"), s.t % 3600, 0, (head + .5f - 1 + s.headFrac) / HIST, s.comet);
            GLES30.glUniform4f(u.at("uGrow"), l.form, k.anchor, 0, D[Look.IMPRINT]);
            GLES30.glUniform4f(u.at("uNoise"), D[Look.TURB] * .5f + l.scatter, s.flow, D[Look.TSCALE], D[Look.RIPPLE] * p.rp);
            GLES30.glUniform4f(u.at("uFold"), folds, k.mirror ? 1 : 0, roll, D[Look.PERSP]);
            GLES30.glUniform4f(u.at("uPx"), W / 2f, H / 2f, px, comp * (float) Math.pow(copies > 2 ? 2f / copies : 1, .15));
            GLES30.glUniform4f(u.at("uLook"), D[Look.WEIGHT] * .95f, D[Look.LINES] * 2.1f * (nest ? .62f : 1) * p.ln, D[Look.DEPTH], D[Look.STRAY] * p.st);
            GLES30.glUniform4f(u.at("uCol"), shift, D[Look.CVAR], l.alpha, D[Look.IMPRINT]);
            GLES30.glUniform4f(u.at("uBeat"), 0, s.beatAge, s.beatStr * D[Look.PULSE], s.band[4]);
            GLES30.glUniform4f(u.at("uTouch"), s.touchR, s.bead, D[Look.BEADSIZE] * .72f * p.bz, D[Look.COMETSIZE] * .62f);
            GLES30.glUniform4fv(u.at("uPtr"), 4, s.ptr, 0);
            GLES30.glUniform4fv(u.at("uShock"), 3, s.shock, 0);
            GLES30.glUniform4f(u.at("uA"), p.x, p.y, p.w, p.h);
            GLES30.glUniform4f(u.at("uB"), p.d, p.sh, p.type.equals("knot") ? Math.round(p.tw) : p.tw, p.type.equals("petal") ? sin(s.spin * .8f + p.sd) * p.sp * .9f : p.sp * s.spin % 6283.18530718f);
            GLES30.glUniform4f(u.at("uC"), p.be, p.sr, p.ga, drive);
            GLES30.glUniform4f(u.at("uD"), cnt, p.sd, p.dl, p.lv);
            GLES30.glUniform4f(u.at("uE"), p.br * area * (1 + drive * .55f), p.ca, p.cb, p.we);
            GLES30.glUniform4f(u.at("uG"), p.pt, p.ar, 0, 0);
            GLES30.glUniform4f(u.at("uI"), top, p.bd * D[Look.BEADS] * (nest ? .5f : .85f) / (float) Math.sqrt(area), D[Look.PULSE], D[Look.TWINKLE]);
            GLES30.glUniform1i(u.at("uSeg"), seg);
            if (D[Look.LINES] * p.ln > 0) { GLES30.glUniform1i(u.at("uMode"), 0); GLES30.glDrawArraysInstanced(GLES30.GL_TRIANGLE_STRIP, 0, (seg + 1) * 2, cnt); }
            if (D[Look.BEADS] * p.bd > 0) { int bs = Math.max(2, s.beads); GLES30.glUniform1i(u.at("uSeg"), bs); GLES30.glUniform1i(u.at("uMode"), 1); GLES30.glDrawArraysInstanced(GLES30.GL_POINTS, 0, bs, cnt); }
            int nc = Math.round((D[Look.COMETS] * p.n / share * (copies > 2 ? copies / 5f : 1) + (p.sd % 7) / 9) * p.cm) * (k.mirror ? 2 : 1);
            if (nc > 0 && D[Look.COMETS] > 0) { GLES30.glUniform1i(u.at("uMode"), 2); GLES30.glDrawArraysInstanced(GLES30.GL_POINTS, 0, 14, Math.max(copies, nc)); }
        }
        if (D[Look.DUST] > 0 || D[Look.BOKEH] > 0) {
            Prog u = pDust;
            GLES30.glUseProgram(u.p);
            tex(3, k.palTex, u.at("uPal"));
            GLES30.glUniform4f(u.at("uView"), S * 2 / W, S * 2 / H, s.ox, s.oy);
            GLES30.glUniform4f(u.at("uRot"), 1, sin(yaw), 1, sin(tilt));
            GLES30.glUniform4f(u.at("uClock"), s.t % 3600, 0, 0, 0);
            GLES30.glUniform4f(u.at("uPx"), W / 2f, H / 2f, px, 1);
            GLES30.glUniform4f(u.at("uBeat"), 0, 0, 0, s.band[4]);
            GLES30.glUniform4f(u.at("uDust"), D[Look.DUST], D[Look.BOKEH], s.dust, l.alpha);
            GLES30.glUniform4f(u.at("uDust2"), Math.max(1.2f, W / S / 2 * 1.15f), Math.max(1.2f, H / S / 2 * 1.15f), D[Look.BOKEHSIZE], 0);
            GLES30.glUniform4fv(u.at("uShock"), 3, s.shock, 0);
            GLES30.glDrawArrays(GLES30.GL_POINTS, 0, s.dustN);
        }
        GLES30.glDisable(GLES30.GL_BLEND);
    }

    /** Draws the layers, graded by a mix of the last two, into framebuffer `out` of outW x outH. */
    void frame(Layer[] layers, int count, float mix, Frame s, float bright, int out, int outW, int outH) {
        GLES30.glDisable(GLES30.GL_BLEND);
        to(now);
        GLES30.glClearColor(0, 0, 0, 1);
        GLES30.glClear(GLES30.GL_COLOR_BUFFER_BIT);
        for (int i = 0; i < count; i++) if (layers[i].alpha > .002f) look(layers[i], s);
        GLES30.glBindVertexArray(vao);
        Look cur = layers[count - 1].look, was = layers[0].look;
        float[] L = grade;
        for (int i = 0; i < L.length; i++) L[i] = was.d[i] + (cur.d[i] - was.d[i]) * mix;

        // long exposure
        float k = L[Look.MEMORY] <= 0 ? 0 : (float) Math.pow(L[Look.MEMORY], s.dt * 60 * .55);
        Target a = memA, b = memB;
        memA = b;
        memB = a;
        GLES30.glUseProgram(pMem.p);
        to(b);
        tex(0, now.t, pMem.at("uNow"));
        tex(1, a.t, pMem.at("uPrev"));
        GLES30.glUniform4f(pMem.at("uM"), k, 1 - k * .86f, L[Look.TZOOM] * .035f * s.dt * 60, L[Look.TSPIN] * .02f * s.dt * 60);
        GLES30.glUniform4f(pMem.at("uN"), .5f + s.ox / 2, .5f + s.oy / 2, (float) W / H, 0);
        quad();

        // glow pyramid
        GLES30.glUseProgram(pDown.p);
        Target src = b;
        for (int i = 0; i < dn.length; i++) {
            to(dn[i]);
            tex(0, src.t, pDown.at("uT"));
            GLES30.glUniform4f(pDown.at("uP"), .75f / src.w, .75f / src.h, i == 0 ? 1 : 0, 0);
            quad();
            src = dn[i];
        }
        GLES30.glUseProgram(pUp.p);
        GLES30.glBlendFunc(GLES30.GL_ONE, GLES30.GL_ONE);
        Target prev = null;
        for (int i = dn.length - 1; i >= 0; i--) {
            GLES30.glDisable(GLES30.GL_BLEND);
            to(up[i]);
            tex(0, dn[i].t, pUp.at("uT"));
            GLES30.glUniform4f(pUp.at("uP"), .5f / dn[i].w, .5f / dn[i].h, .32f * (float) Math.exp(-i * (1.35 - L[Look.RADIUS] * 1.35)), 0);
            quad();
            if (prev != null) {
                GLES30.glEnable(GLES30.GL_BLEND);
                tex(0, prev.t, pUp.at("uT"));
                GLES30.glUniform4f(pUp.at("uP"), .75f / prev.w, .75f / prev.h, 1, 0);
                quad();
            }
            prev = up[i];
        }
        GLES30.glDisable(GLES30.GL_BLEND);

        // grade
        Prog u = pFin;
        GLES30.glUseProgram(u.p);
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, out);
        GLES30.glViewport(0, 0, outW, outH);
        tex(0, b.t, u.at("uT"));
        tex(1, up[0].t, u.at("uBl"));
        float loud = s.band[6], yf = .5f + s.oy / 2 + L[Look.FLOORY] * s.unit / H;
        cur.colour(.3f, L[Look.HUE], c3);
        float hz = L[Look.HAZE] * (.012f + .03f * loud), g = (c3[0] + c3[1] + c3[2]) / 3;
        for (int i = 0; i < 3; i++) c3[i] += (g - c3[i]) * .65f;
        GLES30.glUniform4f(u.at("uL1"), L[Look.EXPOSURE] * 1.5f / (1 + loud * .35f) * bright, L[Look.BLOOM], L[Look.CONTRAST], L[Look.SAT]);
        GLES30.glUniform4f(u.at("uL2"), L[Look.FRINGE], L[Look.GRAIN], L[Look.VIGNETTE], 1);
        GLES30.glUniform4f(u.at("uL3"), L[Look.HAZESIZE], L[Look.TEMP], L[Look.FLOORWAVE], 0);
        GLES30.glUniform4f(u.at("uFl"), L[Look.FLOOR], yf, 3.4f, s.t % 600);
        GLES30.glUniform3f(u.at("uBg"), 0, 0, 0);
        GLES30.glUniform3f(u.at("uHz"), c3[0] * hz + hz * .1f, c3[1] * hz + hz * .07f, c3[2] * hz + hz * .06f);
        quad();
    }

    private void palette(Look k) {
        if (k.palTex != 0) return;
        ByteBuffer b = ByteBuffer.allocateDirect(1024);
        float[] c = new float[3];
        for (int i = 0; i < 256; i++) {
            k.colour(i / 255f, k.d[Look.HUE], c);
            b.put((byte) (int) (c[0] * 255)).put((byte) (int) (c[1] * 255)).put((byte) (int) (c[2] * 255)).put((byte) 255);
        }
        b.position(0);
        k.palTex = texture(GLES30.GL_MIRRORED_REPEAT, GLES30.GL_CLAMP_TO_EDGE);
        GLES30.glPixelStorei(GLES30.GL_UNPACK_ALIGNMENT, 1);
        GLES30.glTexImage2D(GLES30.GL_TEXTURE_2D, 0, GLES30.GL_RGBA8, 256, 1, 0, GLES30.GL_RGBA, GLES30.GL_UNSIGNED_BYTE, b);
    }

    private static Prog program(String vs, String fs) {
        Prog q = new Prog();
        q.p = GLES30.glCreateProgram();
        int[] ok = new int[1];
        for (int i = 0; i < 2; i++) {
            int s = GLES30.glCreateShader(i == 0 ? GLES30.GL_VERTEX_SHADER : GLES30.GL_FRAGMENT_SHADER);
            GLES30.glShaderSource(s, i == 0 ? vs : fs);
            GLES30.glCompileShader(s);
            GLES30.glGetShaderiv(s, GLES30.GL_COMPILE_STATUS, ok, 0);
            if (ok[0] == 0) throw new RuntimeException("shader: " + GLES30.glGetShaderInfoLog(s));
            GLES30.glAttachShader(q.p, s);
            GLES30.glDeleteShader(s);
        }
        GLES30.glLinkProgram(q.p);
        GLES30.glGetProgramiv(q.p, GLES30.GL_LINK_STATUS, ok, 0);
        if (ok[0] == 0) throw new RuntimeException("link: " + GLES30.glGetProgramInfoLog(q.p));
        for (String n : new String[]{"uHist", "uImp", "uProf", "uPal", "uView", "uRot", "uClock", "uGrow", "uNoise", "uFold", "uPx", "uLook", "uCol", "uBeat", "uTouch", "uPtr", "uShock", "uA", "uB", "uC", "uD", "uE", "uG", "uI", "uMode", "uSeg", "uDust", "uDust2", "uNow", "uPrev", "uM", "uN", "uT", "uP", "uBl", "uBl2", "uL1", "uL2", "uL3", "uFl", "uBg", "uHz"}) {
            int at = GLES30.glGetUniformLocation(q.p, n);
            if (at >= 0) q.u.put(n, at);
        }
        return q;
    }

    private static int texture(int s, int t) {
        int[] id = new int[1];
        GLES30.glGenTextures(1, id, 0);
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0);
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, id[0]);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MIN_FILTER, GLES30.GL_LINEAR);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MAG_FILTER, GLES30.GL_LINEAR);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_S, s);
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_T, t);
        return id[0];
    }

    private static int data(int w, int h, int inf, int fmt, FloatBuffer b, int wrapT) {
        int t = texture(GLES30.GL_CLAMP_TO_EDGE, wrapT);
        GLES30.glPixelStorei(GLES30.GL_UNPACK_ALIGNMENT, 4);
        GLES30.glTexImage2D(GLES30.GL_TEXTURE_2D, 0, inf, w, h, 0, fmt, GLES30.GL_FLOAT, b);
        return t;
    }

    private Target target(int w, int h) {
        Target r = new Target();
        r.w = w;
        r.h = h;
        r.t = texture(GLES30.GL_CLAMP_TO_EDGE, GLES30.GL_CLAMP_TO_EDGE);
        if (half) GLES30.glTexImage2D(GLES30.GL_TEXTURE_2D, 0, GLES30.GL_RGBA16F, w, h, 0, GLES30.GL_RGBA, GLES30.GL_HALF_FLOAT, null);
        else GLES30.glTexImage2D(GLES30.GL_TEXTURE_2D, 0, GLES30.GL_RGBA8, w, h, 0, GLES30.GL_RGBA, GLES30.GL_UNSIGNED_BYTE, null);
        int[] id = new int[1];
        GLES30.glGenFramebuffers(1, id, 0);
        r.f = id[0];
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, r.f);
        GLES30.glFramebufferTexture2D(GLES30.GL_FRAMEBUFFER, GLES30.GL_COLOR_ATTACHMENT0, GLES30.GL_TEXTURE_2D, r.t, 0);
        if (half && GLES30.glCheckFramebufferStatus(GLES30.GL_FRAMEBUFFER) != GLES30.GL_FRAMEBUFFER_COMPLETE) {
            half = false;
            drop(r);
            return target(w, h);
        }
        GLES30.glViewport(0, 0, w, h);
        GLES30.glClearColor(0, 0, 0, 1);
        GLES30.glClear(GLES30.GL_COLOR_BUFFER_BIT);
        return r;
    }

    private static void drop(Target t) {
        GLES30.glDeleteTextures(1, new int[]{t.t}, 0);
        GLES30.glDeleteFramebuffers(1, new int[]{t.f}, 0);
    }

    private void freeTargets() {
        if (now == null) return;
        drop(now);
        drop(memA);
        drop(memB);
        for (Target t : dn) drop(t);
        for (Target t : up) drop(t);
        now = null;
    }

    private static void to(Target t) {
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, t.f);
        GLES30.glViewport(0, 0, t.w, t.h);
    }

    private static void tex(int unit, int t, int loc) {
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0 + unit);
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, t);
        if (loc >= 0) GLES30.glUniform1i(loc, unit);
    }

    private static void quad() { GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3); }

    private static float cos(float a) { return (float) Math.cos(a); }

    private static float sin(float a) { return (float) Math.sin(a); }

    static FloatBuffer floats(int n) { return ByteBuffer.allocateDirect(n * 4).order(ByteOrder.nativeOrder()).asFloatBuffer(); }
}
