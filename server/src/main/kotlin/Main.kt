package dev.jovanni0.sanctum.server

import dev.jovanni0.sanctum.server.discovery.DiscoveryResponse
import dev.jovanni0.sanctum.server.discovery.DiscoveryListener
import io.ktor.server.application.ApplicationStarted
import io.ktor.server.application.ApplicationStopping
import io.ktor.server.engine.embeddedServer
import io.ktor.server.netty.Netty



fun main()
{
    val config = ServerConfig.fromEnvironment()
    val discovery_response = DiscoveryResponse(
        "Sanctum",
        config.server_name,
        config.api_port,
        config.use_https
    )
    val discovery = DiscoveryListener(config.discovery_port, discovery_response)

    embeddedServer(Netty, port = config.api_port, host = "0.0.0.0")
    {
        // answer discovery only once the API is up, so a client never finds a server that isn't answering yet
        monitor.subscribe(ApplicationStarted)  { discovery.start() }
        monitor.subscribe(ApplicationStopping) { discovery.close() }

        module(config)
    }.start(wait = true)
}
