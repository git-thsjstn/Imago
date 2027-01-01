package app.imago.wallpaper;

import android.Manifest;
import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Outline;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.os.Build;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.GridLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;
import java.util.Locale;

/** Choose the scenes and how they behave, then set the wallpaper. */
public final class SettingsActivity extends Activity {
    private static final int GROUND = 0xFF070605, BOX = 0xFF1A1511, LINE = 0xFF3A3128, INK = 0xFFF6EFE2, SOFT = 0xFFBDB09A, GLOW = 0xFFF0DFC4, DARK = 0xFF14100C;
    private SharedPreferences prefs;
    private LinearLayout page;
    private GridLayout grid;
    private Typeface show;
    private Switch music;
    private TextView count;
    private EditText code;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        prefs = Settings.of(this);
        try { show = Typeface.createFromAsset(getAssets(), "italiana.ttf"); } catch (RuntimeException e) { show = Typeface.SERIF; }
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(GROUND);
        scroll.setFillViewport(true);
        page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        scroll.addView(page);
        page.setPadding(dp(20), dp(16), dp(20), dp(32));     // Android 14 and earlier keep the page clear of the bars, and may send no insets
        scroll.setOnApplyWindowInsetsListener((v, in) -> {
            page.setPadding(dp(20) + in.getSystemWindowInsetLeft(), dp(16) + in.getSystemWindowInsetTop(), dp(20) + in.getSystemWindowInsetRight(), dp(32) + in.getSystemWindowInsetBottom());
            return in;
        });
        setContentView(scroll);
        if (Build.VERSION.SDK_INT >= 29) scroll.setForceDarkAllowed(false);
        build();
        shared(getIntent());
    }

    @Override
    protected void onNewIntent(Intent i) { super.onNewIntent(i); shared(i); }

    private void build() {
        LinearLayout head = row();
        ImageView mark = new ImageView(this);
        mark.setImageResource(R.drawable.mark);
        mark.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        head.addView(mark, new LinearLayout.LayoutParams(dp(30), dp(43)));
        TextView name = text("Imago", 34, INK);
        name.setTypeface(show);
        name.setPadding(dp(12), 0, 0, 0);
        if (Build.VERSION.SDK_INT >= 28) name.setAccessibilityHeading(true);
        head.addView(name);
        page.addView(head);
        gap(page, 18);

        String fault = prefs.getString(Settings.FAULT, "");
        if (!fault.isEmpty()) {
            TextView t = text("This phone's graphics chip could not draw the moving form, so the wallpaper shows a still picture. What it said: " + fault, 14, INK);
            t.setBackground(shape(0xFF4A2A1A, 0, 14));
            t.setPadding(dp(14), dp(12), dp(14), dp(12));
            t.setTextIsSelectable(true);
            page.addView(t);
            gap(page, 14);
        }

        Button set = button("Set as live wallpaper", true);
        set.setOnClickListener(v -> apply());
        page.addView(set, wide(52));
        note("Next you see it moving. Android then asks whether to use it on your Home screen, or on your Home screen and lock screen.");

        title("Scenes");
        count = text("", 14, SOFT);
        page.addView(count);
        gap(page, 10);
        grid = new GridLayout(this);
        grid.setColumnCount(getResources().getConfiguration().screenWidthDp >= 600 ? 5 : 3);
        page.addView(grid, new LinearLayout.LayoutParams(-1, -2));
        scenes();

        title("Change to the next scene");
        choice(Settings.CHANGE, 0, "When I wake the phone", "Every hour", "Every day");

        title("Fit");
        slider("Size", Settings.SIZE, 50, 140, 84, "%");
        slider("Up and down", Settings.LIFT, -25, 25, -4, "");
        slider("Brightness", Settings.BRIGHT, 30, 140, 100, "%");
        slider("Speed", Settings.SPEED, 20, 200, 100, "%");

        title("Motion");
        choice(Settings.FINE, 1, "Save battery", "Balanced", "Finest");
        gap(page, 8);
        toggle("Ripple when I touch it", Settings.TOUCH, true, null);
        music = toggle("Move with my music", Settings.MUSIC, false, on -> {
            if (on && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
        });
        note("Android asks for the microphone permission here, because that is how it guards all sound. Imago only reads how loud the playing music is, note by note. It records nothing, and it has no internet access. Some phones do not let a wallpaper hear music; there it keeps breathing by itself.");

        title("Your own look");
        note("In the Imago visualizer, open Style, then Keep, and tap Use as my live wallpaper.");
        Button open = button("Open the visualizer", false);
        open.setOnClickListener(v -> startActivity(new Intent(this, VisualizerActivity.class)));
        page.addView(open, wide(48));
        note("Or paste a look code from the website, where the button is called Copy this look.");
        code = new EditText(this);
        code.setHint("imago:…");
        code.setHintTextColor(0xFF8A7F6E);
        code.setTextColor(INK);
        code.setTextSize(15);
        code.setSingleLine(true);
        code.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        code.setBackground(shape(BOX, LINE, 14));
        code.setPadding(dp(14), 0, dp(14), 0);
        page.addView(code, wide(50));
        gap(page, 10);
        Button use = button("Use this look", false);
        use.setOnClickListener(v -> own(code.getText().toString()));
        page.addView(use, wide(48));
    }

    private void scenes() {
        grid.removeAllViews();
        List<String> on = Settings.chosen(this);
        try {
            JSONArray all = Settings.book(this).getJSONArray("scenes");
            if (!prefs.getString(Settings.OWN, "").isEmpty()) scene(Settings.MINE, new JSONObject(prefs.getString(Settings.OWN, "{}")).optString("name", "Your look"), on);
            for (int i = 0; i < all.length(); i++) scene(all.getJSONObject(i).getString("id"), all.getJSONObject(i).getString("name"), on);
        } catch (Exception e) { toast("The scenes could not be read."); }
        int n = grid.getChildCount() == 0 ? 0 : (int) on.stream().filter(k -> grid.findViewWithTag(k) != null).count();
        count.setText(n < 2 ? "Tap to choose. Choose more than one and it changes by itself." : n + " chosen, and it changes between them.");
    }

    private void scene(String id, String name, List<String> on) {
        boolean lit = on.contains(id);
        int cols = grid.getColumnCount(), w = (getResources().getDisplayMetrics().widthPixels - dp(40) - dp(10) * (cols - 1)) / cols;
        LinearLayout cell = new LinearLayout(this);
        cell.setOrientation(LinearLayout.VERTICAL);
        cell.setTag(id);
        FrameLayout frame = new FrameLayout(this);
        ImageView pic = new ImageView(this);
        Bitmap b = Settings.picture(this, id.equals(Settings.MINE) ? like() : id);
        if (b != null) pic.setImageBitmap(b);
        pic.setScaleType(ImageView.ScaleType.CENTER_CROP);
        pic.setBackgroundColor(0xFF050403);
        pic.setAlpha(lit ? 1f : .45f);
        frame.addView(pic, new FrameLayout.LayoutParams(-1, -1));
        frame.setForeground(new RippleDrawable(ColorStateList.valueOf(0x40FFFFFF), shape(0, lit ? GLOW : LINE, 14), null));
        frame.setOutlineProvider(new ViewOutlineProvider() {
            @Override
            public void getOutline(View v, Outline o) { o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), dp(14)); }
        });
        frame.setClipToOutline(true);
        cell.addView(frame, new LinearLayout.LayoutParams(w, w * 6 / 5));
        TextView t = text((lit ? "✓ " : "") + name, 14, lit ? INK : SOFT);
        t.setSingleLine(true);
        t.setPadding(dp(2), dp(6), 0, dp(12));
        cell.addView(t);
        cell.setContentDescription(name + (lit ? ", chosen" : ", not chosen"));
        cell.setClickable(true);
        cell.setFocusable(true);
        cell.setOnClickListener(v -> {
            List<String> ids = Settings.chosen(this);
            if (ids.contains(id)) { if (ids.size() > 1) ids.remove(id); else { toast("Keep at least one."); return; } } else ids.add(id);
            Settings.choose(this, ids);
            scenes();
        });
        GridLayout.LayoutParams p = new GridLayout.LayoutParams();
        p.width = w;
        p.setMargins(0, 0, grid.getChildCount() % cols == cols - 1 ? 0 : dp(10), 0);
        grid.addView(cell, p);
    }

    /** The scene that a pasted look was made from, for its picture. */
    private String like() { try { return new JSONObject(prefs.getString(Settings.OWN, "{}")).optString("id", "forge"); } catch (Exception e) { return "forge"; } }

    private void own(String s) {
        try {
            JSONObject o = Look.unpack(s);
            Look.read(o, Settings.book(this));      // refuses what cannot be drawn
            prefs.edit().putString(Settings.OWN, o.toString()).apply();
            java.util.ArrayList<String> ids = new java.util.ArrayList<>();
            ids.add(Settings.MINE);
            Settings.choose(this, ids);
            code.setText("");
            scenes();
            toast("Your look is in. It is the only scene chosen now.");
        } catch (Exception e) { toast("That is not a look code. In Imago, tap Copy this look and paste all of it."); }
    }

    private void shared(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
        String s = i.getStringExtra(Intent.EXTRA_TEXT);
        if (s != null) own(s);
        i.setAction(null);
    }

    private void apply() { set(this); }

    /** Opens Android's own page for this live wallpaper, where the person decides. */
    static void set(Activity from) {
        Settings.of(from).edit().remove(Settings.FAULT).apply();
        Intent i = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, new ComponentName(from, ImagoWallpaper.class));
        try { from.startActivity(i); } catch (ActivityNotFoundException | SecurityException e) {
            try { from.startActivity(new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER)); Toast.makeText(from, "Pick Imago in this list.", Toast.LENGTH_LONG).show(); } catch (ActivityNotFoundException | SecurityException e2) { Toast.makeText(from, "This phone has no live wallpapers. Look for them in its own wallpaper settings.", Toast.LENGTH_LONG).show(); }
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] what, int[] got) {
        if (got.length > 0 && got[0] != PackageManager.PERMISSION_GRANTED) { music.setChecked(false); toast("Without that permission it moves by itself, not with your music."); }
        else { prefs.edit().putBoolean(Settings.MUSIC, false).apply(); prefs.edit().putBoolean(Settings.MUSIC, true).apply(); }     // the running wallpaper listens again
    }

    /* ---------- small parts ---------- */
    private interface On { void set(boolean on); }

    private Switch toggle(String label, String key, boolean def, On then) {
        Switch s = new Switch(this);
        s.setText(label);
        s.setTextColor(INK);
        s.setTextSize(16);
        s.setMinHeight(dp(52));
        s.setChecked(prefs.getBoolean(key, def));
        int[][] st = {{android.R.attr.state_checked}, {}};
        s.setThumbTintList(new ColorStateList(st, new int[]{GLOW, 0xFF9A8E7C}));
        s.setTrackTintList(new ColorStateList(st, new int[]{0xFF8D6A4A, LINE}));
        s.setOnCheckedChangeListener((v, on) -> { prefs.edit().putBoolean(key, on).apply(); if (then != null) then.set(on); });
        page.addView(s, new LinearLayout.LayoutParams(-1, -2));
        return s;
    }

    private void choice(String key, int def, String... names) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        for (int i = 0; i < names.length; i++) {
            Button b = button(names[i], false);
            int at = i;
            b.setOnClickListener(v -> { prefs.edit().putInt(key, at).apply(); light(box, at); });
            LinearLayout.LayoutParams p = wide(48);
            p.topMargin = i == 0 ? 0 : dp(8);
            box.addView(b, p);
        }
        light(box, prefs.getInt(key, def));
        page.addView(box);
    }

    private void light(LinearLayout box, int at) {
        for (int i = 0; i < box.getChildCount(); i++) {
            Button b = (Button) box.getChildAt(i);
            boolean on = i == at;
            String s = b.getText().toString().replace("✓ ", "");
            b.setText(on ? "✓ " + s : s);
            b.setSelected(on);
            b.setTextColor(on ? INK : SOFT);
            b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x30FFFFFF), shape(on ? 0xFF2B231B : 0, on ? GLOW : LINE, 24), null));
        }
    }

    private void slider(String label, String key, int min, int max, int def, String unit) {
        LinearLayout top = row();
        top.addView(text(label, 16, INK), new LinearLayout.LayoutParams(0, -2, 1));
        int now = prefs.getInt(key, def);
        TextView value = text(String.format(Locale.getDefault(), "%d%s", now, unit), 15, SOFT);
        top.addView(value);
        page.addView(top);
        SeekBar s = new SeekBar(this);
        s.setMax(max - min);
        s.setProgress(now - min);
        s.setContentDescription(label);
        s.setProgressTintList(ColorStateList.valueOf(GLOW));
        s.setThumbTintList(ColorStateList.valueOf(GLOW));
        s.setProgressBackgroundTintList(ColorStateList.valueOf(0xFF6A5C4A));
        s.setPadding(dp(10), dp(12), dp(10), dp(16));
        s.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override
            public void onProgressChanged(SeekBar b, int p, boolean u) { value.setText(String.format(Locale.getDefault(), "%d%s", p + min, unit)); }

            @Override
            public void onStartTrackingTouch(SeekBar b) { }

            @Override
            public void onStopTrackingTouch(SeekBar b) { prefs.edit().putInt(key, b.getProgress() + min).apply(); }
        });
        page.addView(s, new LinearLayout.LayoutParams(-1, -2));
    }

    private void title(String s) {
        TextView t = text(s, 24, INK);
        t.setTypeface(show);
        if (Build.VERSION.SDK_INT >= 28) t.setAccessibilityHeading(true);
        t.setPadding(0, dp(30), 0, dp(10));
        page.addView(t);
    }

    private void note(String s) {
        TextView t = text(s, 14, SOFT);
        t.setLineSpacing(0, 1.15f);
        t.setPadding(0, dp(10), 0, dp(10));
        page.addView(t);
    }

    private Button button(String s, boolean main) {
        Button b = new Button(this);
        b.setText(s);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setStateListAnimator(null);
        b.setTextColor(main ? DARK : INK);
        b.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(main ? 0x40000000 : 0x30FFFFFF), shape(main ? GLOW : 0, main ? 0 : LINE, 26), null));
        return b;
    }

    private GradientDrawable shape(int fill, int line, int round) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(fill);
        g.setCornerRadius(dp(round));
        if (line != 0) g.setStroke(line == GLOW ? dp(2) : dp(1), line);
        return g;
    }

    private TextView text(String s, int size, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        return t;
    }

    private LinearLayout row() {
        LinearLayout r = new LinearLayout(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        return r;
    }

    private void gap(ViewGroup to, int h) { to.addView(new View(this), new LinearLayout.LayoutParams(1, dp(h))); }

    private LinearLayout.LayoutParams wide(int h) { return new LinearLayout.LayoutParams(-1, dp(h)); }

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }
}
