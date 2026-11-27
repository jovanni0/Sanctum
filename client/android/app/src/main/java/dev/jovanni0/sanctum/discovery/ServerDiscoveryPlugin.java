package dev.jovanni0.sanctum.discovery;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.SocketException;
import java.nio.charset.StandardCharsets;



/**
 *  Thin UDP transport for LAN server discovery. Timing (broadcast interval, scan window) is decided by the caller.
 *
 *  open()      binds a socket to the Wi-Fi network and starts listening for replies
 *  broadcast() sends one discovery packet to the Wi-Fi broadcast address
 *  close()     stops listening and releases the socket
 *
 *  Every valid reply is emitted as a "serverFound" event: { host, port, name, https }.
 */
@CapacitorPlugin(name = "ServerDiscovery")
public class ServerDiscoveryPlugin extends Plugin
{
    private static final int    DISCOVERY_PORT    = 7491;
    private static final String DISCOVERY_MESSAGE = "DISCOVER_SANCTUM";
    private static final String SERVER_TYPE       = "Sanctum";
    private static final int    BUFFER_SIZE       = 1024;

    private static final String ERROR_NO_WIFI     = "NO_WIFI";
    private static final String ERROR_NOT_OPEN    = "NOT_OPEN";
    private static final String ERROR_SOCKET      = "SOCKET_ERROR";


    private DatagramSocket socket;
    private InetAddress    broadcast_address;
    private Thread         receive_thread;



    @PluginMethod
    public synchronized void open(PluginCall call)
    {
        if (socket != null)
        {
            call.resolve();
            return;
        }

        Network        wifi       = findWifiNetwork();
        LinkProperties properties = wifi == null ? null : connectivity().getLinkProperties(wifi);
        InetAddress    broadcast  = properties == null ? null : broadcastAddressOf(properties);

        if (broadcast == null)
        {
            call.reject("Not connected to a Wi-Fi network", ERROR_NO_WIFI);
            return;
        }

        try
        {
            DatagramSocket new_socket = new DatagramSocket();

            try
            {
                new_socket.setBroadcast(true);
                wifi.bindSocket(new_socket);    // packets go out over Wi-Fi even if mobile data is the default network
            }
            catch (IOException e)
            {
                new_socket.close();
                throw e;
            }

            socket            = new_socket;
            broadcast_address = broadcast;
            receive_thread    = new Thread(() -> receiveLoop(new_socket), "sanctum-discovery");
            receive_thread.setDaemon(true);
            receive_thread.start();

            call.resolve();
        }
        catch (IOException e)
        {
            call.reject("Could not open discovery socket: " + e.getMessage(), ERROR_SOCKET, e);
        }
    }


    @PluginMethod
    public synchronized void broadcast(PluginCall call)
    {
        if (socket == null)
        {
            call.reject("Discovery is not open", ERROR_NOT_OPEN);
            return;
        }

        byte[] message = DISCOVERY_MESSAGE.getBytes(StandardCharsets.UTF_8);

        try
        {
            socket.send(new DatagramPacket(message, message.length, broadcast_address, DISCOVERY_PORT));
            call.resolve();
        }
        catch (IOException e)
        {
            call.reject("Could not send discovery packet: " + e.getMessage(), ERROR_SOCKET, e);
        }
    }


    @PluginMethod
    public void close(PluginCall call)
    {
        closeSocket();
        call.resolve();
    }


    @Override
    protected void handleOnDestroy()
    {
        closeSocket();
    }



    private synchronized void closeSocket()
    {
        if (socket == null)
            return;

        socket.close();     // unblocks receive() in the loop with a SocketException
        socket            = null;
        broadcast_address = null;
        receive_thread    = null;
    }


    private void receiveLoop(DatagramSocket listen_socket)
    {
        byte[] buffer = new byte[BUFFER_SIZE];

        while (!listen_socket.isClosed())
        {
            DatagramPacket packet = new DatagramPacket(buffer, buffer.length);

            try
            {
                listen_socket.receive(packet);
            }
            catch (SocketException e)
            {
                return;     // socket closed by close()
            }
            catch (IOException e)
            {
                continue;
            }

            JSObject server = parseReply(packet);

            if (server != null)
                notifyListeners("serverFound", server);
        }
    }


    /**
     *  Returns the reply as { host, port, name, https }, or null if it isn't a valid Sanctum reply.
     */
    private JSObject parseReply(DatagramPacket packet)
    {
        String text = new String(packet.getData(), 0, packet.getLength(), StandardCharsets.UTF_8);

        try
        {
            JSONObject json = new JSONObject(text);

            if (!SERVER_TYPE.equals(json.optString("type")))
                return null;

            JSObject server = new JSObject();
            server.put("host",  packet.getAddress().getHostAddress());
            server.put("port",  json.getInt("port"));
            server.put("name",  json.getString("name"));
            server.put("https", json.optBoolean("https", false));

            return server;
        }
        catch (JSONException e)
        {
            return null;
        }
    }


    private ConnectivityManager connectivity()
    {
        return (ConnectivityManager) getContext()
                .getApplicationContext()
                .getSystemService(Context.CONNECTIVITY_SERVICE);
    }


    @SuppressWarnings("deprecation")    // getAllNetworks: the callback API is overkill for a one-off lookup
    private Network findWifiNetwork()
    {
        ConnectivityManager manager = connectivity();

        for (Network network : manager.getAllNetworks())
        {
            NetworkCapabilities capabilities = manager.getNetworkCapabilities(network);

            if (capabilities != null
                    && (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                    || capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)))
            {
                return network;
            }
        }

        return null;
    }


    /**
     *  Computes the IPv4 broadcast address (e.g. 192.168.1.255) from the network's address and prefix length.
     */
    private static InetAddress broadcastAddressOf(LinkProperties properties)
    {
        for (LinkAddress link : properties.getLinkAddresses())
        {
            if (!(link.getAddress() instanceof Inet4Address))
                continue;

            byte[] address = link.getAddress().getAddress();
            int    ip      = ((address[0] & 0xFF) << 24) | ((address[1] & 0xFF) << 16) | ((address[2] & 0xFF) << 8) | (address[3] & 0xFF);
            int    mask    = link.getPrefixLength() == 0 ? 0 : -1 << (32 - link.getPrefixLength());
            int    bcast   = ip | ~mask;

            try
            {
                return InetAddress.getByAddress(new byte[] {
                        (byte) (bcast >>> 24), (byte) (bcast >>> 16), (byte) (bcast >>> 8), (byte) bcast
                });
            }
            catch (IOException e)
            {
                return null;
            }
        }

        return null;
    }
}