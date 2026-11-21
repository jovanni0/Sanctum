package dev.jovanni0.sanctum.server.error

import io.ktor.http.HttpStatusCode
import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.application.log
import io.ktor.server.plugins.BadRequestException
import io.ktor.server.plugins.statuspages.StatusPages
import io.ktor.server.response.respond



/**
 *  Configure exception translation into HTTP status codes and messages.
 */
fun Application.configureStatusPages()
{
    install(StatusPages)
    {
        exception<RequestException> { call, cause ->
            call.respond(cause.status, ErrorResponse(cause.code, cause.message ?: ""))
        }

        // Ktor's own errors for an unreadable body: invalid JSON, missing or unknown fields
        exception<BadRequestException> { call, cause ->
            call.respond(HttpStatusCode.BadRequest, ErrorResponse(ErrorCode.REQUEST_MALFORMED, "request body is malformed"))
        }

        // everything else is a bug
        exception<Throwable> { call, cause ->
            call.application.log.error("unhandled exception", cause)
            call.respond(HttpStatusCode.InternalServerError, ErrorResponse(ErrorCode.INTERNAL, "internal error"))
        }
    }
}
