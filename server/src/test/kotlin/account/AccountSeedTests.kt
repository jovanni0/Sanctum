package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.TestApi
import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.authentication.PasswordState
import dev.jovanni0.sanctum.server.database.sharedTransaction
import io.ktor.server.testing.testApplication
import kotlinx.coroutines.runBlocking
import org.jetbrains.exposed.v1.jdbc.deleteAll
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.BeforeEach
import org.testcontainers.junit.jupiter.Testcontainers
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFails
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull



@Testcontainers
class AccountSeedTests
{
    companion object
    {
        private const val SEED_PASSWORD = "seed_password"

        private val api = TestApi("account_seed_tests")



        @BeforeAll
        @JvmStatic
        fun setUpAll()
        {
            api.start()
        }


        @AfterAll
        @JvmStatic
        fun tearDownAll()
        {
            api.close()
        }


        /**
         *  Starts a server whose only module is the seed, like the start of `module`.
         */
        private fun startServer() = testApplication()
        {
            application { seedAdminAccount(SEED_PASSWORD, api.account_repo, api.account_creator) }

            startApplication()
        }


        private suspend fun findByUsername(username: String): AccountRow?
        {
            return sharedTransaction { api.account_repo.findByUsername(Username.parseOrNull(username)!!) }
        }
    }



    // whether the seed runs depends on the admins in the table, so each test starts from an empty one
    @BeforeEach
    fun clearAccounts()
    {
        runBlocking { sharedTransaction { AccountTable.deleteAll() } }
    }



    @Test
    fun `a server without an admin creates one with the seed password`()
    {
        startServer()

        runBlocking {
            val admin = assertNotNull(findByUsername("admin"))

            assertEquals(AccountRole.ADMIN, admin.role)
            assertIs<PasswordState.Accepted>(PasswordHasher.checkHash(SEED_PASSWORD, admin.password_hash))
        }
    }


    @Test
    fun `a server that has an admin creates nothing`()
    {
        runBlocking { api.createAccount("existing_admin", AccountRole.ADMIN) }

        startServer()

        runBlocking {
            assertNull(findByUsername("admin"))
            assertEquals(1, sharedTransaction { api.account_repo.findAll() }.size)
        }
    }


    @Test
    fun `a user account named admin stops the server from starting`()
    {
        runBlocking { api.createAccount("admin") }

        assertFails { startServer() }

        runBlocking {
            assertEquals(AccountRole.USER, findByUsername("admin")!!.role)
            assertEquals(1, sharedTransaction { api.account_repo.findAll() }.size)
        }
    }
}
