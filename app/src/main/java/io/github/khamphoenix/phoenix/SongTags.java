package io.github.khamphoenix.phoenix;

import java.io.IOException;
import java.nio.charset.Charset;

/** Reads the title, artist, album, year, style and cover that are written inside music files: MP3, M4A, FLAC, OGG and Opus. */
class SongTags {
    String title = "", artist = "", album = "", year = "", style = "", band = "", artType = "";
    long artAt, artLen;             // where the cover is inside the file, so it never has to be copied out
    int seconds;

    interface Source { int read(long pos, byte[] out, int at, int len) throws IOException; }

    private static final Charset LATIN = Charset.forName("ISO-8859-1"), UTF8 = Charset.forName("UTF-8");
    private static final String[] STYLES = ("Blues,Classic Rock,Country,Dance,Disco,Funk,Grunge,Hip-Hop,Jazz,Metal,New Age,Oldies,Other,Pop,R&B,Rap,Reggae,Rock,Techno,Industrial,Alternative,Ska,Death Metal,Pranks,Soundtrack,Euro-Techno,Ambient,Trip-Hop,Vocal,Jazz+Funk,Fusion,Trance,Classical,Instrumental,Acid,House,Game,Sound Clip,Gospel,Noise,Alternative Rock,Bass,Soul,Punk,Space,Meditative,Instrumental Pop,Instrumental Rock,Ethnic,Gothic,Darkwave,Techno-Industrial,Electronic,Pop-Folk,Eurodance,Dream,Southern Rock,Comedy,Cult,Gangsta,Top 40,Christian Rap,Pop/Funk,Jungle,Native American,Cabaret,New Wave,Psychedelic,Rave,Showtunes,Trailer,Lo-Fi,Tribal,Acid Punk,Acid Jazz,Polka,Retro,Musical,Rock & Roll,Hard Rock").split(",");

    private final Source src;
    private final long size;
    private byte[] near = new byte[0];     // the last stretch read, as tags are read in many small steps
    private long nearAt;

    private SongTags(Source s, long size) { src = s; this.size = size; }

    static SongTags of(Source s, long size) throws IOException {
        SongTags t = new SongTags(s, size);
        try { t.look(); } catch (RuntimeException e) { /* a damaged tag: keep whatever was understood before it */ }
        t.tidy();
        return t;
    }

    private byte[] get(long pos, int n) throws IOException {
        if (pos < 0 || n < 0 || n > 8 * 1024 * 1024 || pos + n > size) throw new IndexOutOfBoundsException();
        if (pos < nearAt || pos + n > nearAt + near.length) {
            int want = (int) Math.min(Math.max(n, 16384), size - pos), got = 0;
            byte[] b = new byte[want];
            while (got < want) { int k = src.read(pos + got, b, got, want - got); if (k <= 0) throw new IndexOutOfBoundsException(); got += k; }
            near = b; nearAt = pos;
        }
        byte[] out = new byte[n];
        System.arraycopy(near, (int) (pos - nearAt), out, 0, n);
        return out;
    }

    private void look() throws IOException {
        long at = 0;
        String head = new String(get(0, 12), LATIN);
        if (head.startsWith("ID3")) { at = id3(); if (at + 4 <= size) head = new String(get(at, 4), LATIN); }
        if (head.startsWith("fLaC")) flac(at + 4);
        else if (head.startsWith("OggS")) ogg();
        else if (head.startsWith("ftyp", 4)) mp4(0, size, "");
        else if (title.isEmpty() && size > 128) {
            byte[] b = get(size - 128, 128);
            if (b[0] == 'T' && b[1] == 'A' && b[2] == 'G') { title = old(b, 3); if (artist.isEmpty()) artist = old(b, 33); if (album.isEmpty()) album = old(b, 63); if (style.isEmpty() && (b[127] & 255) < STYLES.length) style = STYLES[b[127] & 255]; }
        }
    }
    private static String old(byte[] b, int at) { String s = new String(b, at, 30, LATIN); int z = s.indexOf(0); return (z < 0 ? s : s.substring(0, z)).trim(); }

