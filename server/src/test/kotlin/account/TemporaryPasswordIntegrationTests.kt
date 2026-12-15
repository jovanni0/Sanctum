package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.MutableClock
import dev.jovanni0.sanctum.server.TestPostgres
import dev.jovanni0.sanctum.server.account.admin.AdminAccountService
import dev.jovanni0.sanctum.server.account.self.SelfAccountService
import dev.jovanni0.sanctum.server.authentication.AuthenticationService
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.jwt_service
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.AccountNotFoundException
import dev.jovanni0.sanctum.server.error.CredentialsInvalidException
import dev.jovanni0.sanctum.server.error.PasswordChangeNotRequiredException
import dev.jovanni0.sanctum.server.error.PasswordInvalidException
import dev.jovanni0.sanctum.server.error.SelfActionException
import dev.jovanni0.sanctum.server.error.TemporaryPasswordExpiredException
import dev.jovanni0.sanctum.server.invite.InviteRepository
import kotlinx.coroutines.runBlocking
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.jdbc.Database
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.testcontainers.junit.jupiter.Testcontainers
import java.time.Duration
import java.time.Instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue
import kotlin.uuid.Uuid



@Testcontainers
class TemporaryPasswordIntegrationTests
{
    companion object
    {
        private const val PASSWORD     = "password123"
        private const val NEW_PASSWORD = "new_password456"

        // the admin's id only matters for the self-reset check, so it doesn't need a real account
        private val ADMIN_ID = Uuid.parse("00000000-0000-0000-0000-0000000000ad")

        private val data_source = TestPostgres.createDataSource("temporary_password_integration_tests")
        private val clock       = MutableClock(Instant.parse("2026-06-01T00:00:00Z"))

        private val account_repo          = AccountRepository()
        private val schema_ops            = SchemaOps(data_source, "classpath:db/migration/tenant")
        private val account_creator       = AccountCreator(account_repo, schema_ops, clock)
        private val self_account_service  = SelfAccountService(account_repo, schema_ops, clock, jwt_service)
        private val admin_account_service = AdminAccountService(account_repo, schema_ops, clock)
        private val auth_service          = AuthenticationService(account_repo, InviteRepository(), jwt_service, account_creator, clock)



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
         *  Creates an active user with `PASSWORD`. Every test uses its own username: the database is shared.
         */
        private suspend fun createAccount(username: String): AccountRow
        {
            return account_creator.createAccount(
                username     = Username.parseOrNull(username)!!,
                display_name = DisplayName.parseOrNull(username)!!,
                password     = PASSWORD,
                role         = AccountRole.USER,
                status       = AccountStatus.ACTIVE,
            )
        }


        private suspend fun findAccount(id: Uuid): AccountRow
        {
            return sharedTransaction { account_repo.findById(id) }!!
        }
    }



    // reset

    @Test
    fun `after a reset, the temporary password logs in and the old one doesn't`()
    {
        runBlocking {
            val account = createAccount("reset_login")
            val reset   = admin_account_service.resetPassword(ADMIN_ID, account.id)

            assertTrue(auth_service.login("reset_login", reset.temporary_password).isNotBlank())
            assertFailsWith<CredentialsInvalidException> { auth_service.login("reset_login", PASSWORD) }
        }
    }


    @Test
    fun `a reset marks the password as temporary`()
    {
        runBlocking {
            val account = createAccount("reset_flag")

            admin_account_service.resetPassword(ADMIN_ID, account.id)

            assertTrue(findAccount(account.id).must_change_password)
        }
    }


    @Test
    fun `a reset signs out the account's existing sessions`()
    {
        runBlocking {
            val account = createAccount("reset_version")

            admin_account_service.resetPassword(ADMIN_ID, account.id)

            assertNotEquals(account.token_version, findAccount(account.id).token_version)
        }
    }


    @Test
    fun `a reset reports an expiry one lifetime after the reset`()
    {
        runBlocking {
            val account  = createAccount("reset_expiry")
            val reset_at = clock.instant()

            val reset = admin_account_service.resetPassword(ADMIN_ID, account.id)

            assertEquals(reset_at.plus(AccountRow.TEMPORARY_PASSWORD_LIFETIME), reset.expires_at)
        }
    }


