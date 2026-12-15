package dev.jovanni0.sanctum.server.status

import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get



/**
 *  `/ping`: lets the client check that an address is a Sanctum server, and which one, before signing in.
 */
fun Route.statusRoutes(server_name: String)
{
    get("/ping")
    {
        val api_version = 1
        val response    = PingResponse("Sanctum", server_name, api_version)

        call.respond(response)
    }
}
