package dev.jovanni0.sanctum.server.discovery

import dev.jovanni0.sanctum.server.serialization.JsonSanctum
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.SocketTimeoutException
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull



class DiscoveryListenerTests
{
    companion object
    {
        private const val REPLY_TIMEOUT_MS = 1_000

        private val RESPONSE = DiscoveryResponse("Sanctum", "test server", 7490, false)



        /**
         *  Starts a listener on a free port, runs `test` with that port and closes the listener.
         */
        private fun withListener(test: (port: Int) -> Unit)
        {
            DiscoveryListener(0, RESPONSE).use { listener ->
                listener.start()
                test(listener.local_port)
            }
        }


        /**
         *  Sends `message` to the listener like a client would. Returns the reply, or `null` when none comes in time.
         */
        private fun send(port: Int, message: String): String?
        {
            return DatagramSocket().use { socket ->
                socket.soTimeout = REPLY_TIMEOUT_MS

                val bytes = message.toByteArray(Charsets.UTF_8)
                socket.send(DatagramPacket(bytes, bytes.size, InetAddress.getLoopbackAddress(), port))

                val buffer = ByteArray(1024)
                val packet = DatagramPacket(buffer, buffer.size)

                try
                {
                    socket.receive(packet)
                    String(packet.data, 0, packet.length, Charsets.UTF_8)
                }
                catch (_: SocketTimeoutException)
                {
                    null
                }
            }
        }
    }



    @Test
    fun `a discovery message gets the server's details`()
    {
        withListener { port ->
            val reply = send(port, DiscoveryListener.DISCOVERY_MESSAGE)

            assertEquals(RESPONSE, JsonSanctum.decodeFromString<DiscoveryResponse>(reply!!))
        }
    }


    @Test
    fun `any other message gets no reply`()
    {
        withListener { port ->
            assertNull(send(port, "HELLO"))
        }
    }
}
