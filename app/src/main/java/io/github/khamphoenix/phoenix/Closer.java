package io.github.khamphoenix.phoenix;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.res.Resources;
import android.graphics.PixelFormat;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.FrameLayout;
import android.widget.TextView;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Closes an app properly once you have left it and are back on the home screen, so nothing is left running to slow a Portal down.
 * Android doesn't let a home screen close other apps, so this does what a person would: opens the app's page in Android's Settings,
 * presses Force stop and OK, and goes home, all behind a "Closing..." cover. It is the only thing it does. Android only tells it about
 * the Settings app (res/xml/closer.xml), and it only looks at the screen while it is closing something. It has no use for, and never
 * keeps or sends, anything it sees. Phoenix Setup turns it on and off.
 */
public class Closer extends AccessibilityService {
    private static volatile Closer on;
    private final Handler soon = new Handler(Looper.getMainLooper());
    private View cover;
    private String closing;
    private boolean pressed;
    private long began;

    /* ---- which apps to close. Apps opened from Phoenix are remembered until they have been closed ---- */

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("closer", MODE_PRIVATE); }

    static boolean isOn() { return on != null; }

    static boolean busy() { Closer c = on; return c != null && c.closing != null; }

    /** Only apps somebody has added: never the Portal's own, which include its calls and its settings. */
    static boolean mayClose(Context c, String pkg) {
        if (pkg == null || pkg.equals(c.getPackageName()) || pkg.startsWith("com.facebook.")) return false;
        try { return (c.getPackageManager().getApplicationInfo(pkg, 0).flags & ApplicationInfo.FLAG_SYSTEM) == 0; } catch (PackageManager.NameNotFoundException e) { return false; }
    }

    static synchronized void opened(Context c, String pkg) {
        if (!mayClose(c, pkg)) return;
        Set<String> s = new HashSet<String>(prefs(c).getStringSet("opened", new HashSet<String>()));
        if (s.add(pkg)) prefs(c).edit().putStringSet("opened", s).commit();
    }

    /** Closes the next app that has been left. True if it has started on one. */
    static synchronized boolean closeNext(Context c, boolean soundOn) {
        Closer me = on;
        if (me == null || me.closing != null || !prefs(c).getBoolean("on", true)) return false;
        Set<String> s = new HashSet<String>(prefs(c).getStringSet("opened", new HashSet<String>()));
        Set<String> keep = prefs(c).getStringSet("keep", new HashSet<String>()), music = prefs(c).getStringSet("music", new HashSet<String>());
        for (String p : new HashSet<String>(s)) {
            if (soundOn && music.contains(p)) continue;              // still playing: it is closed another time
            s.remove(p);
            prefs(c).edit().putStringSet("opened", s).commit();
            if (keep.contains(p) || !mayClose(c, p)) continue;
            me.begin(p);
            return true;
        }
        return false;
    }

    /* ---- closing one ---- */

    @Override protected void onServiceConnected() { super.onServiceConnected(); on = this; }
    @Override public boolean onUnbind(Intent i) { on = null; return super.onUnbind(i); }
    @Override public void onDestroy() { on = null; uncover(); super.onDestroy(); }
    @Override public void onInterrupt() { }
    @Override public void onAccessibilityEvent(AccessibilityEvent e) { if (closing != null) soon.post(step); }

    private void begin(String pkg) {
        closing = pkg;
        pressed = false;
        began = System.currentTimeMillis();
        String name = pkg;
        try { name = String.valueOf(getPackageManager().getApplicationLabel(getPackageManager().getApplicationInfo(pkg, 0))); } catch (PackageManager.NameNotFoundException e) { /* its code name will do */ }
        cover("Closing " + name + "\u2026");
        try {
            startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_NO_HISTORY | Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS | Intent.FLAG_ACTIVITY_CLEAR_TASK));
        } catch (Exception e) { end(false); return; }
        soon.postDelayed(step, 400);
    }

    private final Runnable step = new Runnable() {
        @Override
        public void run() {
            if (closing == null) return;
            soon.removeCallbacks(step);
            if (System.currentTimeMillis() - began > 7000) { end(false); return; }
            AccessibilityNodeInfo root = getRootInActiveWindow();
            if (root != null && "com.android.settings".contentEquals(root.getPackageName() == null ? "" : root.getPackageName())) {
                if (!pressed) {
                    AccessibilityNodeInfo b = find(root, words("force_stop", "Force stop")), t = pressable(b);
                    if (b != null && (!b.isEnabled() || (t != null && !t.isEnabled()))) { end(false); return; }     // it wasn't running
                    if (t != null && t.performAction(AccessibilityNodeInfo.ACTION_CLICK)) pressed = true;
                } else {
                    List<AccessibilityNodeInfo> ok = root.findAccessibilityNodeInfosByViewId("android:id/button1");
                    AccessibilityNodeInfo t = pressable(ok != null && !ok.isEmpty() ? ok.get(0) : null);
                    if (t != null && t.performAction(AccessibilityNodeInfo.ACTION_CLICK)) { end(true); return; }
                }
            }
            soon.postDelayed(step, 250);
        }
    };

    /** What the button says in the language the Portal is set to. */
    private String words(String id, String english) {
        try {
            Resources r = getPackageManager().getResourcesForApplication("com.android.settings");
            int n = r.getIdentifier(id, "string", "com.android.settings");
            if (n != 0) return r.getString(n);
        } catch (Exception e) { /* English, then */ }
        return english;
    }

    private static AccessibilityNodeInfo find(AccessibilityNodeInfo root, String text) {
        List<AccessibilityNodeInfo> all = root.findAccessibilityNodeInfosByText(text);
        if (all != null) for (AccessibilityNodeInfo n : all) {
            CharSequence t = n.getText() != null ? n.getText() : n.getContentDescription();
            if (t != null && t.toString().trim().toLowerCase(Locale.ROOT).equals(text.trim().toLowerCase(Locale.ROOT))) return n;
        }
        return null;
    }

    private static AccessibilityNodeInfo pressable(AccessibilityNodeInfo n) {
        for (int i = 0; n != null && i < 6; i++, n = n.getParent()) if (n.isClickable()) return n;
        return null;
    }

    private void end(boolean closed) {
        closing = null;
        soon.removeCallbacks(step);
        soon.postDelayed(new Runnable() { public void run() { performGlobalAction(GLOBAL_ACTION_HOME); } }, closed ? 350 : 0);
        soon.postDelayed(new Runnable() { public void run() { if (closing == null) uncover(); } }, 1100);      // once the home screen has drawn
    }

    private void cover(String text) {
        uncover();
        FrameLayout f = new FrameLayout(this);
        f.setBackgroundColor(0xFF0E1116);
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextColor(0xFFC3CAD5);
        t.setTextSize(24);
        f.addView(t, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        f.setOnTouchListener(new View.OnTouchListener() { public boolean onTouch(View v, MotionEvent e) { return true; } });      // taps wait until it has finished
        try {
            ((WindowManager) getSystemService(WINDOW_SERVICE)).addView(f, new WindowManager.LayoutParams(-1, -1, WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_FULLSCREEN, PixelFormat.OPAQUE));
            cover = f;
        } catch (Exception e) { /* it still closes, only in plain sight */ }
    }

    private void uncover() {
        if (cover == null) return;
        try { ((WindowManager) getSystemService(WINDOW_SERVICE)).removeView(cover); } catch (Exception e) { /* already gone */ }
        cover = null;
    }
}
