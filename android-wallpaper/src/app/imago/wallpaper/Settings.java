package app.imago.wallpaper;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** What the person chose, and the scenes that came with the app. */
final class Settings {
    static final String SCENES = "scenes", CHANGE = "change", SIZE = "size", LIFT = "lift", BRIGHT = "bright", SPEED = "speed", FINE = "fine", MUSIC = "music", TOUCH = "touch", OWN = "own", AT = "at", FAULT = "fault";
    static final String MINE = "mine";      // the id of the person's own look
    static final int[] CHANGES = {0, 60, 1440};     // minutes. 0: each time the phone wakes

    static final class Values {
        float size, lift, bright, speed, pixels;
        int fps, strands, seg, beads, change;
        boolean music, touch, saver;
    }

    private static JSONObject book;

    static SharedPreferences of(Context c) { return c.getSharedPreferences("imago", Context.MODE_PRIVATE); }

    static Values values(Context c) {
        SharedPreferences p = of(c);
        Values v = new Values();
        v.size = p.getInt(SIZE, 84) / 100f;
        v.lift = p.getInt(LIFT, -4) / 50f;
        v.bright = p.getInt(BRIGHT, 100) / 100f;
        v.speed = p.getInt(SPEED, 100) / 100f;
        v.change = CHANGES[Math.floorMod(p.getInt(CHANGE, 0), CHANGES.length)];
        v.music = p.getBoolean(MUSIC, false);
        v.touch = p.getBoolean(TOUCH, true);
        int q = p.getInt(FINE, 1);
        v.fps = q == 0 ? 24 : q == 1 ? 30 : 60;
        v.pixels = q == 0 ? 450000 : q == 1 ? 900000 : 1600000;
        v.strands = q == 0 ? 1100 : q == 1 ? 1700 : 2600;
        v.seg = q == 0 ? 44 : q == 1 ? 56 : 72;
        v.beads = q == 0 ? 6 : q == 1 ? 9 : 12;
        return v;
    }

    /** The shaders and scenes, written by tools/export.mjs out of the web app. */
    static synchronized JSONObject book(Context c) throws IOException, JSONException {
        if (book == null) {
            try (InputStream in = c.getAssets().open("imago.json")) {
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                byte[] b = new byte[16384];
                for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
                book = new JSONObject(new String(o.toByteArray(), StandardCharsets.UTF_8));
            }
        }
        return book;
    }

    static List<String> chosen(Context c) {
        String s = of(c).getString(SCENES, "chrysalis,mask,regalia,idol,medusa");
        return new ArrayList<>(Arrays.asList(s.split(",")));
    }

    static void choose(Context c, List<String> ids) {
        Set<String> once = new LinkedHashSet<>(ids);
        of(c).edit().putInt(AT, 0).putString(SCENES, String.join(",", once)).apply();
    }

    /** The chosen scenes. Never empty. */
    static List<Look> looks(Context c) throws IOException, JSONException {
        JSONObject b = book(c);
        JSONArray all = b.getJSONArray("scenes");
        List<Look> out = new ArrayList<>();
        for (String id : chosen(c)) {
            if (id.equals(MINE)) {
                String own = of(c).getString(OWN, "");
                if (!own.isEmpty()) try { Look k = Look.read(new JSONObject(own), b); k.id = MINE; out.add(k); } catch (JSONException | RuntimeException ignored) { }
                continue;
            }
            for (int i = 0; i < all.length(); i++) if (all.getJSONObject(i).getString("id").equals(id)) out.add(Look.read(all.getJSONObject(i), b));
        }
        if (out.isEmpty()) out.add(Look.read(all.getJSONObject(0), b));
        return out;
    }

    static Bitmap picture(Context c, String id) {
        try (InputStream in = c.getAssets().open("scenes/" + id + ".jpg")) { return BitmapFactory.decodeStream(in); } catch (IOException e) { return null; }
    }
}
