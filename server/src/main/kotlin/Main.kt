package dev.jovanni0.sanctum.server

import io.ktor.server.engine.embeddedServer
import io.ktor.server.netty.Netty



fun main()
{
    val config = ServerConfig.fromEnvironment()

    embeddedServer(Netty, port = config.api_port, host = "0.0.0.0")
    {
        module(config)
    }.start(wait = true)
}
