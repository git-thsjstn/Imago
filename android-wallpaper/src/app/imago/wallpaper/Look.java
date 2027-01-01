package app.imago.wallpaper;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.zip.Inflater;

/** One scene: its dials, palette and body parts, as the web app describes them. */
final class Look {
    /* dials, by index, so that a frame makes no garbage */
    static final String[] DIALS = {"zoom", "tilt", "yaw", "roll", "spin", "persp", "posX", "posY", "folds", "density", "lines", "weight", "depth", "beads", "beadSize", "beadFlow", "twinkle", "comets", "cometSize", "cometRate", "turb", "flow", "tscale", "stray", "ripple", "imprint", "exposure", "bloom", "radius", "memory", "tzoom", "tspin", "fringe", "grain", "vignette", "contrast", "sat", "temp", "hue", "shift", "cycle", "cvar", "cpitch", "dust", "bokeh", "bokehSize", "drift", "floor", "floorY", "floorWave", "haze", "hazeSize", "punch", "pulse", "react"};
    static final int ZOOM = 0, TILT = 1, YAW = 2, ROLL = 3, SPIN = 4, PERSP = 5, POSX = 6, POSY = 7, FOLDS = 8, DENSITY = 9, LINES = 10, WEIGHT = 11, DEPTH = 12, BEADS = 13, BEADSIZE = 14, BEADFLOW = 15, TWINKLE = 16, COMETS = 17, COMETSIZE = 18, COMETRATE = 19, TURB = 20, FLOW = 21, TSCALE = 22, STRAY = 23, RIPPLE = 24, IMPRINT = 25, EXPOSURE = 26, BLOOM = 27, RADIUS = 28, MEMORY = 29, TZOOM = 30, TSPIN = 31, FRINGE = 32, GRAIN = 33, VIGNETTE = 34, CONTRAST = 35, SAT = 36, TEMP = 37, HUE = 38, SHIFT = 39, CYCLE = 40, CVAR = 41, CPITCH = 42, DUST = 43, BOKEH = 44, BOKEHSIZE = 45, DRIFT = 46, FLOOR = 47, FLOORY = 48, FLOORWAVE = 49, HAZE = 50, HAZESIZE = 51, PUNCH = 52, PULSE = 53, REACT = 54;
    static final String[] BANDS = {"sub", "bass", "low", "mid", "high", "air", "loud", "beat"};

    static final class Part {
        String type;
        boolean on, flat, closed;
        int band;
        float n, x, y, w, h, d, sh, tw, sp, be, sr, ga, pt, ar, br, ca, cb, we, bd, ln, bz, cm, st, rp, dl, sd, lv, re;
    }

    String id, name;
    float fit, anchor;
    boolean mirror;
    final float[] d = new float[DIALS.length];
    float[] stops;      // position, r, g, b for each stop, sorted
    Part[] parts;
    float[] drawn;      // 48 half-widths, or null
    int palTex;         // made by the renderer

    static Look read(JSONObject o, JSONObject book) throws JSONException {
        Look k = new Look();
        k.id = o.optString("id", "chrysalis");
        k.name = o.optString("name", "Imago");
        k.fit = clamp(num(o, "fit", .6f), .2f, 1.6f);
        k.anchor = clamp(num(o, "anchor", 0), -1.2f, 1.2f);
        k.mirror = o.optBoolean("mirror", true);
        JSONObject ranges = book.getJSONObject("dials"), dials = o.optJSONObject("d");
        for (int i = 0; i < DIALS.length; i++) {
            JSONArray r = ranges.getJSONArray(DIALS[i]);
            float def = (float) r.getDouble(2);
            k.d[i] = clamp(dials == null ? def : num(dials, DIALS[i], def), (float) r.getDouble(0), (float) r.getDouble(1));
        }
        JSONArray pal = o.getJSONArray("pal");
        int n = Math.min(8, pal.length());
        if (n < 2) throw new JSONException("palette");
        float[][] s = new float[n][];
        for (int i = 0; i < n; i++) {
            JSONArray p = pal.getJSONArray(i);
            int c = Integer.parseInt(p.getString(1).substring(1, 7), 16);
            s[i] = new float[]{clamp((float) p.getDouble(0), 0, 1), (c >> 16 & 255) / 255f, (c >> 8 & 255) / 255f, (c & 255) / 255f};
        }
        java.util.Arrays.sort(s, (a, b) -> Float.compare(a[0], b[0]));
        k.stops = new float[n * 4];
        for (int i = 0; i < n; i++) System.arraycopy(s[i], 0, k.stops, i * 4, 4);
        JSONObject types = book.getJSONObject("types"), common = book.getJSONObject("common");
        JSONArray list = o.getJSONArray("parts");
        k.parts = new Part[Math.min(24, list.length())];
        for (int i = 0; i < k.parts.length; i++) k.parts[i] = part(list.getJSONObject(i), types, common);
        JSONArray dr = o.optJSONArray("drawn");
        if (dr != null && dr.length() == 48) {
            k.drawn = new float[48];
            for (int i = 0; i < 48; i++) k.drawn[i] = clamp((float) dr.optDouble(i, 0), 0, 1);
        }
        return k;
    }

