package io.github.khamphoenix.phoenix;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.List;

/**
 * The home screen. Nearly everything is the web page in assets/index.html; this class shows that page,
 * opens other apps and websites for it, and fetches things from the internet on its behalf.
 * The permissions used are internet access, keeping the radio or a timer going in the background, and, only if the
 * Calorie counter is turned on and somebody taps Scan, the camera.
 */
public class MainActivity extends Activity {
    private static final int BIGGEST_DOWNLOAD = 12 * 1024 * 1024;

    private FrameLayout root;
    private WebView page;        // the home screen: the only page that can reach Bridge
    private WebView browser;     // websites opened from a button, made when first needed
    private LinearLayout pills;  // Home and Back, shown over a website
    private View video;          // a website's full-screen video
    private WebChromeClient.CustomViewCallback videoDone;
    private volatile boolean inFront, browsing;
    private TextView saveRecipe; // shown over a website while looking for recipes
    private PermissionRequest wantsCamera;
    private final PhoneSetup phone = new PhoneSetup();
    private static MainActivity live;      // the one copy that is open
    private boolean backForTimer;
    private boolean spare;                 // this is a second copy, on its way out
    private MusicStick stick;
    private final android.content.BroadcastReceiver appsChanged = new android.content.BroadcastReceiver() {
        @Override
        public void onReceive(android.content.Context c, Intent i) {
            if (!i.getBooleanExtra(Intent.EXTRA_REPLACING, false)) tell("window.onAppsChanged && onAppsChanged()");       // an update isn't a new app
        }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (onlyOne()) return;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root = new FrameLayout(this);
        stick = new MusicStick(getApplicationContext(), new MusicStick.Listener() { public void changed() { tell("window.onStick && onStick()"); } });
        page = new WebView(this);
        page.setBackgroundColor(0xFF0E1116);
        settings(page);
        page.addJavascriptInterface(new Bridge(), "Native");
        page.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                // the home screen never goes anywhere else. Android also asks here about the frame the screensavers are shown in
                return !url.startsWith("file:///android_asset/saver/") && !url.equals("about:blank");
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if ("jukebox.local".equals(r.getUrl().getHost())) return stick.open(r.getUrl().getPath(), r.getRequestHeaders());
                return "icon.local".equals(r.getUrl().getHost()) ? icon(r.getUrl().getLastPathSegment()) : null;
            }
        });
        page.setWebChromeClient(new WebChromeClient() {
            /** The barcode scanner. Android asks the person the first time; nothing else the page could ask for is allowed. */
            @Override
            public void onPermissionRequest(PermissionRequest r) {
                String[] camera = {PermissionRequest.RESOURCE_VIDEO_CAPTURE};
                if (!java.util.Arrays.equals(r.getResources(), camera) || !partOn("calories")) { r.deny(); return; }
                if (checkSelfPermission(android.Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) { r.grant(camera); return; }
                if (wantsCamera != null) wantsCamera.deny();
                wantsCamera = r;
                requestPermissions(new String[]{android.Manifest.permission.CAMERA}, 1);
            }
        });
        root.addView(page);
        setContentView(root);
        page.loadUrl("file:///android_asset/index.html");
        homeFromSetup(getIntent());
        stick.start();
        android.content.IntentFilter f = new android.content.IntentFilter(Intent.ACTION_PACKAGE_ADDED);     // so the page can ask where a new app should go
        f.addAction(Intent.ACTION_PACKAGE_REMOVED);
        f.addDataScheme("package");
        registerReceiver(appsChanged, f);
    }

    /**
     * Android keeps a home screen apart from an ordinary app, so opening Phoenix by its icon, a timer or the computer while it is
     * also the home screen would leave two whole copies running, each with its own sky and timers. Only one is ever kept:
     * the home screen if there is one. True if this copy is the one to go.
     */
    private boolean onlyOne() {
        MainActivity other = live;
        if (other != null && other != this && !other.isFinishing() && !other.isDestroyed()) {
            if (!asHome() && !(other.asHome() && !homeOn())) {        // a home screen that has since been switched off doesn't count
                spare = true;
                other.onNewIntent(getIntent());
                other.toFront(false);
                finish();
                overridePendingTransition(0, 0);
                return true;
            }
            other.finishAndRemoveTask();
        }
        live = this;
        return false;
    }

    private boolean homeOn() { return getPackageManager().getComponentEnabledSetting(homeEntry()) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED; }

    private boolean asHome() { Intent i = getIntent(); return i != null && i.hasCategory(Intent.CATEGORY_HOME); }

    /** Brings this copy forward. A home screen has to be asked for as one, or Android starts a second. */
    private void toFront(boolean timer) {
        Intent i = asHome() ? new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).setPackage(getPackageName()) : new Intent(this, MainActivity.class);
        i.putExtra("timer", timer).putExtra("front", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        try { startActivity(i); } catch (Exception e) { /* it stays where it is */ }
    }

    /** Phoenix Setup on the computer can switch being the home screen on or off: "am start ... --es home on". */
    private void homeFromSetup(Intent i) {
        String want = i.getStringExtra("home");
        if (want != null) offerHome("on".equals(want));
        String music = i.getStringExtra("jukebox");           // and the Jukebox: "--es jukebox on"
        for (String k : new String[]{"recipes", "calories", "arcade"}) {
            String v = i.getStringExtra(k);
            if (v != null) { turnPart(k, "on".equals(v)); tell("window.onExtras && onExtras()"); }
        }
        if (music != null) { stick.turn("on".equals(music)); tell("window.onStick && onStick()"); }
    }

    /* ---- Recipes, Calories and the Arcade are hidden until asked for. Android's own switch for each entry is where that is remembered,
       so Phoenix Setup can see it from the computer as well ---- */

    private ComponentName part(String k) { return new ComponentName(this, "io.github.khamphoenix.phoenix." + ("recipes".equals(k) ? "Recipes" : "arcade".equals(k) ? "Arcade" : "Calories")); }

    private boolean partOn(String k) { return getPackageManager().getComponentEnabledSetting(part(k)) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED; }

    private void turnPart(String k, boolean on) {
        getPackageManager().setComponentEnabledSetting(part(k), on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] what, int[] got) {
        PermissionRequest r = wantsCamera;
        wantsCamera = null;
        if (r == null) return;
        if (got.length > 0 && got[0] == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else r.deny();
    }

    /** The Portal's Home and Back buttons are white, so they can't be seen over a white app. Said the first two times each app is opened. */
    private void wayBack(String pkg) {
        final android.content.SharedPreferences seen = getSharedPreferences("wayback", MODE_PRIVATE);
        int n = seen.getInt(pkg, 0);
        if (n >= 2) return;
        seen.edit().putInt(pkg, n + 1).apply();
        runOnUiThread(new Runnable() { public void run() {
            Toast.makeText(getApplicationContext(), "To come back, tap Home at the top left. It's white, so it can be hard to see.", Toast.LENGTH_LONG).show();
        } });
    }

    /** The Portal's old home screen crashes as soon as it opens if Superframe has been taken off, leaving a black screen. */
    private boolean oldHomeUnsafe() {
        PackageManager pm = getPackageManager();
        String p = "com.facebook.alohaapps.superframe";
        for (String q : new String[]{"com.facebook.portal.aiservice", "com.facebook.alohaservices.player2"})         // turned off by Speed up: put back first, to be safe
            try { if (!pm.getApplicationInfo(q, 0).enabled) return true; } catch (PackageManager.NameNotFoundException e) { /* not on this one */ }
        try { pm.getApplicationInfo(p, PackageManager.MATCH_UNINSTALLED_PACKAGES); } catch (PackageManager.NameNotFoundException e) { return false; }      // this Portal never had it
        try { pm.getApplicationInfo(p, 0); return false; } catch (PackageManager.NameNotFoundException e) { return true; }
    }

    private void offerHome(boolean on) {
        if (!on && oldHomeUnsafe()) {
            android.widget.Toast.makeText(this, "Parts of the old home screen are turned off. Connect it to your computer and use Put the old home back in Phoenix Setup.", android.widget.Toast.LENGTH_LONG).show();
            return;
        }
        getPackageManager().setComponentEnabledSetting(homeEntry(), on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                : PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
    }

    private void settings(WebView v) {
        WebSettings s = v.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);   // many radio stations are still plain http
        s.setTextZoom(100);
    }

    private void tell(final String js) {
        runOnUiThread(new Runnable() {
            public void run() { if (page != null) page.evaluateJavascript(js, null); }
        });
    }

    /* ---------- websites ---------- */

    private void openSite(String url) {
        if (!url.startsWith("https://") && !url.startsWith("http://")) return;
        if (browser == null) {
            browser = new WebView(this);
            browser.setBackgroundColor(0xFF000000);
            settings(browser);
            // streaming sites mistake an app's built-in browser for an unsupported one, so leave off the "; wv" marker
            browser.getSettings().setUserAgentString(browser.getSettings().getUserAgentString().replace("; wv", ""));
            CookieManager.getInstance().setAcceptThirdPartyCookies(browser, true);   // several services sign in on a second address
            browser.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView v, String to) {
                    return !to.startsWith("http://") && !to.startsWith("https://");   // no jumping into other apps
                }

                @Override
                public void onPageFinished(WebView v, String url) { lookForRecipe(false); }
            });
            browser.setWebChromeClient(new WebChromeClient() {
                /** Streaming sites need the device's copy protection to play. Nothing else a site asks for is allowed. */
                @Override
                public void onPermissionRequest(PermissionRequest request) {
                    for (String what : request.getResources()) {
                        if (PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID.equals(what)) { request.grant(new String[]{what}); return; }
                    }
                    request.deny();
                }

                @Override
                public void onShowCustomView(View v, CustomViewCallback done) {
                    if (video != null) { done.onCustomViewHidden(); return; }
                    video = v;
                    videoDone = done;
                    root.addView(v);
                    pills.bringToFront();
                }

                @Override
                public void onHideCustomView() { endVideo(); }
            });
            pills = new LinearLayout(this);
            pills.addView(pill("Home", new View.OnClickListener() { public void onClick(View v) { closeSite(); } }));
            pills.addView(pill("Back", new View.OnClickListener() { public void onClick(View v) { onBackPressed(); } }));
            saveRecipe = pill("", new View.OnClickListener() { public void onClick(View v) { lookForRecipe(true); } });
            saveRecipe.setVisibility(View.GONE);
            pills.addView(saveRecipe);
            root.addView(browser);
            root.addView(pills, new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.START));
        }
        browsing = true;
        browser.setVisibility(View.VISIBLE);
        pills.setVisibility(View.VISIBLE);
        browser.onResume();
        browser.loadUrl(url);
    }

    /* ---- lifting a recipe off a page: recipe sites describe theirs in a standard hidden form (schema.org) for search engines ---- */

    private static final String FIND_RECIPE = "(function(){function find(o,d){if(!o||d>6)return null;"
            + "if(Array.isArray(o)){for(var i=0;i<o.length;i++){var r=find(o[i],d+1);if(r)return r}return null}"
            + "if(typeof o==='object'){var t=o['@type'];if(t==='Recipe'||(Array.isArray(t)&&t.indexOf('Recipe')>=0))return o;"
            + "if(o['@graph'])return find(o['@graph'],d+1);if(o.mainEntity)return find(o.mainEntity,d+1)}return null}"
            + "var s=document.querySelectorAll('script[type=\"application/ld+json\"]');"
            + "for(var i=0;i<s.length;i++){try{var r=find(JSON.parse(s[i].textContent),0);if(r){r.__url=location.href;r.__site=location.hostname.replace(/^www\\./,'');return JSON.stringify(r)}}catch(e){}}"
            + "return ''})()";

    private void openRecipes(String url) {
        openSite(url);
        if (!browsing) return;
        saveRecipe.setText("Open a recipe to save it");
        saveRecipe.setAlpha(0.55f);
        saveRecipe.setVisibility(View.VISIBLE);
    }

    private void lookForRecipe(final boolean save) {
        if (!browsing || saveRecipe.getVisibility() != View.VISIBLE) return;
        browser.evaluateJavascript(FIND_RECIPE, new android.webkit.ValueCallback<String>() {
            @Override
            public void onReceiveValue(String found) {
                boolean has = found != null && found.length() > 4 && found.length() < 2000000;
                saveRecipe.setAlpha(has ? 1f : 0.55f);
                saveRecipe.setText(has ? "Save recipe" : "Open a recipe to save it");
                if (!save) return;
                if (!has) { note("There's no recipe Phoenix can read on this page. Open one recipe first."); return; }
                page.evaluateJavascript("window.onWebRecipe?onWebRecipe(" + found + "):''", new android.webkit.ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String name) {
                        boolean ok = name != null && name.length() > 2 && !name.equals("null");
                        note(ok ? "Saved: " + name.substring(1, name.length() - 1).replace("\\\"", "\"") + ". Tap Home to see it." : "That recipe couldn't be read.");
                    }
                });
            }
        });
    }

    private void note(String s) { Toast.makeText(getApplicationContext(), s, Toast.LENGTH_LONG).show(); }

    private TextView pill(String text, View.OnClickListener tap) {
        float dp = getResources().getDisplayMetrics().density;
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextSize(18);
        t.setTextColor(0xFFF2F4F7);
        t.setPadding((int) (22 * dp), (int) (12 * dp), (int) (22 * dp), (int) (12 * dp));
        GradientDrawable g = new GradientDrawable();
        g.setColor(0xE6171B22);
        g.setCornerRadius(28 * dp);
        g.setStroke((int) (2 * dp), 0xFFF5B544);
        t.setBackground(g);
        t.setOnClickListener(tap);
        LinearLayout.LayoutParams at = new LinearLayout.LayoutParams(-2, -2);
        at.setMargins((int) (14 * dp), 0, 0, (int) (14 * dp));
        t.setLayoutParams(at);
        return t;
    }

    private void endVideo() {
        if (video == null) return;
        root.removeView(video);
        video = null;
        videoDone.onCustomViewHidden();
    }

    private void closeSite() {
        if (!browsing) return;
        endVideo();
        browsing = false;
        if (saveRecipe.getVisibility() == View.VISIBLE) { saveRecipe.setVisibility(View.GONE); tell("window.onRecipeBrowserClosed && onRecipeBrowserClosed()"); }
        browser.loadUrl("about:blank");
        browser.onPause();
        browser.clearHistory();
        browser.setVisibility(View.GONE);
        pills.setVisibility(View.GONE);
    }

    /* ---------- screen behaviour ---------- */

    @Override
    public void onBackPressed() {
        if (video != null) endVideo();
        else if (browsing && browser.canGoBack() && !"about:blank".equals(browser.getUrl())) browser.goBack();
        else if (browsing) closeSite();
        else tell("window.onBack && onBack()");
    }

    @Override
    protected void onNewIntent(Intent i) {       // Home was pressed
        super.onNewIntent(i);
        homeFromSetup(i);
        if (android.hardware.usb.UsbManager.ACTION_USB_DEVICE_ATTACHED.equals(i.getAction())) { stick.attached(); return; }
        if (i.getBooleanExtra("timer", false)) backForTimer = true;        // somebody may be half way through a film
        if (i.getBooleanExtra("timer", false) || i.getBooleanExtra("front", false)) return;
        boolean cooking = browsing && saveRecipe.getVisibility() == View.VISIBLE;
        closeSite();
        if (!cooking) tell("window.onHome && onHome()");       // from a recipe site, back to the recipes
    }

    @Override
    protected void onResume() {
        super.onResume();
        ArcadeScreen.closeLeftOpen();
        ArcadeScreen.putTurnBack(this);          // in case the Home button was pressed during a game
        inFront = true;
        page.onResume();
        tell("window.loadApps && (openedNow(), loadApps(), paintTiles())");   // something may have been installed or removed
        if (!backForTimer) page.postDelayed(tidy, 400);
    }

    @Override
    protected void onStop() {                    // no drawing while nothing of it can be seen. Clocks, timers and the radio carry on
        super.onStop();
        if (!spare && page != null) page.onPause();
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (!spare && page != null) page.onResume();
    }

    /** Back on the home screen: whatever was opened from here is closed, one at a time. */
    private final Runnable tidy = new Runnable() {
        @Override
        public void run() {
            if (!inFront || page == null || !asHome() || Closer.busy()) return;
            atStart();
            boolean sound = ((android.media.AudioManager) getSystemService(AUDIO_SERVICE)).isMusicActive();
            Closer.closeNext(MainActivity.this, sound);
        }
    };

    /** These two start themselves whenever a Portal restarts, and sit in its memory. They are closed once each time. */
    private void atStart() {
        android.content.SharedPreferences p = Closer.prefs(this);
        long started = (System.currentTimeMillis() - android.os.SystemClock.elapsedRealtime()) / 60000L;
        if (!Closer.isOn() || Math.abs(p.getLong("started", 0) - started) <= 2) return;
        if (android.os.SystemClock.elapsedRealtime() < 60000) { page.postDelayed(tidy, 30000); return; }        // let it finish starting first
        p.edit().putLong("started", started).apply();
        Closer.opened(this, "com.amazon.mp3");
        Closer.opened(this, "com.amazon.avod.thirdpartyclient");
    }

    @Override
    protected void onPause() {
        inFront = false;
        backForTimer = false;
        if (page != null) page.removeCallbacks(tidy);
        super.onPause();
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (has) root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    protected void onDestroy() {
        if (spare) { super.onDestroy(); return; }
        unregisterReceiver(appsChanged);
        phone.stop();
        stick.end();
        if (live == this) { live = null; stopService(new Intent(this, KeepAlive.class)); }
        page.destroy();
        page = null;
        if (browser != null) browser.destroy();
        super.onDestroy();
    }

    /* ---------- help for the page ---------- */

    private WebResourceResponse icon(String pkg) {
        try {
            Drawable d = getPackageManager().getApplicationIcon(pkg);
            Bitmap b = Bitmap.createBitmap(144, 144, Bitmap.Config.ARGB_8888);
            d.setBounds(0, 0, 144, 144);
            d.draw(new Canvas(b));
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.PNG, 100, out);
            return new WebResourceResponse("image/png", null, new ByteArrayInputStream(out.toByteArray()));
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", null, 404, "No icon", null, new ByteArrayInputStream(new byte[0]));
        }
    }

    /** Opens a web address, following redirects even from http to https, which Android does not do by itself. */
    private HttpURLConnection connect(String address, boolean songTitles) throws Exception {
        URL url = new URL(address);
        for (int hop = 0; hop < 6; hop++) {
            if (!url.getProtocol().startsWith("http")) break;
            HttpURLConnection c = (HttpURLConnection) url.openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(15000);
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("User-Agent", getPackageName() + "/" + version());
            if (songTitles) c.setRequestProperty("Icy-MetaData", "1");
            int code = c.getResponseCode();
            if (code == 200) return c;
            String next = c.getHeaderField("Location");
            c.disconnect();
            if (code < 300 || code > 399 || next == null) break;
            url = new URL(url, next);
        }
        throw new java.io.IOException("no answer");
    }

    private String version() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "?"; }
    }

    private void answer(String id, String text) {
        tell("onNative(" + JSONObject.quote(id) + "," + (text == null ? "null" : JSONObject.quote(text)) + ")");
    }

    private ComponentName homeEntry() { return new ComponentName(this, "io.github.khamphoenix.phoenix.HomeScreen"); }

    /** Everything the page may ask for. Only the built-in page can reach this; websites cannot. */
    private class Bridge {
        @JavascriptInterface
        public String version() { return MainActivity.this.version(); }

        /** Anything at all making a sound, such as a music app left playing. */
        @JavascriptInterface
        public boolean soundOn() { return ((android.media.AudioManager) getSystemService(AUDIO_SERVICE)).isMusicActive(); }

        @JavascriptInterface
        public boolean inFront() { return inFront && !browsing; }

        @JavascriptInterface
        public void httpGet(final String id, final String address) {
            new Thread(new Runnable() {
                public void run() {
                    String text = null;
                    HttpURLConnection c = null;
                    try {
                        c = connect(address, false);
                        InputStream in = c.getInputStream();
                        ByteArrayOutputStream out = new ByteArrayOutputStream();
                        byte[] buf = new byte[16384];
                        for (int n; (n = in.read(buf)) != -1 && out.size() < BIGGEST_DOWNLOAD; ) out.write(buf, 0, n);
                        text = out.toString("UTF-8");
                    } catch (Exception e) {
                        text = null;
                    } finally {
                        if (c != null) c.disconnect();
                    }
                    answer(id, text);
                }
            }).start();
        }

        /** The song title some stations send in among the sound, every so many bytes. */
        @JavascriptInterface
        public void nowPlaying(final String id, final String address) {
            new Thread(new Runnable() {
                public void run() {
                    String note = null;
                    HttpURLConnection c = null;
                    try {
                        c = connect(address, true);
                        int every = c.getHeaderFieldInt("icy-metaint", 0);
                        java.io.DataInputStream in = new java.io.DataInputStream(c.getInputStream());
                        for (int block = 0; every > 0 && every <= 65536 && block < 3 && note == null; block++) {
                            in.readFully(new byte[every]);
                            byte[] text = new byte[in.readUnsignedByte() * 16];
                            in.readFully(text);
                            if (text.length > 0) note = new String(text, "UTF-8").trim();
                        }
                    } catch (Exception e) {
                        note = null;
                    } finally {
                        if (c != null) c.disconnect();
                    }
                    answer(id, note);
                }
            }).start();
        }

        /** Every app that can be opened, as [{"p": package, "n": name}]. */
        @JavascriptInterface
        public String apps() {
            JSONArray out = new JSONArray();
            java.util.HashSet<String> seen = new java.util.HashSet<String>();
            seen.add(getPackageName());
            PackageManager pm = getPackageManager();
            for (String kind : new String[]{Intent.CATEGORY_LAUNCHER, Intent.CATEGORY_LEANBACK_LAUNCHER}) {
                List<ResolveInfo> found = pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(kind), 0);
                for (ResolveInfo r : found) {
                    if (!seen.add(r.activityInfo.packageName)) continue;
                    try { out.put(new JSONObject().put("p", r.activityInfo.packageName).put("n", String.valueOf(r.loadLabel(pm))).put("x", Closer.mayClose(MainActivity.this, r.activityInfo.packageName))); } catch (Exception e) { /* leave it out */ }
                }
            }
            return out.toString();
        }

        @JavascriptInterface
        public boolean closerOn() { return Closer.isOn(); }

        /** Whether to close apps, which to leave running, and which are for music, each as a list with commas. */
        @JavascriptInterface
        public void closeRules(boolean on, String keep, String music) {
            Closer.prefs(MainActivity.this).edit().putBoolean("on", on).putStringSet("keep", new java.util.HashSet<String>(java.util.Arrays.asList(keep.split(","))))
                    .putStringSet("music", new java.util.HashSet<String>(java.util.Arrays.asList(music.split(",")))).apply();
        }

        @JavascriptInterface
        public boolean openApp(String pkg) {
            try {
                Intent i = getPackageManager().getLaunchIntentForPackage(pkg);
                if (i == null) i = getPackageManager().getLeanbackLaunchIntentForPackage(pkg);
                startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                Closer.opened(MainActivity.this, pkg);
                wayBack(pkg);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void openUrl(final String url) {
            runOnUiThread(new Runnable() { public void run() { openSite(url); } });
        }

        @JavascriptInterface
        public void openSettings(String which) {
            String action = "wifi".equals(which) ? "android.settings.WIFI_SETTINGS" : "home".equals(which) ? "android.settings.HOME_SETTINGS" : "android.settings.SETTINGS";
            for (String a : new String[]{action, "android.settings.SETTINGS"}) {
                try { startActivity(new Intent(a).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return; } catch (Exception e) { /* try the next */ }
            }
        }

        /** 0 to 1, or -1 for whatever the device is set to. Only affects this app's own screen. */
        @JavascriptInterface
        public void brightness(final float level) {
            runOnUiThread(new Runnable() {
                public void run() {
                    WindowManager.LayoutParams p = getWindow().getAttributes();
                    p.screenBrightness = level;
                    getWindow().setAttributes(p);
                }
            });
        }

        /* ---- being the home screen is a separate entry, switched off until the person asks for it ---- */

        @JavascriptInterface
        public void offerHome(boolean on) { MainActivity.this.offerHome(on); }

        @JavascriptInterface
        public String homeState() {
            PackageManager pm = getPackageManager();
            boolean offered = pm.getComponentEnabledSetting(homeEntry()) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED;
            ResolveInfo r = pm.resolveActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), PackageManager.MATCH_DEFAULT_ONLY);
            return "{\"offered\":" + offered + ",\"chosen\":" + (r != null && getPackageName().equals(r.activityInfo.packageName)) + "}";
        }

        /* ---- adding a calendar link from a phone ---- */

        @JavascriptInterface
        public String phoneStart() {
            return phone.start(new PhoneSetup.Sink() { public void got(String json) { tell("onPhone(" + json + ")"); } });
        }

        @JavascriptInterface
        public void phoneStop() { phone.stop(); }

        /* ---- Recipes and Calories ---- */

        @JavascriptInterface
        public String extras() { return "{\"recipes\":" + partOn("recipes") + ",\"calories\":" + partOn("calories") + ",\"arcade\":" + partOn("arcade") + "}"; }

        @JavascriptInterface
        public void extraTurn(String k, boolean on) {
            if (!"recipes".equals(k) && !"calories".equals(k) && !"arcade".equals(k)) return;
            turnPart(k, on);
            tell("onExtras()");
        }

        @JavascriptInterface
        public void openRecipes(final String url) {
            runOnUiThread(new Runnable() { public void run() { MainActivity.this.openRecipes(url); } });
        }

        @JavascriptInterface
        public String barcode(String picture) { return Barcode.read(picture); }

        @JavascriptInterface
        public void openArcade() { startActivity(new Intent(MainActivity.this, ArcadeScreen.class)); }

        /* ---- the Jukebox ---- */

        @JavascriptInterface
        public String stick() { return stick.state(); }

        @JavascriptInterface
        public void stickTurn(final boolean on) { runOnUiThread(new Runnable() { public void run() { stick.turn(on); } }); }

        @JavascriptInterface
        public void stickAgain() { stick.again(); }

        /* ---- radio and timers while another app is showing ---- */

        @JavascriptInterface
        public void keepAlive(boolean on) {
            Intent i = new Intent(MainActivity.this, KeepAlive.class);
            try { if (on) startService(i); else stopService(i); } catch (Exception e) { /* only matters in the background */ }
        }

        /** A timer has finished: come to the front if Android allows it. The sound plays either way. */
        @JavascriptInterface
        public void comeBack() {
            if (inFront) return;
            runOnUiThread(new Runnable() { public void run() { toFront(true); } });
        }
    }
}
