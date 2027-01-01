package io.github.khamphoenix.phoenix;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Finds files on a memory stick formatted as FAT32, FAT16 or exFAT. It can only read: there is no code here that writes,
 * so a stick can never be harmed by being plugged in.
 */
class StickFiles {
    /** The stick itself, as numbered blocks. */
    interface Blocks {
        int size();
        void read(long block, int count, byte[] out, int at) throws IOException;
    }

    /** Something is plugged in and working, but it isn't laid out in a way this can read. */
    static class WrongFormat extends IOException {
        WrongFormat(String what) { super(what); }
    }

    static class Item {
        String name = "";
        boolean dir;
        long size;
        private long first;          // first cluster
        private boolean solid;       // exFAT: all in one piece, with no chain to follow
        private long[] runs;         // pairs: cluster, how many; worked out when first needed
    }

    private static final int PAGE = 4096;
    private final Blocks disk;
    private final Map<Long, byte[]> pages = new LinkedHashMap<Long, byte[]>(64, 0.75f, true) {
        @Override protected boolean removeEldestEntry(Map.Entry<Long, byte[]> e) { return size() > 64; }
    };
    private final Map<String, Map<String, Item>> folders = new HashMap<String, Map<String, Item>>();
    private final Item root = new Item();
    private long start, fatAt, dataAt, rootAt, clusters;
    private int cluster, rootBytes, kind;       // kind: 16, 32, or 64 for exFAT
    String id = "";

    StickFiles(Blocks disk) throws IOException {
        this.disk = disk;
        byte[] b = new byte[512];
        raw(0, b, 0, 512);
        boolean ntfs = false;
        if (!open(0, b)) {
            ntfs = is(b, 3, "NTFS");
            List<Long> parts = new ArrayList<Long>();
            if (u8(b, 510) == 0x55 && u8(b, 511) == 0xAA) for (int i = 0; i < 4; i++) {
                int type = u8(b, 450 + i * 16);
                if (type == 0xEE) { byte[] g = new byte[16384]; raw(2L * disk.size(), g, 0, g.length); for (int k = 0; k < 128; k++) if (u32(g, k * 128) != 0) parts.add(u64(g, k * 128 + 32)); }
                else if (type != 0) parts.add(u32(b, 454 + i * 16));
            }
            boolean ok = false;
            for (long p : parts) {
                raw(p * disk.size(), b, 0, 512);
                if (open(p * disk.size(), b)) { ok = true; break; }
                if (is(b, 3, "NTFS")) ntfs = true;
            }
            if (!ok) throw new WrongFormat(ntfs ? "ntfs" : "unknown");
        }
        root.dir = true;
    }

    private boolean open(long at, byte[] b) {
        if (u8(b, 510) != 0x55 || u8(b, 511) != 0xAA) return false;
        if (is(b, 3, "EXFAT   ")) {
            int sector = 1 << u8(b, 108);
            kind = 64; start = at; cluster = sector << u8(b, 109);
            fatAt = at + u32(b, 80) * sector; dataAt = at + u32(b, 88) * sector; clusters = u32(b, 92); root.first = u32(b, 96);
            id = Long.toHexString(u32(b, 100));
            return true;
        }
        int sector = u16(b, 11), per = u8(b, 13), fats = u8(b, 16);
        if ((u8(b, 0) != 0xEB && u8(b, 0) != 0xE9) || sector < 512 || sector > 4096 || Integer.bitCount(sector) != 1 || per == 0 || Integer.bitCount(per) != 1 || fats < 1 || fats > 2) return false;
        long fat = u16(b, 22) != 0 ? u16(b, 22) : u32(b, 36), total = u16(b, 19) != 0 ? u16(b, 19) : u32(b, 32);
        rootBytes = u16(b, 17) * 32;
        long data = u16(b, 14) + fats * fat + (rootBytes + sector - 1) / sector;
        clusters = (total - data) / per;
        if (fat == 0 || total <= data || clusters < 4085) return false;
        kind = clusters < 65525 ? 16 : 32;
        start = at; cluster = sector * per; fatAt = at + (long) u16(b, 14) * sector; dataAt = at + data * sector; rootAt = fatAt + fats * fat * sector;
        root.first = kind == 32 ? u32(b, 44) : 0;
        id = Long.toHexString(u32(b, kind == 32 ? 67 : 39));
        return true;
    }

