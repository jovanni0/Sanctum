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
import kotlin.test.Test
import kotlin.test.assertEquals



class PermanentPasswordAuthorizationTests
{
    /**
     *  The same nesting as the application: status, then permanent password, then role.
     */
    private fun Route.testRoutes()
    {
        authenticate(JWT_NAME)
        {
            requireStatus(AccountStatus.ACTIVE)
            {
                requirePermanentPassword()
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
    }


    /**
     *  Sends an authenticated GET to `path` as an account in the given state.
     */
    private fun request(
        path:                 String,
        must_change_password: Boolean,
        role:                 AccountRole   = AccountRole.USER,
        status:               AccountStatus = AccountStatus.ACTIVE,
        check:                suspend (HttpResponse) -> Unit,
    ) = testApplication()
    {
        application {
            configureAuthentication(REALM, jwt_service)
            {
                AccountTokenInfo(TOKEN_VERSION, role, status, must_change_password)
            }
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
    fun `an account with a permanent password passes`() = request("/user", must_change_password = false)
    { response ->

        assertEquals(HttpStatusCode.OK, response.status)
    }


    @Test
    fun `an account with a temporary password gets 403 PASSWORD_CHANGE_REQUIRED`() = request("/user", must_change_password = true)
    { response ->

        assertEquals(HttpStatusCode.Forbidden, response.status)
        assertEquals(ErrorCode.PASSWORD_CHANGE_REQUIRED, response.errorCode())
    }


    @Test
    fun `a suspended account with a temporary password gets SUSPENDED`() = request("/user", must_change_password = true, status = AccountStatus.SUSPENDED)
    { response ->

        assertEquals(HttpStatusCode.Forbidden, response.status)
        assertEquals(ErrorCode.SUSPENDED, response.errorCode())
    }


    @Test
    fun `an admin with a temporary password gets PASSWORD_CHANGE_REQUIRED, not FORBIDDEN`() = request("/admin", must_change_password = true, role = AccountRole.ADMIN)
    { response ->

        assertEquals(HttpStatusCode.Forbidden, response.status)
        assertEquals(ErrorCode.PASSWORD_CHANGE_REQUIRED, response.errorCode())
    }


    @Test
    fun `a user with a temporary password on an admin route gets PASSWORD_CHANGE_REQUIRED`() = request("/admin", must_change_password = true)
    { response ->

        assertEquals(HttpStatusCode.Forbidden, response.status)
        assertEquals(ErrorCode.PASSWORD_CHANGE_REQUIRED, response.errorCode())
    }


    @Test
    fun `an admin with a permanent password still passes the role check`() = request("/admin", must_change_password = false, role = AccountRole.ADMIN)
    { response ->

        assertEquals(HttpStatusCode.OK, response.status)
    }
}
