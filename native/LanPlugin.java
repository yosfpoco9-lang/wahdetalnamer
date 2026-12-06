package com.wahdat.alnimr;

import android.content.Context;
import android.net.wifi.WifiManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * شبكة محلية (واي فاي بدون إنترنت):
 *  - المضيف يفتح TCP ويبث إعلانًا UDP كل ثانية.
 *  - اللاعب يستمع للإعلانات ويتصل بالمضيف.
 * الرسائل نصوص سطر واحد (JSON من جهة الجافاسكربت).
 * أحداث: conn{id} msg{id,data} drop{id} host{ip,port,info} link{state}
 */
@CapacitorPlugin(name = "Lan")
public class LanPlugin extends Plugin {
    static final int UDP_PORT = 47777;
    static final String MAGIC = "TU1";

    static class Peer {
        final Socket socket;
        final OutputStream out;
        Peer(Socket s) throws IOException {
            socket = s;
            out = s.getOutputStream();
        }
        synchronized void send(String line) {
            try {
                out.write((line + "\n").getBytes(StandardCharsets.UTF_8));
                out.flush();
            } catch (IOException e) {
                close();
            }
        }
        void close() {
            try { socket.close(); } catch (IOException ignored) { }
        }
    }

    // ---- المضيف ----
    private ServerSocket server;
    private final Map<Integer, Peer> peers = new ConcurrentHashMap<>();
    private final AtomicInteger nextId = new AtomicInteger(1);
    private volatile String info = "";
    private volatile boolean hosting = false;
    private DatagramSocket beaconSock;

    // ---- الباحث ----
    private DatagramSocket scanSock;
    private volatile boolean scanning = false;
    private WifiManager.MulticastLock mlock;

    // ---- العميل ----
    private Peer clientPeer;

    private void emit(String name, JSObject data) {
        notifyListeners(name, data);
    }

    // =============== المضيف ===============
    @PluginMethod
    public void startHost(final PluginCall call) {
        stopHostInternal();
        info = call.getString("info", "");
        try {
            server = new ServerSocket(0);
        } catch (IOException e) {
            call.reject("server: " + e.getMessage());
            return;
        }
        hosting = true;
        nextId.set(1);
        final ServerSocket srv = server;
        new Thread(() -> acceptLoop(srv), "lan-accept").start();
        new Thread(this::beaconLoop, "lan-beacon").start();
        JSObject r = new JSObject();
        r.put("port", srv.getLocalPort());
        r.put("ip", localIp());
        call.resolve(r);
    }

    private void acceptLoop(ServerSocket srv) {
        while (hosting && !srv.isClosed()) {
            try {
                final Socket s = srv.accept();
                s.setTcpNoDelay(true);
                final int id = nextId.getAndIncrement();
                final Peer p = new Peer(s);
                peers.put(id, p);
                JSObject c = new JSObject();
                c.put("id", id);
                emit("conn", c);
                new Thread(() -> readLoop(p, id, true), "lan-read-" + id).start();
            } catch (IOException e) {
                if (srv.isClosed()) break;
            }
        }
    }

    private void beaconLoop() {
        DatagramSocket ds = null;
        try {
            ds = new DatagramSocket();
            ds.setBroadcast(true);
            beaconSock = ds;
            while (hosting) {
                int port = server != null ? server.getLocalPort() : 0;
                byte[] b = (MAGIC + "|" + port + "|" + info).getBytes(StandardCharsets.UTF_8);
                for (InetAddress a : broadcastAddresses()) {
                    try {
                        ds.send(new DatagramPacket(b, b.length, a, UDP_PORT));
                    } catch (IOException ignored) { }
                }
                Thread.sleep(1000);
            }
        } catch (Exception ignored) {
        } finally {
            if (ds != null) ds.close();
        }
    }

    @PluginMethod
    public void setInfo(PluginCall call) {
        info = call.getString("info", "");
        call.resolve();
    }

    @PluginMethod
    public void stopHost(PluginCall call) {
        stopHostInternal();
        call.resolve();
    }

    private void stopHostInternal() {
        hosting = false;
        try { if (server != null) server.close(); } catch (IOException ignored) { }
        server = null;
        if (beaconSock != null) beaconSock.close();
        beaconSock = null;
        for (Peer p : peers.values()) p.close();
        peers.clear();
    }