    String format() { return kind == 64 ? "exFAT" : "FAT" + kind; }

    /** Everything in a folder, by name. "" is the top. */
    Map<String, Item> list(String folder) throws IOException {
        Map<String, Item> have = folders.get(folder);
        if (have != null) return have;
        Item d = find(folder);
        Map<String, Item> out = new LinkedHashMap<String, Item>();
        if (d != null && d.dir) { if (kind == 64) exfat(contents(d), out); else fat(contents(d), out); }
        folders.put(folder, out);
        return out;
    }

    Item find(String path) throws IOException {
        if (path.isEmpty()) return root;
        int cut = path.lastIndexOf('/');
        Map<String, Item> in = list(cut < 0 ? "" : path.substring(0, cut));
        String want = path.substring(cut + 1);
        Item i = in.get(want);
        if (i == null) for (Map.Entry<String, Item> e : in.entrySet()) if (e.getKey().equalsIgnoreCase(want)) return e.getValue();
        return i;
    }

    /** Reads part of a file. Gives back how much there was, or -1 past the end. */
    int read(Item f, long pos, byte[] out, int at, int len) throws IOException {
        if (pos >= f.size) return -1;
        len = (int) Math.min(len, f.size - pos);
        long[] r = runs(f);
        long from = 0;
        int done = 0;
        for (int i = 0; i < r.length && done < len; i += 2) {
            long bytes = r[i + 1] * cluster;
            if (pos + done < from + bytes) {
                long in = pos + done - from;
                int n = (int) Math.min(len - done, bytes - in);
                raw(dataAt + (r[i] - 2) * cluster + in, out, at + done, n);
                done += n;
            }
            from += bytes;
        }
        if (done < len) throw new IOException("file ends early");
        return done;
    }

    private byte[] contents(Item d) throws IOException {
        if (d == root && kind == 16) { byte[] b = new byte[rootBytes]; raw(rootAt, b, 0, b.length); return b; }
        long[] r = runs(d);
        long all = 0;
        for (int i = 1; i < r.length; i += 2) all += r[i] * cluster;
        if (all > 16 * 1024 * 1024) throw new IOException("folder too big");
        byte[] b = new byte[(int) all];
        int at = 0;
        for (int i = 0; i < r.length; i += 2) { int n = (int) (r[i + 1] * cluster); raw(dataAt + (r[i] - 2) * cluster, b, at, n); at += n; }
        return b;
    }

    private long[] runs(Item f) throws IOException {
        if (f.runs != null) return f.runs;
        if (f.first < 2) return f.runs = new long[0];
        if (f.solid) return f.runs = new long[]{f.first, (f.size + cluster - 1) / cluster};
        List<Long> r = new ArrayList<Long>();
        long c = f.first, begin = c, count = 1, steps = 0;
        while (true) {
            long next = next(c);
            if (++steps > clusters) throw new IOException("the stick's file table goes round in circles");
            if (next == c + 1) { c = next; count++; continue; }
            r.add(begin); r.add(count);
            if (next < 2 || next >= clusters + 2) break;
            c = begin = next; count = 1;
        }
        long[] a = new long[r.size()];
        for (int i = 0; i < a.length; i++) a[i] = r.get(i);
        return f.runs = a;
    }

    private long next(long c) throws IOException {
        int w = kind == 16 ? 2 : 4;
        long at = fatAt + c * w, page = at / PAGE;
        byte[] p = pages.get(page);
        if (p == null) { p = new byte[PAGE]; raw(page * PAGE, p, 0, PAGE); pages.put(page, p); }
        int o = (int) (at % PAGE);
        if (w == 2) { int v = u16(p, o); return v >= 0xFFF0 ? 0 : v; }
        long v = u32(p, o);
        if (kind == 32) v &= 0x0FFFFFFF;
        return v;
    }