    @Test
    fun `an admin can't reset their own password`()
    {
        runBlocking {
            assertFailsWith<SelfActionException> { admin_account_service.resetPassword(ADMIN_ID, ADMIN_ID) }
        }
    }


    @Test
    fun `resetting an account that doesn't exist gets ACCOUNT_NOT_FOUND`()
    {
        runBlocking {
            assertFailsWith<AccountNotFoundException> { admin_account_service.resetPassword(ADMIN_ID, Uuid.random()) }
        }
    }



    // login with a temporary password

    @Test
    fun `a temporary password logs in before it expires`()
    {
        runBlocking {
            val account = createAccount("temp_valid")
            val reset   = admin_account_service.resetPassword(ADMIN_ID, account.id)

            clock.advance(AccountRow.TEMPORARY_PASSWORD_LIFETIME.minusHours(1))

            assertTrue(auth_service.login("temp_valid", reset.temporary_password).isNotBlank())
        }
    }


    @Test
    fun `an expired temporary password gets TEMPORARY_PASSWORD_EXPIRED`()
    {
        runBlocking {
            val account = createAccount("temp_expired")
            val reset   = admin_account_service.resetPassword(ADMIN_ID, account.id)

            clock.advance(AccountRow.TEMPORARY_PASSWORD_LIFETIME.plusHours(1))

            assertFailsWith<TemporaryPasswordExpiredException> { auth_service.login("temp_expired", reset.temporary_password) }
        }
    }


    @Test
    fun `a wrong password on an expired account still gets CREDENTIALS_INVALID`()
    {
        runBlocking {
            val account = createAccount("temp_expired_wrong")
            admin_account_service.resetPassword(ADMIN_ID, account.id)

            clock.advance(AccountRow.TEMPORARY_PASSWORD_LIFETIME.plusHours(1))

            assertFailsWith<CredentialsInvalidException> { auth_service.login("temp_expired_wrong", "wrong_password") }
        }
    }


    @Test
    fun `a permanent password never expires`()
    {
        runBlocking {
            createAccount("permanent_old")

            clock.advance(Duration.ofDays(3650))

            assertTrue(auth_service.login("permanent_old", PASSWORD).isNotBlank())
        }
    }



    // completing the reset

    @Test
    fun `completing a reset replaces the temporary password and clears the flag`()
    {
        runBlocking {
            val account = createAccount("complete_ok")
            val reset   = admin_account_service.resetPassword(ADMIN_ID, account.id)

            self_account_service.completePasswordReset(account.id, NEW_PASSWORD)

            assertFalse(findAccount(account.id).must_change_password)
            assertTrue(auth_service.login("complete_ok", NEW_PASSWORD).isNotBlank())
            assertFailsWith<CredentialsInvalidException> { auth_service.login("complete_ok", reset.temporary_password) }
        }
    }


    @Test
    fun `completing a reset signs out the temporary password's sessions`()
    {
        runBlocking {
            val account = createAccount("complete_version")
            admin_account_service.resetPassword(ADMIN_ID, account.id)
            val version_after_reset = findAccount(account.id).token_version

            val result = self_account_service.completePasswordReset(account.id, NEW_PASSWORD)

            assertNotEquals(version_after_reset, result.account.token_version)
        }
    }


    @Test
    fun `an account without a temporary password can't complete a reset`()
    {
        runBlocking {
            val account = createAccount("complete_not_flagged")

            assertFailsWith<PasswordChangeNotRequiredException> { self_account_service.completePasswordReset(account.id, NEW_PASSWORD) }
        }
    }


    @Test
    fun `the temporary password can't become the new password`()
    {
        runBlocking {
            val account = createAccount("complete_reuse")
            val reset   = admin_account_service.resetPassword(ADMIN_ID, account.id)

            assertFailsWith<PasswordInvalidException> { self_account_service.completePasswordReset(account.id, reset.temporary_password) }
        }
    }
}
