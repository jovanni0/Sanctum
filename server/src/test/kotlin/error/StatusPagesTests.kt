package dev.jovanni0.sanctum.server.error

import dev.jovanni0.sanctum.server.errorCode
import dev.jovanni0.sanctum.server.json
import dev.jovanni0.sanctum.server.serialization.JsonSanctum
import dev.jovanni0.sanctum.server.serialization.configureSerialization
import io.ktor.client.request.get
import io.ktor.client.request.post
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.HttpStatusCode
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.testing.ApplicationTestBuilder
import io.ktor.server.testing.testApplication
import kotlinx.serialization.Serializable
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse



/**
 *  The two StatusPages handlers that no route triggers on purpose: an unreadable body and a bug. Every route's
 *  `REQUEST_MALFORMED` and `INTERNAL` in `API.md` rely on them.
 */
class StatusPagesTests
{
    companion object
    {
        private const val SECRET_DETAIL = "connection string with a password in it"
    }


    @Serializable
    data class EchoRequest(val value: String)



    private fun withRoutes(test: suspend ApplicationTestBuilder.() -> Unit) = testApplication()
    {
        application {
            configureSerialization()
            configureStatusPages()
        }
        routing {
            post("/echo")
            {
                call.respond(call.receive<EchoRequest>())
            }

            get("/bug")
            {
                error(SECRET_DETAIL)
            }
        }

        test()
    }


    private suspend fun ApplicationTestBuilder.postEcho(body: String): HttpResponse
    {
        return client.post("/echo") { json(body) }
    }



    @Test
    fun `a body that isn't JSON gets REQUEST_MALFORMED`() = withRoutes()
    {
        val response = postEcho("""{ "value": """)

        assertEquals(HttpStatusCode.BadRequest, response.status)
        assertEquals(ErrorCode.REQUEST_MALFORMED, response.errorCode())
    }


    @Test
    fun `a body with an unknown field gets REQUEST_MALFORMED`() = withRoutes()
    {
        val response = postEcho("""{ "value": "x", "extra": "y" }""")

        assertEquals(HttpStatusCode.BadRequest, response.status)
        assertEquals(ErrorCode.REQUEST_MALFORMED, response.errorCode())
    }


    @Test
    fun `a body without a required field gets REQUEST_MALFORMED`() = withRoutes()
    {
        val response = postEcho("""{ }""")

        assertEquals(HttpStatusCode.BadRequest, response.status)
        assertEquals(ErrorCode.REQUEST_MALFORMED, response.errorCode())
    }


    @Test
    fun `a bug gets INTERNAL without leaking its details`() = withRoutes()
    {
        val response = client.get("/bug")
        val body     = response.bodyAsText()

        assertEquals(HttpStatusCode.InternalServerError, response.status)
        assertFalse(body.contains(SECRET_DETAIL))
        assertEquals(ErrorCode.INTERNAL, JsonSanctum.decodeFromString<ErrorResponse>(body).error)
    }
}