    // =============== الباحث ===============
    @PluginMethod
    public void startScan(PluginCall call) {
        stopScanInternal();
        try {
            WifiManager wm = (WifiManager) getContext().getApplicationContext()
                    .getSystemService(Context.WIFI_SERVICE);
            if (wm != null) {
                mlock = wm.createMulticastLock("tu-lan");
                mlock.setReferenceCounted(false);
                mlock.acquire();
            }
        } catch (Exception ignored) { }
        try {
            DatagramSocket ds = new DatagramSocket(null);
            ds.setReuseAddress(true);
            ds.setBroadcast(true);
            ds.bind(new InetSocketAddress(UDP_PORT));
            scanSock = ds;
        } catch (IOException e) {
            call.reject("scan: " + e.getMessage());
            return;
        }
        scanning = true;
        final DatagramSocket ds = scanSock;
        new Thread(() -> {
            byte[] buf = new byte[1024];
            while (scanning && !ds.isClosed()) {
                try {
                    DatagramPacket p = new DatagramPacket(buf, buf.length);
                    ds.receive(p);
                    String s = new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8);
                    String[] parts = s.split("\\|", 3);
                    if (parts.length < 3 || !MAGIC.equals(parts[0])) continue;
                    JSObject h = new JSObject();
                    h.put("ip", p.getAddress().getHostAddress());
                    h.put("port", Integer.parseInt(parts[1]));
                    h.put("info", parts[2]);
                    emit("host", h);
                } catch (IOException e) {
                    if (ds.isClosed()) break;
                } catch (NumberFormatException ignored) { }
            }
        }, "lan-scan").start();
        call.resolve();
    }

    @PluginMethod
    public void stopScan(PluginCall call) {
        stopScanInternal();
        call.resolve();
    }

    private void stopScanInternal() {
        scanning = false;
        if (scanSock != null) scanSock.close();
        scanSock = null;
        try { if (mlock != null && mlock.isHeld()) mlock.release(); } catch (Exception ignored) { }
        mlock = null;
    }

    // =============== العميل ===============
    @PluginMethod
    public void connect(final PluginCall call) {
        final String ip = call.getString("ip", "");
        final Integer port = call.getInt("port", 0);
        disconnectInternal();
        new Thread(() -> {
            try {
                Socket s = new Socket();
                s.connect(new InetSocketAddress(ip, port), 4000);
                s.setTcpNoDelay(true);
                final Peer p = new Peer(s);
                clientPeer = p;
                call.resolve();
                JSObject o = new JSObject();
                o.put("state", "open");
                emit("link", o);
                readLoop(p, 0, false);
            } catch (Exception e) {
                call.reject("connect: " + e.getMessage());
            }
        }, "lan-client").start();
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        disconnectInternal();
        call.resolve();
    }

    private void disconnectInternal() {
        Peer p = clientPeer;
        clientPeer = null;
        if (p != null) p.close();
    }

    // =============== مشترك ===============
    private void readLoop(Peer p, int id, boolean asHost) {
        try (BufferedReader r = new BufferedReader(
                new InputStreamReader(p.socket.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = r.readLine()) != null) {
                JSObject m = new JSObject();
                m.put("id", id);
                m.put("data", line);
                emit("msg", m);
            }
        } catch (IOException ignored) {
        }
        p.close();
        if (asHost) {
            peers.remove(id);
            JSObject d = new JSObject();
            d.put("id", id);
            emit("drop", d);
        } else if (clientPeer == p) {
            clientPeer = null;
            JSObject o = new JSObject();
            o.put("state", "closed");
            emit("link", o);
        }
    }

    /** id < 0 = للجميع (المضيف). العميل يرسل دائمًا للمضيف. */
    @PluginMethod
    public void send(PluginCall call) {
        String data = call.getString("data", "");
        int id = call.getInt("id", -1);
        if (hosting) {
            if (id < 0) {
                for (Peer p : peers.values()) p.send(data);
            } else {
                Peer p = peers.get(id);
                if (p != null) p.send(data);
            }
        } else if (clientPeer != null) {
            clientPeer.send(data);
        }
        call.resolve();
    }

    @PluginMethod
    public void kick(PluginCall call) {
        Peer p = peers.get(call.getInt("id", -1));
        if (p != null) p.close();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        stopHostInternal();
        stopScanInternal();
        disconnectInternal();
    }

    // =============== أدوات ===============
    private static List<InetAddress> broadcastAddresses() {
        List<InetAddress> out = new ArrayList<>();
        try {
            Enumeration<NetworkInterface> en = NetworkInterface.getNetworkInterfaces();
            while (en != null && en.hasMoreElements()) {
                NetworkInterface ni = en.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    InetAddress b = ia.getBroadcast();
                    if (b != null) out.add(b);
                }
            }
        } catch (Exception ignored) { }
        try { out.add(InetAddress.getByName("255.255.255.255")); } catch (Exception ignored) { }
        return out;
    }

    private static String localIp() {
        try {
            Enumeration<NetworkInterface> en = NetworkInterface.getNetworkInterfaces();
            while (en != null && en.hasMoreElements()) {
                NetworkInterface ni = en.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                Enumeration<InetAddress> ad = ni.getInetAddresses();
                while (ad.hasMoreElements()) {
                    InetAddress a = ad.nextElement();
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) return a.getHostAddress();
                }
            }
        } catch (Exception ignored) { }
        return "";
    }
}
