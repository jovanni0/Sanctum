package dev.jovanni0.sanctum.server.authorization

import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.AccountTokenInfo
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.ACCOUNT_ID
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.REALM
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.TOKEN_VERSION
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.jwt_service
import dev.jovanni0.sanctum.server.authentication.JWT_NAME
import dev.jovanni0.sanctum.server.authentication.configureAuthentication
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.error.ErrorResponse
import dev.jovanni0.sanctum.server.error.configureStatusPages
import dev.jovanni0.sanctum.server.serialization.configureSerialization
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.authenticate
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get
import io.ktor.server.testing.testApplication
import kotlinx.serialization.json.Json
import org.junit.jupiter.api.Assertions.assertEquals
import kotlin.test.Test



class StatusAuthorizationTests
{
    /**
     *  The same nesting as the application: status is checked first, the role inside it.
     */
    private fun Route.testRoutes()
    {
        authenticate(JWT_NAME)
        {
            requireStatus(AccountStatus.ACTIVE)
            {
                get("/user")
                {
                     call.respond(HttpStatusCode.OK)
                }

                requireRole(AccountRole.ADMIN)
                {
                    get("/admin")
                    {
                        call.respond(HttpStatusCode.OK)
                    }
                }
            }
        }
    }


    /**
     *  Sends an authenticated GET to `path` as an account with the given role and status.
     */
    private fun request(
        path: String,
        role: AccountRole,
        status: AccountStatus,
        check: suspend (HttpResponse) -> Unit,
    ) = testApplication()
    {
        application {
            configureAuthentication(REALM, jwt_service) { AccountTokenInfo(TOKEN_VERSION, role, status, false) }
            configureSerialization()
            configureStatusPages()
        }
        routing { testRoutes() }

        val response = client.get(path)
        {
            header(HttpHeaders.Authorization, "Bearer ${jwt_service.createToken(ACCOUNT_ID, TOKEN_VERSION)}")
        }

        check(response)
    }


    /**
     *  The error code in an error response's body.
     */
    private suspend fun HttpResponse.errorCode(): ErrorCode
    {
        return Json.decodeFromString<ErrorResponse>(bodyAsText()).error
    }



    @Test
    fun `an active user passes the status check`() = request("/user", AccountRole.USER, AccountStatus.ACTIVE)
    { response ->

        assertEquals(HttpStatusCode.OK, response.status)
    }


    @Test
    fun `a suspended user gets 403 SUSPENDED`() = request("/user", AccountRole.USER, AccountStatus.SUSPENDED)
    { response ->

        assertEquals(HttpStatusCode.Forbidden, response.status)
        assertEquals(ErrorCode.SUSPENDED, response.errorCode())
    }


    @Test
    fun `a suspended admin on an admin route gets SUSPENDED, not FORBIDDEN`() = request("/admin", AccountRole.ADMIN, AccountStatus.SUSPENDED)
    { response ->

        assertEquals(HttpStatusCode.Forbidden, response.status)
        assertEquals(ErrorCode.SUSPENDED, response.errorCode())
    }


    @Test
    fun `an active admin passes both checks`() = request("/admin", AccountRole.ADMIN, AccountStatus.ACTIVE)
    { response ->

        assertEquals(HttpStatusCode.OK, response.status)
    }


    @Test
    fun `an active non-admin on an admin route still gets FORBIDDEN`() = request("/admin", AccountRole.USER, AccountStatus.ACTIVE)
    { response ->

        assertEquals(HttpStatusCode.Forbidden, response.status)
        assertEquals(ErrorCode.FORBIDDEN, response.errorCode())
    }
}