    /* ---- MP3 ---- */
    private long id3() throws IOException {
        byte[] h = get(0, 10);
        int v = h[3], flags = h[5] & 255;
        long end = 10 + safe(h, 6), p = 10;
        if (v >= 3 && (flags & 64) != 0) p += v == 4 ? safe(get(p, 4), 0) : 4 + big(get(p, 4), 0, 4);
        boolean stuffed = (flags & 128) != 0;
        int hl = v == 2 ? 6 : 10;
        while (p + hl < end) {
            byte[] f = get(p, hl);
            if (f[0] == 0) break;
            String id = new String(f, 0, v == 2 ? 3 : 4, LATIN);
            long n = v == 2 ? big(f, 3, 3) : v == 4 ? safe(f, 4) : big(f, 4, 4);
            if (v == 4 && p + 10 + n < end && n > 127 && !frameAt(p + 10 + n, end) && frameAt(p + 10 + big(f, 4, 4), end)) n = big(f, 4, 4);   // some programs write these sizes the old way
            long body = p + hl;
            if (n <= 0 || body + n > end) break;
            int extra = v == 4 && (f[9] & 1) != 0 ? 4 : 0;
            boolean packed = v == 4 ? (f[9] & 12) != 0 : v == 3 && (f[9] & 192) != 0;
            if (!packed) {
                if (id.charAt(0) == 'T' && n < 20000) {
                    String s = words(get(body + extra, (int) n - extra));
                    if (id.equals("TIT2") || id.equals("TT2")) title = s;
                    else if (id.equals("TPE1") || id.equals("TP1")) artist = s;
                    else if (id.equals("TPE2") || id.equals("TP2")) band = s;
                    else if (id.equals("TALB") || id.equals("TAL")) album = s;
                    else if (id.equals("TCON") || id.equals("TCO")) style = s;
                    else if (id.equals("TYER") || id.equals("TYE") || id.equals("TDRC") || year.isEmpty() && id.equals("TDOR")) year = s;
                } else if ((id.equals("APIC") || id.equals("PIC")) && artLen == 0 && !stuffed) picture(body + extra, n - extra, v == 2);
            }
            p = body + n;
        }
        return end;
    }
    private boolean frameAt(long p, long end) throws IOException {
        if (p == end) return true;
        if (p + 10 > end) return false;
        byte[] b = get(p, 4);
        if (b[0] == 0) return true;
        for (byte c : b) if (!(c >= 'A' && c <= 'Z' || c >= '0' && c <= '9')) return false;
        return true;
    }
    private void picture(long at, long n, boolean short2) throws IOException {
        byte[] b = get(at, (int) Math.min(n, 600));
        int i = 1, enc = b[0];
        String mime;
        if (short2) { mime = new String(b, 1, 3, LATIN); i = 4; } else { while (b[i] != 0) i++; mime = new String(b, 1, i - 1, LATIN); i++; }
        i++;                                              // what kind of picture it is
        if (enc == 1 || enc == 2) { while (b[i] != 0 || b[i + 1] != 0) i += 2; i += 2; } else { while (b[i] != 0) i++; i++; }
        art(at + i, n - i, mime);
    }
    private static String words(byte[] b) {
        if (b.length < 2) return "";
        Charset c = b[0] == 3 ? UTF8 : b[0] == 2 ? Charset.forName("UTF-16BE") : b[0] == 1 ? Charset.forName("UTF-16") : LATIN;
        String s = new String(b, 1, b.length - 1, c);
        while (s.startsWith("\0")) s = s.substring(1);
        int z = s.indexOf(0);                             // several artists: the first is enough
        return (z < 0 ? s : s.substring(0, z)).replace("\uFEFF", "").trim();
    }

    /* ---- FLAC, OGG and Opus ---- */
    private void flac(long p) throws IOException {
        for (int k = 0; k < 64; k++) {
            byte[] h = get(p, 4);
            int type = h[0] & 127;
            long n = big(h, 1, 3);
            p += 4;
            if (type == 0) { byte[] b = get(p, 18); long rate = big(b, 10, 3) >> 4, count = (long) (b[13] & 15) << 32 | big(b, 14, 4); if (rate > 0) seconds = (int) (count / rate); }
            if (type == 4) comments(get(p, (int) n), 0);
            if (type == 6 && artLen == 0) { byte[] b = get(p, (int) Math.min(n, 2000)); int m = (int) big(b, 4, 4), d = (int) big(b, 8 + m, 4), i = 12 + m + d + 16; art(p + i + 4, big(b, i, 4), new String(b, 8, m, LATIN)); }
            p += n;
            if ((h[0] & 128) != 0) return;
        }
    }
    private void ogg() throws IOException {
        java.io.ByteArrayOutputStream all = new java.io.ByteArrayOutputStream();
        long p = 0;
        while (p + 27 < size && all.size() < 200000) {
            byte[] h = get(p, 27);
            if (h[0] != 'O' || h[1] != 'g') break;
            int n = h[26] & 255, len = 0;
            byte[] seg = get(p + 27, n);
            for (byte s : seg) len += s & 255;
            all.write(get(p + 27 + n, len), 0, len);
            p += 27 + n + len;
        }
        String s = new String(all.toByteArray(), LATIN);
        int a = s.indexOf("\u0003vorbis"), b = s.indexOf("OpusTags");
        if (a >= 0) comments(all.toByteArray(), a + 7); else if (b >= 0) comments(all.toByteArray(), b + 8);
    }
    private void comments(byte[] b, int i) {
        i += 4 + (int) StickFiles.u32(b, i);
        long n = StickFiles.u32(b, i);
        i += 4;
        for (; n > 0; n--) {
            int len = (int) StickFiles.u32(b, i);
            i += 4;
            if (len < 0 || i + len > b.length) return;
            if (len < 20000) {
                String s = new String(b, i, len, UTF8);
                int e = s.indexOf('=');
                if (e > 0) {
                    String k = s.substring(0, e).toUpperCase(java.util.Locale.ROOT), v = s.substring(e + 1).trim();
                    if (k.equals("TITLE")) title = v; else if (k.equals("ARTIST")) { if (artist.isEmpty()) artist = v; } else if (k.equals("ALBUM")) album = v; else if (k.equals("ALBUMARTIST")) band = v;
                    else if (k.equals("DATE") || k.equals("YEAR")) year = v; else if (k.equals("GENRE") && style.isEmpty()) style = v;
                }
            }
            i += len;
        }
    }

