package app.imago.wallpaper;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.media.audiofx.Visualizer;

/** Reads the levels of whatever the phone is playing. It keeps and sends nothing: each reading is used for one frame. */
final class Ear implements Motion.Ear {
    private Visualizer v;
    private byte[] raw;
    private float hz;

    /** Never fails: without permission, or on a phone that does not allow it, it just hears nothing. */
    static Ear open(Context c) {
        Ear e = new Ear();
        if (c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return e;
        try {
            e.v = new Visualizer(0);
            int size = Math.min(1024, Visualizer.getCaptureSizeRange()[1]);
            e.v.setCaptureSize(size);
            e.v.setScalingMode(Visualizer.SCALING_MODE_NORMALIZED);
            e.raw = new byte[size];
            e.hz = e.v.getSamplingRate() / 1000f / size;
            e.v.setEnabled(true);
        } catch (RuntimeException | UnsatisfiedLinkError x) { e.close(); }
        return e;
    }

    @Override
    public float hear(float[] mag) {
        if (v == null) return 0;
        try { if (v.getFft(raw) != Visualizer.SUCCESS) return 0; } catch (IllegalStateException x) { return 0; }
        int n = raw.length / 2;
        for (int i = 0; i < mag.length; i++) mag[i] = i == 0 || i >= n ? 0 : (float) Math.hypot(raw[i * 2], raw[i * 2 + 1]);
        return hz;
    }

    void close() {
        if (v == null) return;
        try { v.setEnabled(false); } catch (IllegalStateException ignored) { }
        v.release();
        v = null;
    }
}
