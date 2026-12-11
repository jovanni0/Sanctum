package dev.jovanni0.sanctum.server.authentication

import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.AccountTokenInfo
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.REALM
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.TOKEN_VERSION
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.ACCOUNT_ID
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.createToken
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.jwt_service
import dev.jovanni0.sanctum.server.serialization.configureSerialization
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.authenticate
import io.ktor.server.auth.principal
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get
import io.ktor.server.testing.testApplication
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.ValueSource
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.uuid.Uuid



class AuthenticationSetupTests
{
    fun Route.testRoute()
    {
        authenticate(JWT_NAME)
        {
            get("/test")
            {
                val principal = call.principal<AccountPrincipal>()

                call.respond(HttpStatusCode.OK, principal?.account_id.toString())
            }
        }
    }


    private fun getProtected(
        token: String?,
        findTokenVersion: suspend (Uuid) -> AccountTokenInfo? = { AccountTokenInfo(TOKEN_VERSION, AccountRole.USER, AccountStatus.ACTIVE, false) },
        check: suspend (HttpResponse) -> Unit,
    ) = testApplication()
    {
        application {
            configureAuthentication(REALM, jwt_service, findTokenVersion)
            configureSerialization()
        }
        routing     { testRoute() }

        val response = client.get("/test")
        {
            if (token != null)
            {
                header(HttpHeaders.Authorization, "Bearer $token")
            }
        }

        check(response)
    }


    @Test
    fun `a request without a token gets 401 Unauthorized`() = getProtected(null)
    { response ->

        assertEquals(HttpStatusCode.Unauthorized, response.status)
    }


    @Test
    fun `a token without a subject gets 401 Unauthorized`() = getProtected(createToken(subject = null))
    { response ->

        assertEquals(HttpStatusCode.Unauthorized, response.status)
    }


    @Test
    fun `a token with a malformed subject gets 401 Unauthorized`() = getProtected(createToken(subject = "malformed"))
    { response ->

        assertEquals(HttpStatusCode.Unauthorized, response.status)
    }


    @ParameterizedTest
    @ValueSource(ints = [TOKEN_VERSION - 1, TOKEN_VERSION + 1])
    fun `a token with a mismatched version gets 401 Unauthorized`(version: Int) = getProtected(createToken(token_version = version))
    { response ->

        assertEquals(HttpStatusCode.Unauthorized, response.status)
    }


    @Test
    fun `a deleted user gets 401 Unauthorized`() = getProtected(createToken(), { null })
    { response ->

        assertEquals(HttpStatusCode.Unauthorized, response.status)
    }


    @Test
    fun `a valid token gets 200 OK with its user id`() = getProtected(jwt_service.createToken(ACCOUNT_ID, TOKEN_VERSION))
    { response ->

        assertEquals(HttpStatusCode.OK, response.status)
        assertEquals(ACCOUNT_ID.toString(), response.bodyAsText())
    }
}