    /* ---- M4A ---- */
    private void mp4(long p, long end, String in) throws IOException {
        while (p + 8 <= end) {
            byte[] h = get(p, 8);
            long n = big(h, 0, 4);
            int hl = 8;
            String id = new String(h, 4, 4, LATIN);
            if (n == 1) { n = big(get(p + 8, 8), 0, 8); hl = 16; } else if (n == 0) n = end - p;
            if (n < hl || p + n > end) return;
            long b = p + hl;
            if (id.equals("moov") || id.equals("udta") || id.equals("ilst")) mp4(b, p + n, id);
            else if (id.equals("meta")) mp4(b + 4, p + n, id);
            else if (id.equals("mvhd")) { byte[] m = get(b, 32); long rate = m[0] == 1 ? big(m, 20, 4) : big(m, 12, 4), len = m[0] == 1 ? big(m, 24, 8) : big(m, 16, 4); if (rate > 0) seconds = (int) (len / rate); }
            else if (in.equals("ilst") && n > hl + 16) {
                byte[] d = get(b, 16);
                long vn = big(d, 0, 4) - 16;
                if (new String(d, 4, 4, LATIN).equals("data") && vn > 0 && b + 16 + vn <= p + n) {
                    if (id.equals("covr")) { if (artLen == 0) art(b + 16, vn, d[11] == 14 ? "image/png" : "image/jpeg"); }
                    else if (id.equals("gnre")) { int g = (int) big(get(b + 16, 2), 0, 2) - 1; if (g >= 0 && g < STYLES.length) style = STYLES[g]; }
                    else if (vn < 20000) {
                        String k = id.substring(1), v = new String(get(b + 16, (int) vn), UTF8).trim();
                        if (id.charAt(0) == 0xA9) { if (k.equals("nam")) title = v; else if (k.equals("ART")) artist = v; else if (k.equals("alb")) album = v; else if (k.equals("day")) year = v; else if (k.equals("gen")) style = v; }
                        else if (id.equals("aART")) band = v;
                    }
                }
            }
            p += n;
        }
    }

    private void art(long at, long n, String mime) {
        if (n < 100 || at + n > size) return;
        artAt = at; artLen = n; artType = mime.toLowerCase(java.util.Locale.ROOT).contains("png") ? "image/png" : "image/jpeg";
    }
    private void tidy() {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("(\\d{4})").matcher(year);
        year = m.find() ? m.group(1) : "";
        m = java.util.regex.Pattern.compile("^\\(?(\\d{1,3})\\)?$|^\\((\\d{1,3})\\)(.+)$").matcher(style);
        if (m.matches()) { if (m.group(3) != null) style = m.group(3).trim(); else { int g = Integer.parseInt(m.group(1)); style = g < STYLES.length ? STYLES[g] : ""; } }
        if (artist.isEmpty()) artist = band;
    }
    private static long safe(byte[] b, int i) { return (b[i] & 127) << 21 | (b[i + 1] & 127) << 14 | (b[i + 2] & 127) << 7 | b[i + 3] & 127; }
    private static long big(byte[] b, int i, int n) { long v = 0; for (int k = 0; k < n; k++) v = v << 8 | b[i + k] & 255; return v; }
}
