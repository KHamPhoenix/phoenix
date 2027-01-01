package io.github.khamphoenix.phoenix;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * The Jukebox's music, played straight from a memory stick. Off until it is asked for.
 * While a stick is in, a little is read from it every 20 seconds, because many sticks go to sleep when left alone and
 * then stop answering. If one does stop, or is unplugged and put back, it is opened again without anyone having to do anything.
 */
class MusicStick {
    interface Listener { void changed(); }

    private static final int TOUCH_SECONDS = 20, MOST_SONGS = 20000;
    private static final Map<String, String> PLAYS = new HashMap<String, String>();
    static {
        PLAYS.put("mp3", "audio/mpeg"); PLAYS.put("m4a", "audio/mp4"); PLAYS.put("aac", "audio/aac"); PLAYS.put("flac", "audio/flac");
        PLAYS.put("ogg", "audio/ogg"); PLAYS.put("oga", "audio/ogg"); PLAYS.put("opus", "audio/ogg"); PLAYS.put("wav", "audio/wav");
    }

    private final Context ctx;
    private final Listener listener;
    private final String permission;
    private final ScheduledExecutorService work = Executors.newSingleThreadScheduledExecutor();
    private final Object lock = new Object();          // one reader at a time
    private UsbDisk disk;
    private StickFiles files;
    private JSONArray songs = new JSONArray();
    private Map<String, JSONObject> byPath = new HashMap<String, JSONObject>();
    private volatile String state = "off", detail = "";
    private volatile int found, done, cannot, version;
    private long touch;
    private boolean asked, listening, ticking;

    MusicStick(Context c, Listener l) { ctx = c; listener = l; permission = c.getPackageName() + ".STICK"; }

    /* ---- on or off. Android's own switch for the "a stick was plugged in" entry is where this is remembered ---- */

    private ComponentName entry() { return new ComponentName(ctx, "io.github.khamphoenix.phoenix.StickReader"); }

    boolean on() { return ctx.getPackageManager().getComponentEnabledSetting(entry()) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED; }

