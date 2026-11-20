package dev.jovanni0.sanctum.server.status

import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get



fun Route.statusRoutes(server_name: String)
{
    get("/ping")
    {
        val api_version = 1
        val response    = PingResponse("Sanctum", server_name, api_version)

        call.respond(response)
    }
}
