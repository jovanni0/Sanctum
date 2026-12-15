package dev.jovanni0.sanctum.server.discovery

import dev.jovanni0.sanctum.server.serialization.JsonSanctum
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.SocketException
import kotlin.concurrent.thread



/**
 *  Opens a UDP socket on a separate thread and listens for discovery messages.
 *  When a message is received responds with `response`.
 */
class DiscoveryListener(port: Int, response: DiscoveryResponse) : AutoCloseable
{
    companion object
    {
        const val DISCOVERY_MESSAGE = "DISCOVER_SANCTUM"
        private const val BUFFER_SIZE = 1024
    }

    // binds immediately, so a port conflict fails startup instead of a background thread
    private val socket = DatagramSocket(port)
    private val reply  = JsonSanctum.encodeToString(response).toByteArray(Charsets.UTF_8)

    val local_port: Int
        get() = socket.localPort



    fun start()
    {
        thread(isDaemon = true, name = "udp-discovery") { listen() }
    }


    private fun listen()
    {
        val buffer = ByteArray(BUFFER_SIZE)

        while (!socket.isClosed)
        {
            val packet = DatagramPacket(buffer, buffer.size)

            try
            {
                socket.receive(packet)
            }
            catch (_: SocketException)
            {
                return
            }

            val message = String(packet.data, 0, packet.length, Charsets.UTF_8).trim()

            if (message != DISCOVERY_MESSAGE)
                continue

            socket.send(DatagramPacket(reply, reply.size, packet.socketAddress))
        }
    }


    override fun close()
    {
        socket.close()
    }
}