    private static Part part(JSONObject q, JSONObject types, JSONObject common) throws JSONException {
        Part p = new Part();
        p.type = types.has(q.optString("t")) ? q.getString("t") : "vessel";
        JSONObject t = types.getJSONObject(p.type), f = t.getJSONObject("f");
        p.flat = t.getBoolean("flat");
        p.closed = t.getBoolean("closed");
        p.on = q.optBoolean("on", true);
        p.band = 1;
        for (int i = 0; i < BANDS.length; i++) if (BANDS[i].equals(q.optString("dr"))) p.band = i;
        p.sh = Math.round(clamp(num(q, "sh", 0), 0, 14));
        p.sd = Math.round(clamp(num(q, "sd", 1), 0, 99999));
        p.x = in(q, "x", 0, f, common); p.y = in(q, "y", 0, f, common); p.w = in(q, "w", .3f, f, common); p.h = in(q, "h", .6f, f, common);
        p.d = in(q, "d", 1, f, common); p.tw = in(q, "tw", 0, f, common); p.be = in(q, "be", 0, f, common); p.sr = in(q, "sr", 0, f, common);
        p.ga = in(q, "ga", 0, f, common); p.pt = in(q, "pt", 3, f, common); p.ar = in(q, "ar", 0, f, common); p.lv = in(q, "lv", .3f, f, common);
        p.n = in(q, "n", 1, f, common); p.br = in(q, "br", 1, f, common); p.we = in(q, "we", 1, f, common); p.bd = in(q, "bd", 1, f, common);
        p.ln = in(q, "ln", 1, f, common); p.bz = in(q, "bz", 1, f, common); p.cm = in(q, "cm", 1, f, common); p.st = in(q, "st", 1, f, common);
        p.rp = in(q, "rp", 1, f, common); p.ca = in(q, "ca", .3f, f, common); p.cb = in(q, "cb", .7f, f, common); p.sp = in(q, "sp", .1f, f, common);
        p.re = in(q, "re", 1, f, common); p.dl = in(q, "dl", .2f, f, common);
        return p;
    }

    /** Reads a look code that was copied out of the web app ("imago:" and packed text). */
    static JSONObject unpack(String code) throws Exception {
        String t = code.trim();
        int at = t.indexOf("imago:");
        if (at < 0) throw new IllegalArgumentException("not a look code");
        t = t.substring(at + 6).split("\\s")[0].replace('-', '+').replace('_', '/').replace("=", "");
        if (t.length() > 60000) throw new IllegalArgumentException("too long");
        byte[] z = decode64(t);
        Inflater inf = new Inflater(true);
        inf.setInput(z);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        while (!inf.finished()) {
            int n = inf.inflate(buf);
            if (n == 0 && (inf.needsInput() || inf.needsDictionary())) break;
            out.write(buf, 0, n);
            if (out.size() > 400000) throw new IllegalArgumentException("too long");
        }
        inf.end();
        return only(new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8)));
    }

    /** Keeps only what a look is made of. */
    static JSONObject only(JSONObject o) throws JSONException {
        JSONObject keep = new JSONObject();
        for (Iterator<String> it = o.keys(); it.hasNext(); ) {
            String k = it.next();
            if ("id name fit anchor mirror d pal parts drawn".contains(k)) keep.put(k, o.get(k));
        }
        return keep;
    }

    private static byte[] decode64(String s) {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        int acc = 0, bits = 0;
        for (int i = 0; i < s.length(); i++) {
            int v = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".indexOf(s.charAt(i));
            if (v < 0) throw new IllegalArgumentException("not a look code");
            acc = acc << 6 | v;
            bits += 6;
            if (bits >= 8) { bits -= 8; o.write(acc >> bits & 255); }
        }
        return o.toByteArray();
    }

    /** The palette at t, turned by hue degrees, into out at 0. */
    void colour(float t, float hue, float[] out) {
        int n = stops.length / 4, i = 0;
        while (i < n - 2 && t > stops[(i + 1) * 4]) i++;
        int a = i * 4, b = a + 4;
        float k = clamp((t - stops[a]) / Math.max(1e-4f, stops[b] - stops[a]), 0, 1);
        float r = stops[a + 1] + (stops[b + 1] - stops[a + 1]) * k, g = stops[a + 2] + (stops[b + 2] - stops[a + 2]) * k, u = stops[a + 3] + (stops[b + 3] - stops[a + 3]) * k;
        if (hue != 0) {
            double an = Math.toRadians(hue);
            float c = (float) Math.cos(an), s = (float) Math.sin(an), e = (1 - c) / 3, q = (float) Math.sqrt(1 / 3.0) * s;
            float r2 = r * (c + e) + g * (e - q) + u * (e + q), g2 = r * (e + q) + g * (c + e) + u * (e - q), u2 = r * (e - q) + g * (e + q) + u * (c + e);
            r = clamp(r2, 0, 1); g = clamp(g2, 0, 1); u = clamp(u2, 0, 1);
        }
        out[0] = r; out[1] = g; out[2] = u;
    }

    private static float in(JSONObject q, String k, float def, JSONObject f, JSONObject common) throws JSONException {
        JSONArray r = f.has(k) ? f.getJSONArray(k) : common.has(k) ? common.getJSONArray(k) : null;
        return r == null ? def : clamp(num(q, k, def), (float) r.getDouble(0), (float) r.getDouble(1));
    }

    private static float num(JSONObject o, String k, float def) {
        double v = o.optDouble(k, def);
        return Double.isNaN(v) || Double.isInfinite(v) ? def : (float) v;
    }

    static float clamp(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
}