    void turn(boolean on) {
        ctx.getPackageManager().setComponentEnabledSetting(entry(), on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
        if (on) start(); else stop();
    }

    private final BroadcastReceiver heard = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            if (UsbManager.ACTION_USB_DEVICE_DETACHED.equals(i.getAction())) {
                UsbDevice d = i.getParcelableExtra(UsbManager.EXTRA_DEVICE);
                if (d != null && UsbDisk.faceOf(d) == null) return;
                asked = false;
                soon(0);
            } else soon(600);
        }
    };

    void start() {
        if (!on()) return;
        if (!listening) {
            listening = true;
            IntentFilter f = new IntentFilter(permission);
            f.addAction(UsbManager.ACTION_USB_DEVICE_ATTACHED);
            f.addAction(UsbManager.ACTION_USB_DEVICE_DETACHED);
            ctx.registerReceiver(heard, f);
        }
        if (!ticking) {
            ticking = true;
            work.scheduleWithFixedDelay(new Runnable() { public void run() { touch(); } }, TOUCH_SECONDS, TOUCH_SECONDS, TimeUnit.SECONDS);
        }
        if (state.equals("off")) say("none", "");
        soon(0);
    }

    void stop() {
        if (listening) { listening = false; ctx.unregisterReceiver(heard); }
        say("off", "");
        close();
    }

    void end() { stop(); work.shutdownNow(); }

    void again() { asked = false; soon(0); }

    /** Plugging a stick in while Phoenix is allowed to use it by default. */
    void attached() { soon(400); }

    private void soon(int ms) {
        try { work.schedule(new Runnable() { public void run() { connect(); } }, ms, TimeUnit.MILLISECONDS); } catch (Exception e) { /* closing down */ }
    }

    private void say(String s, String more) { state = s; detail = more; listener.changed(); }

    private UsbDevice stick() {
        for (UsbDevice d : ((UsbManager) ctx.getSystemService(Context.USB_SERVICE)).getDeviceList().values()) if (UsbDisk.faceOf(d) != null) return d;
        return null;
    }

    private void connect() {
        if (!listening) return;
        try {
            UsbDevice d = stick();
            if (d == null) { close(); if (!state.equals("none")) say("none", ""); return; }
            synchronized (lock) { if (files != null) { if (alive()) return; } }
            close();
            UsbManager um = (UsbManager) ctx.getSystemService(Context.USB_SERVICE);
            if (!um.hasPermission(d)) {
                if (asked) { say("refused", ""); return; }
                asked = true;
                say("asking", "");
                um.requestPermission(d, PendingIntent.getBroadcast(ctx, 0, new Intent(permission).setPackage(ctx.getPackageName()), PendingIntent.FLAG_UPDATE_CURRENT));
                return;
            }
            say("opening", "");
            UsbDisk k = new UsbDisk(um, d);
            StickFiles f;
            try { f = new StickFiles(k); } catch (IOException e) { k.close(); throw e; }
            synchronized (lock) { disk = k; files = f; }
            read(f);
        } catch (StickFiles.WrongFormat e) {
            say("format", e.getMessage());
        } catch (Exception e) {
            close();
            if (listening) say(stick() == null ? "none" : "error", String.valueOf(e.getMessage()));
        }
    }

    private boolean alive() {        // call with the lock held
        try {
            touch = (touch + 7919 * 64) % Math.max(1, disk.blocks() - 8);      // somewhere different each time, so it can't be answered from the stick's own memory
            disk.read(touch, 1, new byte[disk.size()], 0);
            return true;
        } catch (Exception e) { return false; }
    }

    private void touch() {
        if (!listening) return;
        boolean ok;
        synchronized (lock) { ok = files != null && alive(); }
        if (!ok && !state.equals("format") && !state.equals("refused") && !state.equals("asking")) connect();
    }

    private void close() {
        synchronized (lock) { if (disk != null) disk.close(); disk = null; files = null; }
    }

    /* ---- finding the songs ---- */

    private void read(StickFiles f) throws Exception {
        found = done = cannot = 0;
        say("reading", "");
        File keep = new File(ctx.getFilesDir(), "stick-" + f.id + ".json");
        Map<String, JSONObject> known = new HashMap<String, JSONObject>();
        try { JSONArray a = new JSONArray(text(new FileInputStream(keep))); for (int i = 0; i < a.length(); i++) known.put(a.getJSONObject(i).getString("id"), a.getJSONObject(i)); } catch (Exception e) { /* a stick not seen before */ }
        JSONArray out = new JSONArray();
        Map<String, JSONObject> paths = new HashMap<String, JSONObject>();
        boolean listed = catalog(f, out, paths);
        List<String> all = new ArrayList<String>();
        walk(f, "", all, listed, 0);
        found = all.size();
        listener.changed();
        long told = System.currentTimeMillis();
        for (String p : all) {
            StickFiles.Item i = item(f, p);
            JSONObject o = known.get(p);
            if (o == null || o.optLong("z") != i.size) o = song(f, p, i);
            out.put(o); paths.put(p, o);
            done++;
            if (System.currentTimeMillis() - told > 1000) { told = System.currentTimeMillis(); listener.changed(); }
        }
        synchronized (lock) { songs = out; byPath = paths; version++; }
        if (!all.isEmpty()) try { FileOutputStream o = new FileOutputStream(keep); JSONArray mine = new JSONArray(); for (String p : all) mine.put(paths.get(p)); o.write(mine.toString().getBytes("UTF-8")); o.close(); } catch (Exception e) { /* it will just take longer next time */ }
        say(out.length() == 0 ? "empty" : "ready", f.format());
    }

    private StickFiles.Item item(StickFiles f, String p) throws IOException { synchronized (lock) { return f.find(p); } }

    private void walk(StickFiles f, String folder, List<String> out, boolean listed, int deep) throws IOException {
        List<StickFiles.Item> in;
        synchronized (lock) { in = new ArrayList<StickFiles.Item>(f.list(folder).values()); }
        for (StickFiles.Item i : in) {
            if (out.size() >= MOST_SONGS) return;
            if (i.name.startsWith(".") || i.name.startsWith("$") || i.name.equalsIgnoreCase("System Volume Information")) continue;
            String p = folder.isEmpty() ? i.name : folder + "/" + i.name;
            if (i.dir) { if (deep < 12 && !(listed && p.equalsIgnoreCase("Jukebox"))) walk(f, p, out, listed, deep + 1); continue; }
            String kind = kind(p);
            if (PLAYS.containsKey(kind)) out.add(p); else if (kind.equals("wma") || kind.equals("aif") || kind.equals("aiff") || kind.equals("m4p") || kind.equals("ape")) cannot++;
        }
    }

    private static String kind(String p) { return p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT); }
    private static String link(String p) { return Uri.encode(p, "/"); }

    private JSONObject song(final StickFiles f, String p, final StickFiles.Item i) throws Exception {
        SongTags t = null;
        try {
            t = SongTags.of(new SongTags.Source() { public int read(long pos, byte[] b, int at, int n) throws IOException { synchronized (lock) { return f.read(i, pos, b, at, n); } } }, i.size);
        } catch (IOException e) { synchronized (lock) { if (files != f || !alive()) throw e; } }     // one bad file is fine; a stick that has gone isn't
        JSONObject o = new JSONObject().put("id", p).put("z", i.size).put("f", link(p));
        String[] at = p.split("/");
        String name = at[at.length - 1].replaceAll("\\.[^.]*$", "").replace('_', ' ').replaceAll("^\\d{1,3}\\s*[-.) ]\\s*(?=\\S)", "").trim();
        String title = t == null ? "" : t.title, artist = t == null ? "" : t.artist, album = t == null ? "" : t.album;
        if (title.isEmpty()) {
            int dash = name.indexOf(" - ");
            if (artist.isEmpty() && dash > 0) { artist = name.substring(0, dash).trim(); title = name.substring(dash + 3).trim(); } else title = name;
        }
        if (album.isEmpty() && at.length > 2) album = at[at.length - 2];
        if (artist.isEmpty() && at.length > 2) artist = at[at.length - 3];
        o.put("t", title).put("a", artist.isEmpty() ? "Unknown artist" : artist).put("al", album);
        if (t != null) {
            o.put("y", t.year).put("g", t.style).put("aa", t.band);
            if (t.seconds > 0) o.put("d", t.seconds);
            if (t.artLen > 0) o.put("art", "~art/" + link(p)).put("ao", t.artAt).put("an", t.artLen).put("at", t.artType);
        }
        if (!o.has("art") && at.length > 1) {
            String dir = p.substring(0, p.lastIndexOf('/'));
            for (String n : new String[]{"cover.jpg", "folder.jpg", "cover.png", "front.jpg", "album.jpg"}) {
                StickFiles.Item c = item(f, dir + "/" + n);
                if (c != null && !c.dir) { o.put("art", link(dir + "/" + c.name)); break; }
            }
        }
        return o;
    }

    /** A stick can also carry a ready-made list: Jukebox/catalog.json. */
    private boolean catalog(StickFiles f, JSONArray out, Map<String, JSONObject> paths) {
        try {
            StickFiles.Item c = item(f, "Jukebox/catalog.json");
            if (c == null || c.size > 20 * 1024 * 1024) return false;
            byte[] b = new byte[(int) c.size];
            synchronized (lock) { for (int n, at = 0; at < b.length && (n = f.read(c, at, b, at, Math.min(65536, b.length - at))) > 0; ) at += n; }
            JSONArray a = new JSONArray(new String(b, "UTF-8"));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                String p = "Jukebox/" + o.getString("f");
                o.put("id", p).put("f", link(p));
                if (!o.optString("art").isEmpty()) o.put("art", link("Jukebox/" + o.getString("art")));
                out.put(o); paths.put(p, o);
            }
            return a.length() > 0;
        } catch (Exception e) { return false; }
    }

    /* ---- what the page asks for ---- */

    String state() {
        try {
            return new JSONObject().put("on", on()).put("state", state).put("detail", detail).put("found", found).put("done", done).put("cannot", cannot).put("songs", songs.length()).put("version", version).toString();
        } catch (Exception e) { return "{}"; }
    }

    private static WebResourceResponse none() { return new WebResourceResponse("text/plain", null, 404, "Not there", allow(), new ByteArrayInputStream(new byte[0])); }
    private static Map<String, String> allow() { Map<String, String> h = new HashMap<String, String>(); h.put("Access-Control-Allow-Origin", "*"); return h; }

    /** https://jukebox.local/~songs is the list, ~art/... the cover inside a song, anything else a file on the stick. */
    WebResourceResponse open(String path, Map<String, String> asks) {
        try {
            path = path.replaceFirst("^/+", "");
            if (path.equals("~songs")) { String list; synchronized (lock) { list = songs.toString(); } Map<String, String> h = allow(); h.put("Cache-Control", "no-store"); return new WebResourceResponse("application/json", "UTF-8", 200, "OK", h, new ByteArrayInputStream(list.getBytes("UTF-8"))); }
            StickFiles f;
            StickFiles.Item i;
            JSONObject o = null;
            synchronized (lock) {
                f = files;
                if (path.startsWith("~art/")) { path = path.substring(5); o = byPath.get(path); if (o == null) return none(); }
                i = f == null ? null : f.find(path);
            }
            if (i == null || i.dir) return none();
            if (o != null) return new WebResourceResponse(o.getString("at"), null, 200, "OK", allow(), new Part(f, i, o.getLong("ao"), o.getLong("ao") + o.getLong("an") - 1));
            String type = PLAYS.get(kind(path));
            if (type == null) type = kind(path).equals("png") ? "image/png" : kind(path).equals("jpg") || kind(path).equals("jpeg") ? "image/jpeg" : null;
            if (type == null) return none();                    // only music and covers, whatever else is on the stick
            long from = 0, to = i.size - 1;
            String range = null;
            if (asks != null) for (Map.Entry<String, String> e : asks.entrySet()) if ("range".equalsIgnoreCase(e.getKey())) range = e.getValue();
            boolean part = range != null && range.matches("bytes=\\d+-\\d*");
            if (part) { String[] r = range.substring(6).split("-"); from = Long.parseLong(r[0]); if (r.length > 1) to = Math.min(to, Long.parseLong(r[1])); if (from > to) return none(); }
            Map<String, String> h = allow();
            h.put("Accept-Ranges", "bytes");
            h.put("Content-Length", String.valueOf(to - from + 1));
            if (part) h.put("Content-Range", "bytes " + from + "-" + to + "/" + i.size);
            return new WebResourceResponse(type, null, part ? 206 : 200, part ? "Partial Content" : "OK", h, new Part(f, i, from, to));
        } catch (Exception e) { return none(); }
    }

    private class Part extends InputStream {
        private final StickFiles f;
        private final StickFiles.Item i;
        private final long end;
        private long pos;
        Part(StickFiles f, StickFiles.Item i, long from, long to) { this.f = f; this.i = i; pos = from; end = to; }
        @Override public int read() throws IOException { byte[] b = new byte[1]; return read(b, 0, 1) < 0 ? -1 : b[0] & 255; }
        @Override public int read(byte[] b, int at, int n) throws IOException {
            if (pos > end) return -1;
            if (n == 0) return 0;
            synchronized (lock) {
                if (files != f) throw new IOException("the stick has gone");
                n = f.read(i, pos, b, at, (int) Math.min(Math.min(n, 65536), end - pos + 1));
            }
            if (n > 0) pos += n;
            return n;
        }
    }

    private static String text(InputStream in) throws IOException {
        java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
        byte[] b = new byte[16384];
        for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
        in.close();
        return o.toString("UTF-8");
    }
}
