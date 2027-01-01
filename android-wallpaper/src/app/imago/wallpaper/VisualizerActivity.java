package app.imago.wallpaper;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** The whole visualizer. Its page is inside the app (assets/web), and nothing is loaded from the internet. */
public final class VisualizerActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";     // a name that Android keeps for pages inside an app
    private static final int PICK = 1, MIC = 2, STORE = 3;
    private WebView web;
    private ValueCallback<Uri[]> picking;
    private PermissionRequest asking;
    private static int falls;       // how often the page stopped in the last 2 minutes
    private static long fell;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try { web = new WebView(this); } catch (RuntimeException e) { toast("This phone's web engine is switched off or being updated. Try again in a minute."); finish(); return; }
        web.setBackgroundColor(Color.BLACK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setDefaultFocusHighlightEnabled(false);     // with a keyboard, Android would lay a pale sheet over the whole picture
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        web.addJavascriptInterface(new Phone(), "ImagoApp");
        web.setWebViewClient(new Inside());
        web.setWebChromeClient(new Chrome());
        web.setOnApplyWindowInsetsListener((v, in) -> {     // the bars are hidden; keep clear of a camera in the screen
            int l = 0, t = 0, r = 0, b = 0;
            if (Build.VERSION.SDK_INT >= 28 && in.getDisplayCutout() != null) { l = in.getDisplayCutout().getSafeInsetLeft(); t = in.getDisplayCutout().getSafeInsetTop(); r = in.getDisplayCutout().getSafeInsetRight(); b = in.getDisplayCutout().getSafeInsetBottom(); }
            int keys = Build.VERSION.SDK_INT >= 30 ? in.getInsets(WindowInsets.Type.ime()).bottom : 0;
            android.widget.FrameLayout.LayoutParams p = (android.widget.FrameLayout.LayoutParams) v.getLayoutParams();
            if (p.leftMargin != l || p.topMargin != t || p.rightMargin != r || p.bottomMargin != Math.max(b, keys)) { p.setMargins(l, t, r, Math.max(b, keys)); v.setLayoutParams(p); }
            return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : in.consumeSystemWindowInsets();
        });
        setContentView(web, new android.widget.FrameLayout.LayoutParams(-1, -1));
        getWindow().getDecorView().setBackgroundColor(Color.BLACK);
        PackageInfo engine = WebView.getCurrentWebViewPackage();
        if (engine != null && engine.versionName != null) try { if (Integer.parseInt(engine.versionName.split("\\.")[0]) < 108) toast("This phone's web engine is old. If something looks wrong, update Android System WebView in the Play Store."); } catch (NumberFormatException ignored) { }
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);     // never in the app that people get
        web.loadUrl(HOME);
    }

    @Override
    public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) bare(); }

    @SuppressWarnings("deprecation")
    private void bare() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    protected void onStart() { super.onStart(); if (web != null) web.onResume(); }

    @Override
    protected void onStop() {
        if (web != null) { web.evaluateJavascript("if(window.IM&&IM.app&&IM.app.audio.playing)IM.app.audio.pause()", null); web.onPause(); }
        super.onStop();
    }

    @Override
    protected void onDestroy() { if (web != null) { web.removeJavascriptInterface("ImagoApp"); web.destroy(); web = null; } super.onDestroy(); }

    @Override
    public void onBackPressed() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("!!(window.IM&&IM.app&&IM.app.goBack&&IM.app.goBack())", done -> { if (!"true".equals(done)) moveTaskToBack(true); });
    }

    /** The phone's web engine cannot run the page: say so, and offer the way out. */
    private void gone() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(0xFF070605);
        int p = Math.round(28 * getResources().getDisplayMetrics().density);
        box.setPadding(p, p, p, p);
        TextView t = new TextView(this);
        t.setText("Imago could not start on this phone.\n\nIt is drawn by Android's web engine, which stopped three times. Update Android System WebView and Chrome in the Play Store, then try again. The live wallpaper does not need it and still works.");
        t.setTextColor(0xFFF6EFE2);
        t.setTextSize(16);
        t.setGravity(Gravity.CENTER);
        box.addView(t);
        Button again = new Button(this), wall = new Button(this);
        again.setText("Try again");
        again.setOnClickListener(v -> { falls = 0; recreate(); });
        wall.setText("Open the live wallpaper");
        wall.setOnClickListener(v -> startActivity(new Intent(this, SettingsActivity.class)));
        LinearLayout.LayoutParams at = new LinearLayout.LayoutParams(-1, -2);
        at.topMargin = p / 2;
        box.addView(again, at);
        box.addView(wall, at);
        setContentView(box);
    }

    /* ---------- the page ---------- */
    private final class Inside extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if ("blob".equals(u.getScheme()) || "data".equals(u.getScheme())) return null;
            String path = u.getPath() == null ? "" : u.getPath();
            if (HOST.equals(u.getHost()) && !path.contains("..")) try {
                String end = path.substring(path.lastIndexOf('.') + 1), type = "js".equals(end) ? "text/javascript" : "woff2".equals(end) ? "font/woff2" : MimeTypeMap.getSingleton().getMimeTypeFromExtension(end);
                return new WebResourceResponse(type == null ? "application/octet-stream" : type, type != null && type.startsWith("text") ? "utf-8" : null, getAssets().open("web" + path));
            } catch (IOException ignored) { }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not in the app", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            Log.w("Imago", "the page stopped, " + (d.didCrash() ? "crashed" : "out of memory"));
            web = null;
            setContentView(new View(VisualizerActivity.this));
            v.destroy();
            long now = System.currentTimeMillis();
            falls = now - fell < 120000 ? falls + 1 : 1;
            fell = now;
            if (falls < 3) recreate();      // start again, but not for ever
            else gone();
            return true;
        }
    }

    private final class Chrome extends WebChromeClient {
        @Override
        public boolean onConsoleMessage(ConsoleMessage m) { if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.w("Imago", m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")"); return true; }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
            if (picking != null) picking.onReceiveValue(null);
            picking = done;
            boolean picture = false;
            for (String t : p.getAcceptTypes()) picture |= t.startsWith("image");
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(picture ? "image/*" : "audio/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try { startActivityForResult(i, PICK); } catch (ActivityNotFoundException e) { picking = null; toast("This phone has no app to choose files with."); return false; }
            return true;
        }

        @Override
        public void onPermissionRequest(PermissionRequest r) {
            runOnUiThread(() -> {
                boolean sound = false;
                for (String k : r.getResources()) sound |= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(k);
                if (!sound || !HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); return; }
                asking = r;
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIC);
            });
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest r) { if (asking == r) asking = null; }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] what, int[] got) {
        boolean yes = got.length > 0 && got[0] == PackageManager.PERMISSION_GRANTED;
        if (code == MIC && asking != null) { if (yes) asking.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); else asking.deny(); asking = null; }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code != PICK || picking == null) return;
        List<Uri> out = new ArrayList<>();
        if (result == RESULT_OK && data != null) {
            ClipData c = data.getClipData();
            if (c != null) for (int i = 0; i < c.getItemCount(); i++) out.add(c.getItemAt(i).getUri());
            else if (data.getData() != null) out.add(data.getData());
        }
        picking.onReceiveValue(out.isEmpty() ? null : out.toArray(new Uri[0]));
        picking = null;
    }

    /* ---------- what the page can ask the phone for ---------- */
    private final class Phone {
        private OutputStream to;
        private Uri at;
        private File file;

        /** Posters go to Pictures/Imago, films to Movies/Imago. */
        @JavascriptInterface
        public synchronized boolean saveStart(String name, String type) {
            drop();
            boolean film = type != null && type.startsWith("video/");
            if (!film && !"image/png".equals(type)) return false;
            String safe = name.replaceAll("[^\\p{L}\\p{N} ._-]", "").replaceAll("^\\.+", ""), dir = film ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES;
            if (safe.isEmpty()) safe = film ? "Imago.mp4" : "Imago.png";
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, type);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, dir + "/Imago");
                    v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    at = getContentResolver().insert(film ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                    to = at == null ? null : getContentResolver().openOutputStream(at);
                } else {
                    if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) { runOnUiThread(() -> { requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, STORE); toast("Allow this, then tap Save again."); }); return false; }
                    File d = new File(Environment.getExternalStoragePublicDirectory(dir), "Imago");
                    if (!d.isDirectory() && !d.mkdirs()) return false;
                    file = new File(d, safe);
                    for (int i = 2; file.exists(); i++) file = new File(d, i + "-" + safe);
                    to = new FileOutputStream(file);
                }
                return to != null;
            } catch (IOException | RuntimeException e) { Log.w("Imago", e); drop(); return false; }
        }

        @JavascriptInterface
        public synchronized boolean savePart(String b64) {
            if (to == null) return false;
            try { to.write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (IOException | IllegalArgumentException e) { drop(); return false; }
        }

        @JavascriptInterface
        public synchronized boolean saveEnd() {
            if (to == null) return false;
            try {
                to.close();
                if (at != null) { ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); getContentResolver().update(at, v, null, null); }
                else if (file != null) android.media.MediaScannerConnection.scanFile(VisualizerActivity.this, new String[]{file.getPath()}, null, null);
                to = null; at = null; file = null;
                return true;
            } catch (IOException | RuntimeException e) { drop(); return false; }
        }

        /** A half-written file is taken away again. */
        private void drop() {
            try { if (to != null) to.close(); } catch (IOException ignored) { }
            try { if (at != null) getContentResolver().delete(at, null, null); } catch (RuntimeException ignored) { }
            if (file != null && to != null) file.delete();
            to = null; at = null; file = null;
        }

        @JavascriptInterface
        public void copy(String s) { runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Imago look", s))); }

        @JavascriptInterface
        public boolean wallpaper(String look) {
            try {
                JSONObject o = Look.only(new JSONObject(look));
                Look.read(o, Settings.book(VisualizerActivity.this));
                Settings.of(VisualizerActivity.this).edit().putString(Settings.OWN, o.toString()).apply();
                Settings.choose(VisualizerActivity.this, Collections.singletonList(Settings.MINE));
                runOnUiThread(() -> SettingsActivity.set(VisualizerActivity.this));
                return true;
            } catch (JSONException | IOException | RuntimeException e) { Log.w("Imago", e); return false; }
        }

        @JavascriptInterface
        public void settings() { runOnUiThread(() -> startActivity(new Intent(VisualizerActivity.this, SettingsActivity.class))); }
    }

    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }
}
