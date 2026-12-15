package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.TestPostgres
import dev.jovanni0.sanctum.server.authentication.AuthenticationService
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.REALM
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.jwt_service
import dev.jovanni0.sanctum.server.authentication.JWT_NAME
import dev.jovanni0.sanctum.server.authentication.configureAuthentication
import dev.jovanni0.sanctum.server.authorization.requireStatus
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.AccountSuspendedException
import dev.jovanni0.sanctum.server.error.CredentialsInvalidException
import dev.jovanni0.sanctum.server.error.configureStatusPages
import dev.jovanni0.sanctum.server.invite.InviteCode
import dev.jovanni0.sanctum.server.invite.InviteRepository
import dev.jovanni0.sanctum.server.serialization.FieldUpdate
import dev.jovanni0.sanctum.server.serialization.configureSerialization
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.authenticate
import io.ktor.server.response.respond
import io.ktor.server.routing.get
import io.ktor.server.testing.testApplication
import kotlinx.coroutines.runBlocking
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.jdbc.Database
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.Nested
import org.testcontainers.junit.jupiter.Testcontainers
import java.time.Clock
import java.time.Duration
import java.time.Instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue



@Testcontainers
class AccountStatusIntegrationTests
{
    companion object
    {
        private const val PASSWORD       = "password123"
        private const val WRONG_PASSWORD = "wrong_password"

        private val data_source = TestPostgres.createDataSource("account_status_integration_tests")
        private val clock       = Clock.systemUTC()

        private val account_repo    = AccountRepository()
        private val invite_repo     = InviteRepository()
        private val schema_ops      = SchemaOps(data_source, "classpath:db/migration/tenant")
        private val account_creator = AccountCreator(account_repo, schema_ops, clock)
        private val auth_service    = AuthenticationService(account_repo, invite_repo, jwt_service, account_creator, clock)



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
         *  Creates an account through the real service. Every test uses its own username,
         *  because the database is shared by all tests in this class.
         */
        private suspend fun createAccount(username: String, status: AccountStatus, role: AccountRole = AccountRole.USER): AccountRow
        {
            return account_creator.createAccount(
                username     = Username.parseOrNull(username)!!,
                display_name = DisplayName.parseOrNull(username)!!,
                password     = PASSWORD,
                role         = role,
                status       = status,
            )
        }
    }



    @Nested
    inner class Login
    {
        @Test
        fun `a suspended account with the correct password gets SUSPENDED`()
        {
            runBlocking {
                createAccount("suspended_correct", AccountStatus.SUSPENDED)

                assertFailsWith<AccountSuspendedException>()
                {
                    auth_service.login("suspended_correct", PASSWORD)
                }
            }
        }


        @Test
        fun `a suspended account with a wrong password gets CREDENTIALS_INVALID`()
        {
            runBlocking {
                createAccount("suspended_wrong", AccountStatus.SUSPENDED)

                assertFailsWith<CredentialsInvalidException>()
                {
                    auth_service.login("suspended_wrong", WRONG_PASSWORD)
                }
            }
        }


        @Test
        fun `an active account with the correct password gets a token`()
        {
            runBlocking {
                createAccount("active_login", AccountStatus.ACTIVE)

                val token = auth_service.login("active_login", PASSWORD)

                assertTrue(token.isNotBlank())
            }
        }
    }


    @Nested
    inner class Signup
    {
        @Test
        fun `signing up creates an active account`()
        {
            runBlocking {
                val admin  = createAccount("invite_creator", AccountStatus.ACTIVE, AccountRole.ADMIN)
                val invite = InviteCode.generate()

                sharedTransaction()
                {
                    invite_repo.insert(invite, admin.id, Instant.now(clock).plus(Duration.ofDays(1)))
                }

                auth_service.signup(invite.value, "signed_up", "Signed Up", PASSWORD)

                val account = sharedTransaction()
                {
                    account_repo.findByUsername(Username.parseOrNull("signed_up")!!)
                }!!

                assertEquals(AccountStatus.ACTIVE, account.status)
            }
        }
    }


    @Nested
    inner class Requests
    {
        @Test
        fun `a suspension applies to the next request made with an existing token`() = testApplication()
        {
            val account = createAccount("suspended_later", AccountStatus.ACTIVE)
            val token   = jwt_service.createToken(account.id, account.token_version)

            application {
                configureAuthentication(REALM, jwt_service) { id -> sharedTransaction { account_repo.findTokenInfo(id) } }
                configureSerialization()
                configureStatusPages()
            }

            routing {
                authenticate(JWT_NAME)
                {
                    requireStatus(AccountStatus.ACTIVE)
                    {
                        get("/test")
                        {
                            call.respond(HttpStatusCode.OK)
                        }
                    }
                }
            }

            val before = client.get("/test") { header(HttpHeaders.Authorization, "Bearer $token") }
            assertEquals(HttpStatusCode.OK, before.status)

            sharedTransaction()
            {
                account_repo.update(account.id, status = FieldUpdate.Replace(AccountStatus.SUSPENDED))
            }

            val after = client.get("/test") { header(HttpHeaders.Authorization, "Bearer $token") }
            assertEquals(HttpStatusCode.Forbidden, after.status)
        }
    }
}
