package dev.jovanni0.sanctum.server.http

import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.plugins.cors.routing.CORS



/**
 *  Configure CORS to allow any host to communicate with the server. The app runs in a webview with its own origin,
 *  and the server can be reached under any address on the local network, so there is no single origin to allow.
 */
fun Application.configureCors()
{
    install(CORS)
    {
        anyHost()
        allowHeader(HttpHeaders.ContentType)
        allowHeader(HttpHeaders.Authorization)
        allowMethod(HttpMethod.Get)
        allowMethod(HttpMethod.Put)
        allowMethod(HttpMethod.Post)
        allowMethod(HttpMethod.Patch)
        allowMethod(HttpMethod.Delete)
    }
}
