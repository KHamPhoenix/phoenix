package io.github.khamphoenix.phoenix;

import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/**
 * Talks to a USB memory stick directly, because Portals have no driver for them. This is the standard "bulk only" way every
 * ordinary stick understands. The only commands here ask questions or read; there isn't one that writes.
 */
class UsbDisk implements StickFiles.Blocks {
    private static final int STEP = 16384, WAIT = 8000;
    private final UsbDeviceConnection usb;
    private final UsbInterface face;
    private UsbEndpoint in, out;
    private int tag, lun, size;
    private long blocks;

    static UsbInterface faceOf(UsbDevice d) {
        for (int i = 0; i < d.getInterfaceCount(); i++) {
            UsbInterface f = d.getInterface(i);
            if (f.getInterfaceClass() == UsbConstants.USB_CLASS_MASS_STORAGE && f.getInterfaceSubclass() == 6 && f.getInterfaceProtocol() == 80) return f;
        }
        return null;
    }

    UsbDisk(UsbManager um, UsbDevice d) throws IOException {
        face = faceOf(d);
        usb = um.openDevice(d);
        if (usb == null || face == null) throw new IOException("the stick couldn't be opened");
        try {
            if (!usb.claimInterface(face, true)) throw new IOException("something else is using the stick");
            for (int i = 0; i < face.getEndpointCount(); i++) {
                UsbEndpoint e = face.getEndpoint(i);
                if (e.getType() != UsbConstants.USB_ENDPOINT_XFER_BULK) continue;
                if (e.getDirection() == UsbConstants.USB_DIR_IN) in = e; else out = e;
            }
            if (in == null || out == null) throw new IOException("not an ordinary memory stick");
            byte[] most = new byte[1];
            int slots = usb.controlTransfer(0xA1, 0xFE, 0, face.getId(), most, 1, 1000) == 1 ? most[0] & 15 : 0;
            IOException last = null;
            for (lun = 0; lun <= slots; lun++) {             // a card reader can have several slots: use the first with a card in
                try { start(); return; } catch (IOException e) { last = e; }
            }
            throw last;
        } catch (IOException e) { close(); throw e; }
    }

    private void start() throws IOException {
        for (int i = 0; ; i++) {
            try { ask(new byte[]{0, 0, 0, 0, 0, 0}, null, 0, 0); break; }           // are you ready?
            catch (IOException e) {
                try { ask(new byte[]{3, 0, 0, 0, 18, 0}, new byte[18], 0, 18); } catch (IOException x) { reset(); }   // what's the matter? (this also clears it)
                if (i >= 9) throw e;
                try { Thread.sleep(300); } catch (InterruptedException x) { throw e; }
            }
        }
        byte[] b = new byte[8];
        ask(new byte[]{0x25, 0, 0, 0, 0, 0, 0, 0, 0, 0}, b, 0, 8);                 // how big are you?
        ByteBuffer v = ByteBuffer.wrap(b);
        blocks = (v.getInt() & 0xFFFFFFFFL) + 1;
        size = v.getInt();
        if (size < 512 || size > 4096 || Integer.bitCount(size) != 1) throw new IOException("unusual block size " + size);
    }

    public int size() { return size; }
    long blocks() { return blocks; }

    public synchronized void read(long block, int count, byte[] to, int at) throws IOException {
        while (count > 0) {
            int n = Math.min(count, 65536 / size);
            if (block < 0 || block + n > blocks) throw new IOException("past the end of the stick");
            byte[] c = {0x28, 0, (byte) (block >> 24), (byte) (block >> 16), (byte) (block >> 8), (byte) block, 0, (byte) (n >> 8), (byte) n, 0};
            for (int go = 0; ; go++) {
                try { ask(c, to, at, n * size); break; }
                catch (IOException e) {
                    if (go >= 2) throw e;
                    reset();
                    try { ask(new byte[]{3, 0, 0, 0, 18, 0}, new byte[18], 0, 18); } catch (IOException x) { reset(); }
                }
            }
            block += n; count -= n; at += n * size;
        }
    }

    /** One question and its answer: the command, then the data, then "done" from the stick. */
    private void ask(byte[] command, byte[] to, int at, int want) throws IOException {
        int t = ++tag;
        ByteBuffer c = ByteBuffer.allocate(31).order(ByteOrder.LITTLE_ENDIAN);
        c.putInt(0x43425355).putInt(t).putInt(want).put((byte) (want > 0 ? 0x80 : 0)).put((byte) lun).put((byte) command.length).put(command);
        if (usb.bulkTransfer(out, c.array(), 31, WAIT) != 31) throw new IOException("the stick didn't take the command");
        int got = 0;
        while (got < want) {
            int n = usb.bulkTransfer(in, to, at + got, Math.min(STEP, want - got), WAIT);
            if (n < 0) { unhalt(in); break; }
            got += n;
            if (n == 0 || n % in.getMaxPacketSize() != 0) break;          // a short answer is the end of it
        }
        byte[] s = new byte[13];
        int n = usb.bulkTransfer(in, s, 13, WAIT);
        if (n < 0) { unhalt(in); n = usb.bulkTransfer(in, s, 13, WAIT); }
        ByteBuffer r = ByteBuffer.wrap(s).order(ByteOrder.LITTLE_ENDIAN);
        if (n != 13 || r.getInt() != 0x53425355 || r.getInt() != t) throw new IOException("the stick's answer was garbled");
        if (s[12] != 0 || got < want) throw new IOException("the stick said no");
    }

    private void unhalt(UsbEndpoint e) { usb.controlTransfer(2, 1, 0, e.getAddress(), null, 0, 1000); }
    private void reset() { usb.controlTransfer(0x21, 0xFF, 0, face.getId(), null, 0, 1000); unhalt(in); unhalt(out); }

    void close() { try { usb.releaseInterface(face); } catch (Exception e) { /* gone already */ } try { usb.close(); } catch (Exception e) { /* gone already */ } }
}
