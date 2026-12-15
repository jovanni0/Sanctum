package dev.jovanni0.sanctum.server

import dev.jovanni0.sanctum.server.account.AccountCreator
import dev.jovanni0.sanctum.server.account.AccountRepository
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountRow
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.admin.AdminAccountService
import dev.jovanni0.sanctum.server.account.DisplayName
import dev.jovanni0.sanctum.server.account.self.SelfAccountService
import dev.jovanni0.sanctum.server.account.Username
import dev.jovanni0.sanctum.server.authentication.AuthenticationService
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.REALM
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.jwt_service
import dev.jovanni0.sanctum.server.authentication.configureAuthentication
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.error.ErrorResponse
import dev.jovanni0.sanctum.server.error.configureStatusPages
import dev.jovanni0.sanctum.server.invite.InviteRepository
import dev.jovanni0.sanctum.server.invite.InviteService
import dev.jovanni0.sanctum.server.serialization.configureSerialization
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.post
import io.ktor.client.request.put
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.contentType
import io.ktor.server.testing.ApplicationTestBuilder
import io.ktor.server.testing.testApplication
import kotlinx.serialization.json.Json
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.jdbc.Database
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.Nested
import org.testcontainers.junit.jupiter.Testcontainers
import java.time.Clock
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.uuid.Uuid



/**
 *  Which plugins guard which routes, through the real route tree.
 *  The plugins' own rules are tested in `authorization/`; this only checks the wiring.
 */
@Testcontainers
class ApiRoutesTests
{
    companion object
    {
        private const val PASSWORD     = "password123"
        private const val NEW_PASSWORD = "new_password456"

        private val ADMIN_ID = Uuid.parse("00000000-0000-0000-0000-0000000000ad")

        private val data_source = TestPostgres.createDataSource("api_routes_tests")
        private val clock       = Clock.systemUTC()

        private val account_repo          = AccountRepository()
        private val invite_repo           = InviteRepository()
        private val schema_ops            = SchemaOps(data_source, "classpath:db/migration/tenant")
        private val account_creator       = AccountCreator(account_repo, schema_ops, clock)
        private val self_account_service  = SelfAccountService(account_repo, schema_ops, clock, jwt_service)
        private val admin_account_service = AdminAccountService(account_repo, schema_ops, clock)
        private val auth_service          = AuthenticationService(account_repo, invite_repo, jwt_service, account_creator, clock)
        private val invite_service        = InviteService(clock, invite_repo)



        @BeforeAll
        @JvmStatic
        fun setUpAll()
        {
            Database.connect(data_source)

            Flyway
                .configure()
                .dataSource(data_source)
                .locations("classpath:db/migration/shared")
                .load()
                .migrate()
        }


        @AfterAll
        @JvmStatic
        fun tearDownAll()
        {
            data_source.close()
        }


        /**
         *  Creates an account and returns a valid token for it.
         *  With `temporary_password`, the account is reset by an admin first, like a real reset.
         */
        private suspend fun tokenFor(
            username:           String,
            role:               AccountRole   = AccountRole.USER,
            status:             AccountStatus = AccountStatus.ACTIVE,
            temporary_password: Boolean       = false,
        ): String
        {
            val created = account_creator.createAccount(Username.parseOrNull(username)!!, DisplayName.parseOrNull(username)!!, PASSWORD, role, status)

            if (temporary_password)
            {
                admin_account_service.resetPassword(ADMIN_ID, created.id)
            }

            val account: AccountRow = sharedTransaction { account_repo.findById(created.id) }!!

            return jwt_service.createToken(account.id, account.token_version)
        }


        private fun HttpRequestBuilder.bearer(token: String)
        {
            header(HttpHeaders.Authorization, "Bearer $token")
        }


        private fun HttpRequestBuilder.json(body: String)
        {
            contentType(ContentType.Application.Json)
            setBody(body)
        }


        private suspend fun HttpResponse.errorCode(): ErrorCode
        {
            return Json.decodeFromString<ErrorResponse>(bodyAsText()).error
        }
    }


    /**
     *  The real routes, with the same plugins as `module`. Only the database differs.
     */
    private fun withApi(test: suspend ApplicationTestBuilder.() -> Unit) = testApplication()
    {
        application {
            configureSerialization()
            configureStatusPages()
            configureAuthentication(REALM, jwt_service) { id -> sharedTransaction { account_repo.findTokenInfo(id) } }
        }
        routing { apiRoutes("test", auth_service, self_account_service, admin_account_service, invite_service) }

        test()
    }



    @Nested
    inner class TemporaryPassword
    {
        @Test
        fun `a temporary password can read its own account`() = withApi()
        {
            val token = tokenFor("routes_temp_me", temporary_password = true)

            val response = client.get("/accounts/me") { bearer(token) }

            assertEquals(HttpStatusCode.OK, response.status)
        }


        @Test
        fun `a temporary password can complete the reset`() = withApi()
        {
            val token = tokenFor("routes_temp_complete", temporary_password = true)

            val response = client.post("/accounts/me/password/complete-reset")
            {
                bearer(token)
                json("""{ "new_password": "$NEW_PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.OK, response.status)
        }


        @Test
        fun `a temporary password can't use the normal password change`() = withApi()
        {
            val token = tokenFor("routes_temp_password", temporary_password = true)

            val response = client.put("/accounts/me/password")
            {
                bearer(token)
                json("""{ "current_password": "$PASSWORD", "new_password": "$NEW_PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.PASSWORD_CHANGE_REQUIRED, response.errorCode())
        }


        @Test
        fun `an admin with a temporary password can't manage invites`() = withApi()
        {
            val token = tokenFor("routes_temp_admin", role = AccountRole.ADMIN, temporary_password = true)

            val response = client.get("/invites") { bearer(token) }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.PASSWORD_CHANGE_REQUIRED, response.errorCode())
        }
    }



    @Nested
    inner class Suspended
    {
        @Test
        fun `a suspended account can't read its own account`() = withApi()
        {
            val token = tokenFor("routes_suspended", status = AccountStatus.SUSPENDED)

            val response = client.get("/accounts/me") { bearer(token) }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.SUSPENDED, response.errorCode())
        }
    }



    @Nested
    inner class Roles
    {
        @Test
        fun `a user can't manage invites`() = withApi()
        {
            val token = tokenFor("routes_user_invites")

            val response = client.get("/invites") { bearer(token) }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.FORBIDDEN, response.errorCode())
        }


        @Test
        fun `a user can't reset another account's password`() = withApi()
        {
            val token = tokenFor("routes_user_reset")

            val response = client.post("/accounts/${Uuid.random()}/reset-password") { bearer(token) }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.FORBIDDEN, response.errorCode())
        }


        @Test
        fun `an active admin can manage invites`() = withApi()
        {
            val token = tokenFor("routes_admin_invites", role = AccountRole.ADMIN)

            val response = client.get("/invites") { bearer(token) }

            assertEquals(HttpStatusCode.OK, response.status)
        }
    }
}
