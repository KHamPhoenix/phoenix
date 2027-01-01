package io.github.khamphoenix.phoenix;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Point;
import android.hardware.input.InputManager;
import android.os.Bundle;
import android.os.Environment;
import android.provider.Settings;
import android.view.Display;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.Surface;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.util.Locale;

/**
 * The Arcade, an extra that is hidden until somebody turns it on. It lists the arcade game files the owner has put in
 * Arcade/arcade on the device and starts them in RetroArch, a separate free app. No games come with it.
 * The screen itself is assets/arcade/index.html; this class finds the files, passes on the controllers and turns the screen.
 */
public class ArcadeScreen extends Activity implements InputManager.InputDeviceListener {
    private static final String[] RETROARCH = {"com.retroarch.aarch64", "com.retroarch.ra32", "com.retroarch"};
    private WebView page;
    private static ArcadeScreen live;
    private boolean inGame;
    private String hat = "", stick = "";
    private boolean trigL, trigR;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        live = this;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        page = new WebView(this);
        page.setBackgroundColor(Color.BLACK);
        WebSettings s = page.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowFileAccessFromFileURLs(true);          // the list of game names sits beside the page
        s.setMediaPlaybackRequiresUserGesture(false);
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }   // it never leaves its own page
        });
        page.addJavascriptInterface(new Bridge(), "Native");
        setContentView(page);
        hideBars();
        ((InputManager) getSystemService(Context.INPUT_SERVICE)).registerInputDeviceListener(this, null);
        page.loadUrl("file:///android_asset/arcade/index.html");
    }

    /** The home screen is showing, so an Arcade left behind it only uses up memory. */
    static void closeLeftOpen() { if (live != null && !live.isFinishing()) live.finish(); }

    @Override protected void onDestroy() {
        if (live == this) live = null;
        ((InputManager) getSystemService(Context.INPUT_SERVICE)).unregisterInputDeviceListener(this);
        page.destroy();
        super.onDestroy();
    }

    @Override protected void onResume() {
        super.onResume();
        inGame = false;
        page.onResume();
        hideBars();
        turnScreen();
        tell("onBack()");
    }

    @Override protected void onPause() {
        super.onPause();
        tell("onAway()");
    }

    @Override protected void onStop() {
        super.onStop();
        page.onPause();
        if (!inGame) putTurnBack(this);
    }

    @Override public void onBackPressed() { tell("onPad('b',false)"); }
    @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) hideBars(); }
    @Override public void onInputDeviceAdded(int id) { tell("onPads()"); }
    @Override public void onInputDeviceRemoved(int id) { tell("onPads()"); }
    @Override public void onInputDeviceChanged(int id) { tell("onPads()"); }
    @Override public void onRequestPermissionsResult(int code, String[] what, int[] got) { tell("onBack()"); }

    private void hideBars() {
        page.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    private void tell(final String js) {
        runOnUiThread(new Runnable() { public void run() { page.evaluateJavascript("window.ready && " + js, null); } });
    }

    /* ---- turning. RetroArch follows the whole device, so the device is turned, and put back as it was on the way out ---- */

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("arcade", MODE_PRIVATE); }

    private void turnScreen() {
        String how = prefs(this).getString("turn", "auto");
        boolean upright = "up".equals(how), auto = "auto".equals(how);
        setRequestedOrientation(auto ? ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR
                : upright ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
        if (!Settings.System.canWrite(this)) return;
        try {
            SharedPreferences p = prefs(this);
            if (!p.contains("wasAuto")) p.edit().putInt("wasAuto", Settings.System.getInt(getContentResolver(), Settings.System.ACCELEROMETER_ROTATION, 1))
                    .putInt("wasTurn", Settings.System.getInt(getContentResolver(), Settings.System.USER_ROTATION, 0)).commit();
            Settings.System.putInt(getContentResolver(), Settings.System.ACCELEROMETER_ROTATION, auto ? 1 : 0);
            if (!auto) Settings.System.putInt(getContentResolver(), Settings.System.USER_ROTATION,
                    upright == naturallyWide() ? Surface.ROTATION_90 : Surface.ROTATION_0);
        } catch (Exception e) { /* the Arcade itself is still turned */ }
    }

    static void putTurnBack(Context c) {
        SharedPreferences p = prefs(c);
        if (!p.contains("wasAuto")) return;
        try {
            if (!Settings.System.canWrite(c)) return;
            Settings.System.putInt(c.getContentResolver(), Settings.System.USER_ROTATION, p.getInt("wasTurn", 0));
            Settings.System.putInt(c.getContentResolver(), Settings.System.ACCELEROMETER_ROTATION, p.getInt("wasAuto", 1));
            p.edit().remove("wasAuto").remove("wasTurn").commit();
        } catch (Exception e) { /* tried again next time Phoenix opens */ }
    }

    private boolean naturallyWide() {
        Display d = getWindowManager().getDefaultDisplay();
        Point p = new Point();
        d.getRealSize(p);
        int r = d.getRotation();
        return (r == Surface.ROTATION_0 || r == Surface.ROTATION_180) == (p.x > p.y);
    }

    /* ---- controllers. Every button is passed on with its number and which controller it came from: the page knows the
       usual layout, and can learn another one for a controller that Android mixes up ---- */

    private static boolean isPad(InputDevice d) {
        if (d == null || d.isVirtual()) return false;
        int s = d.getSources();
        return (s & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD || (s & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int c = e.getKeyCode();
        if (c == KeyEvent.KEYCODE_VOLUME_UP || c == KeyEvent.KEYCODE_VOLUME_DOWN || c == KeyEvent.KEYCODE_VOLUME_MUTE || c == KeyEvent.KEYCODE_HOME) return super.dispatchKeyEvent(e);
        if (!isPad(e.getDevice())) {
            boolean keys = c == KeyEvent.KEYCODE_ENTER || c == KeyEvent.KEYCODE_ESCAPE || (c >= KeyEvent.KEYCODE_DPAD_UP && c <= KeyEvent.KEYCODE_DPAD_CENTER);
            if (!keys) return super.dispatchKeyEvent(e);         // a keyboard or a TV remote can use the arrows too
        }
        if (e.getAction() == KeyEvent.ACTION_DOWN) tell("onKey(" + c + "," + e.getDeviceId() + "," + (e.getRepeatCount() > 0) + ")");
        return true;
    }

    private static String way(float x, float y, float far) { return x < -far ? "left" : x > far ? "right" : y < -far ? "up" : y > far ? "down" : ""; }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if ((e.getSource() & InputDevice.SOURCE_JOYSTICK) != InputDevice.SOURCE_JOYSTICK || e.getAction() != MotionEvent.ACTION_MOVE) return super.dispatchGenericMotionEvent(e);
        String h = way(e.getAxisValue(MotionEvent.AXIS_HAT_X), e.getAxisValue(MotionEvent.AXIS_HAT_Y), 0.5f);
        String s = way(e.getAxisValue(MotionEvent.AXIS_X), e.getAxisValue(MotionEvent.AXIS_Y), 0.6f);
        if (!h.equals(hat)) { hat = h; tell("onStick('" + h + "')"); }
        if (!s.equals(stick)) { stick = s; tell("onStick('" + s + "')"); }
        float lt = Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER), e.getAxisValue(MotionEvent.AXIS_BRAKE));
        float rt = Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER), e.getAxisValue(MotionEvent.AXIS_GAS));
        if (lt > 0.6f && !trigL) { trigL = true; tell("onPad('lt',false)"); } else if (lt < 0.3f) trigL = false;
        if (rt > 0.6f && !trigR) { trigR = true; tell("onPad('rt',false)"); } else if (rt < 0.3f) trigR = false;
        return true;
    }

    private String retroArch() {
        for (String p : RETROARCH) try { getPackageManager().getPackageInfo(p, 0); return p; } catch (PackageManager.NameNotFoundException e) { /* try the next */ }
        return null;
    }

    private boolean canLook() { return checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED; }

    class Bridge {
        /** {look, retroarch, turn, canTurn, games:[{path,file,size}]}. Games are .zip files in Arcade/arcade, on the device or a plugged in stick. */
        @JavascriptInterface
        public String scan() {
            JSONObject o = new JSONObject();
            JSONArray games = new JSONArray();
            try {
                if (canLook()) {
                    look(Environment.getExternalStorageDirectory(), games);
                    File[] vols = new File("/storage").listFiles();
                    if (vols != null) for (File v : vols) if (v.isDirectory() && !v.getName().equals("emulated") && !v.getName().equals("self")) look(v, games);
                }
                o.put("look", canLook()).put("retroarch", retroArch() != null).put("turn", prefs(ArcadeScreen.this).getString("turn", "auto"))
                        .put("canTurn", Settings.System.canWrite(ArcadeScreen.this)).put("games", games);
            } catch (JSONException e) { return "{}"; }
            return o.toString();
        }

        private void look(File root, JSONArray games) throws JSONException {
            File[] all = new File(root, "Arcade/arcade").listFiles();
            if (all == null) return;
            for (File f : all) {
                if (!f.isFile() || f.getName().startsWith(".") || !f.getName().toLowerCase(Locale.ROOT).endsWith(".zip")) continue;
                games.put(new JSONObject().put("path", f.getAbsolutePath()).put("file", f.getName()).put("size", f.length()));
            }
        }

        @JavascriptInterface
        public void askToLook() { requestPermissions(new String[]{Manifest.permission.READ_EXTERNAL_STORAGE}, 1); }

        /** The controllers that are connected: [{id,name,vid,pid}]. */
        @JavascriptInterface
        public String pads() {
            JSONArray out = new JSONArray();
            try {
                for (int id : InputDevice.getDeviceIds()) {
                    InputDevice d = InputDevice.getDevice(id);
                    if (isPad(d)) out.put(new JSONObject().put("id", id).put("name", d.getName()).put("vid", d.getVendorId()).put("pid", d.getProductId()));
                }
            } catch (JSONException e) { /* leave it out */ }
            return out.toString();
        }

        /** Starts a game in RetroArch with one of its own emulators (the file name of the emulator, without a path). */
        @JavascriptInterface
        public boolean play(String path, String core) {
            String ra = retroArch();
            if (ra == null || !core.matches("[a-z0-9_]+\\.so")) return false;
            try {
                Intent i = new Intent(Intent.ACTION_MAIN);
                i.setComponent(new ComponentName(ra, "com.retroarch.browser.retroactivity.RetroActivityFuture"));
                i.putExtra("ROM", path);
                i.putExtra("LIBRETRO", "/data/data/" + ra + "/cores/" + core);
                i.putExtra("CONFIGFILE", Environment.getExternalStorageDirectory().getAbsolutePath() + "/Android/data/" + ra + "/files/retroarch.cfg");
                i.putExtra("QUITFOCUS", "");
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK | Intent.FLAG_ACTIVITY_NO_HISTORY);
                inGame = true;
                Closer.opened(ArcadeScreen.this, ra);
                startActivity(i);
                return true;
            } catch (Exception e) { inGame = false; return false; }
        }

        @JavascriptInterface
        public boolean openRetroArch() {
            String ra = retroArch();
            Intent i = ra == null ? null : getPackageManager().getLaunchIntentForPackage(ra);
            if (i == null) return false;
            Closer.opened(ArcadeScreen.this, ra);
            startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return true;
        }

        @JavascriptInterface
        public boolean openBluetooth() {
            try { startActivity(new Intent(Settings.ACTION_BLUETOOTH_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true; } catch (Exception e) { return false; }
        }

        /** "auto" turns with the device, "wide" and "up" hold it that way. */
        @JavascriptInterface
        public void setTurn(String how) {
            prefs(ArcadeScreen.this).edit().putString("turn", how).commit();
            runOnUiThread(new Runnable() { public void run() { turnScreen(); } });
        }

        @JavascriptInterface
        public int android() { return android.os.Build.VERSION.SDK_INT; }

        @JavascriptInterface
        public void leave() { runOnUiThread(new Runnable() { public void run() { finish(); } }); }
    }
}
