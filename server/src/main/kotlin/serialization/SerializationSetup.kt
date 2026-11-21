package dev.jovanni0.sanctum.server.serialization

import io.ktor.serialization.kotlinx.json.json
import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.plugins.contentnegotiation.ContentNegotiation



/**
 *  Install JSON request/response serialization.
 */
fun Application.configureSerialization()
{
    install(ContentNegotiation)
    {
        json(JsonSanctum)
    }
}