    private void fat(byte[] b, Map<String, Item> out) {
        StringBuilder name = new StringBuilder();
        for (int i = 0; i + 32 <= b.length; i += 32) {
            int c = u8(b, i), flags = u8(b, i + 11);
            if (c == 0) break;
            if (c == 0xE5) { name.setLength(0); continue; }
            if (flags == 0x0F) {                    // a piece of the long name; the pieces come last one first
                if ((c & 0x40) != 0) name.setLength(0);
                StringBuilder s = new StringBuilder();
                for (int k : new int[]{1, 3, 5, 7, 9, 14, 16, 18, 20, 22, 24, 28, 30}) { char ch = (char) u16(b, i + k); if (ch == 0) break; s.append(ch); }
                name.insert(0, s);
                continue;
            }
            if ((flags & 8) != 0) { name.setLength(0); continue; }
            Item f = new Item();
            if (name.length() == 0) {
                StringBuilder s = new StringBuilder(text(b, i, 8).trim());
                String ext = text(b, i + 8, 3).trim();
                if (!ext.isEmpty()) s.append('.').append(ext);
                name.append(s.toString().toLowerCase(java.util.Locale.ROOT));
            }
            f.name = name.toString(); name.setLength(0);
            if (f.name.equals(".") || f.name.equals("..")) continue;
            f.dir = (flags & 16) != 0; f.size = u32(b, i + 28); f.first = (long) u16(b, i + 20) << 16 | u16(b, i + 26);
            if (kind == 16) f.first &= 0xFFFF;
            out.put(f.name, f);
        }
    }

    private void exfat(byte[] b, Map<String, Item> out) {
        for (int i = 0; i + 32 <= b.length; i += 32) {
            int type = u8(b, i);
            if (type == 0) break;
            if (type != 0x85) continue;
            int more = u8(b, i + 1);
            if (i + 32 * (more + 1) > b.length || more < 2 || u8(b, i + 32) != 0xC0) continue;
            Item f = new Item();
            f.dir = (u8(b, i + 4) & 16) != 0;
            int s = i + 32, letters = u8(b, s + 3);
            f.solid = (u8(b, s + 1) & 2) != 0; f.first = u32(b, s + 20); f.size = u64(b, s + 24);
            StringBuilder n = new StringBuilder();
            for (int k = 2; k <= more; k++) for (int c = 0; c < 15 && n.length() < letters; c++) n.append((char) u16(b, i + k * 32 + 2 + c * 2));
            f.name = n.toString();
            out.put(f.name, f);
            i += more * 32;
        }
    }

    /** Any bytes from anywhere, whatever size the stick's own blocks are. */
    private void raw(long pos, byte[] out, int at, int len) throws IOException {
        int s = disk.size();
        long block = pos / s;
        int skip = (int) (pos % s);
        if (skip == 0 && len % s == 0) { disk.read(block, len / s, out, at); return; }
        if (skip == 0 && len > s) { int n = len / s; disk.read(block, n, out, at); raw(pos + (long) n * s, out, at + n * s, len - n * s); return; }
        byte[] one = new byte[(skip + len + s - 1) / s * s];
        disk.read(block, one.length / s, one, 0);
        System.arraycopy(one, skip, out, at, len);
    }

    static int u8(byte[] b, int i) { return b[i] & 255; }
    static int u16(byte[] b, int i) { return u8(b, i) | u8(b, i + 1) << 8; }
    static long u32(byte[] b, int i) { return u16(b, i) | (long) u16(b, i + 2) << 16; }
    static long u64(byte[] b, int i) { return u32(b, i) | u32(b, i + 4) << 32; }
    static boolean is(byte[] b, int at, String s) { return text(b, at, s.length()).equals(s); }
    static String text(byte[] b, int at, int n) { return at < 0 || at + n > b.length ? "" : new String(b, at, n, java.nio.charset.Charset.forName("ISO-8859-1")); }
}
