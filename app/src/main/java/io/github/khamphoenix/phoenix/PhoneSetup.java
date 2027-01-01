package io.github.khamphoenix.phoenix;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.security.SecureRandom;
import java.util.Collections;

/**
 * A one-page website on this device for pasting a calendar link from a phone. It runs only while the calendar
 * page of setup is open, only on the home network, and only at a random address shown in the QR code.
 */
class PhoneSetup {
    interface Sink { void got(String json); }

    private static final int PORT = 8765;
    private ServerSocket server;
    private String key;

    synchronized String start(final Sink sink) {
        try {
            InetAddress here = address();
            if (here == null) return "{}";
            if (server == null) {
                byte[] b = new byte[9];
                new SecureRandom().nextBytes(b);
                StringBuilder s = new StringBuilder("/");
                for (byte x : b) s.append(String.format("%02x", x));
                key = s.toString();
                server = new ServerSocket(PORT, 5, here);
                final ServerSocket mine = server;
                final String path = key;
                Thread t = new Thread(new Runnable() { public void run() { serve(mine, path, sink); } });
                t.setDaemon(true);
                t.start();
            }
            return new JSONObject().put("url", "http://" + here.getHostAddress() + ":" + PORT + key).toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    synchronized void stop() {
        try { if (server != null) server.close(); } catch (Exception e) { /* already closed */ }
        server = null;
    }

    private static void serve(ServerSocket server, String path, Sink sink) {
        while (!server.isClosed()) {
            try (Socket s = server.accept()) {
                s.setSoTimeout(10000);
                InputStream in = s.getInputStream();
                ByteArrayOutputStream head = new ByteArrayOutputStream();
                while (head.size() < 16000 && !head.toString("ISO-8859-1").endsWith("\r\n\r\n")) {
                    int c = in.read();
                    if (c < 0) break;
                    head.write(c);
                }
                String[] lines = head.toString("ISO-8859-1").split("\r\n"), first = lines[0].split(" ");
                if (first.length < 2 || !first[1].equals(path)) { reply(s, "404 Not Found", "Not here"); continue; }
                if (!first[0].equals("POST")) { reply(s, "200 OK", form("")); continue; }
                int length = 0;
                for (String l : lines) if (l.toLowerCase().startsWith("content-length:")) length = Math.min(20000, Integer.parseInt(l.substring(15).trim()));
                byte[] body = new byte[length];
                new java.io.DataInputStream(in).readFully(body);
                JSONObject o = new JSONObject();
                for (String pair : new String(body, "UTF-8").split("&")) {
                    String[] kv = pair.split("=", 2);
                    if (kv.length == 2 && (kv[0].equals("name") || kv[0].equals("url"))) o.put(kv[0], URLDecoder.decode(kv[1], "UTF-8"));
                }
                boolean ok = o.optString("url").trim().matches("(?i)(https?|webcals?)://\\S+");
                if (ok) sink.got(o.toString());
                reply(s, "200 OK", form(ok ? "Sent. Look at your screen. You can add another below." : "That didn't look like a link. It should start with https:// or webcal://"));
            } catch (Exception e) {
                // one bad visit must not stop the page working
            }
        }
    }

    private static void reply(Socket s, String status, String html) throws Exception {
        byte[] b = html.getBytes("UTF-8");
        s.getOutputStream().write(("HTTP/1.1 " + status + "\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + b.length
                + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n").getBytes("UTF-8"));
        s.getOutputStream().write(b);
        s.getOutputStream().flush();
    }

    private static String form(String message) {
        return "<!doctype html><meta name=viewport content='width=device-width,initial-scale=1'><title>Add a calendar</title><style>"
                + "body{margin:0 auto;max-width:520px;padding:26px 20px;font:18px/1.45 system-ui,sans-serif;background:#0E1116;color:#F2F4F7}label{display:block;margin-top:18px;font-weight:600}"
                + "input,button{width:100%;box-sizing:border-box;font:inherit;padding:14px;margin-top:8px;border-radius:12px;border:2px solid #3A4351;background:#1B2029;color:#fff}"
                + "button{margin-top:26px;background:#F5B544;color:#14181F;border:0;font-weight:700}b{color:#FFD07A}</style><h1>Add a calendar</h1><p><b>" + message + "</b></p>"
                + "<form method=post><label>What to call it<input name=name placeholder='Family' maxlength=30></label><label>Calendar link<input name=url inputmode=url autocapitalize=off autocomplete=off placeholder='https://...ics'></label>"
                + "<button>Send to my screen</button></form>";
    }

    private static InetAddress address() throws Exception {
        InetAddress other = null;
        for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            if (!n.isUp() || n.isLoopback()) continue;
            for (InetAddress a : Collections.list(n.getInetAddresses())) {
                if (!(a instanceof Inet4Address) || !a.isSiteLocalAddress()) continue;
                if (n.getName().startsWith("wlan")) return a;
                other = a;
            }
        }
        return other;
    }
}
