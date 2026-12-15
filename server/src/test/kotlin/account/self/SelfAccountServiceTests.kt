package dev.jovanni0.sanctum.server.account.self

import dev.jovanni0.sanctum.server.TestApi
import dev.jovanni0.sanctum.server.TestApi.Companion.PASSWORD
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountTable
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.LastAdminException
import kotlinx.coroutines.runBlocking
import org.jetbrains.exposed.v1.jdbc.deleteAll
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.BeforeEach
import org.testcontainers.junit.jupiter.Testcontainers
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotNull
import kotlin.test.assertTrue



/**
 *  The last-admin rules of `SelfAccountService`. They need a database with exactly one admin, which the shared
 *  database of the route tests can't guarantee.
 */
@Testcontainers
class SelfAccountServiceTests
{
    companion object
    {
        private val api = TestApi("self_account_service_tests")
        private val service get() = api.self_account_service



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
    }



    // the last-admin checks count every admin in the table, so each test starts from an empty one
    @BeforeEach
    fun clearAccounts()
    {
        runBlocking { sharedTransaction { AccountTable.deleteAll() } }
    }



    @Test
    fun `the only admin can't delete its own account`()
    {
        runBlocking {
            val only_admin = api.createAccount("only_admin", AccountRole.ADMIN)

            assertFailsWith<LastAdminException> { service.deleteAccount(only_admin.id, PASSWORD) }
            assertNotNull(api.findAccount(only_admin.id))
            assertTrue(api.schemaExists(only_admin.id))
        }
    }


    @Test
    fun `the only admin can't demote itself`()
    {
        runBlocking {
            val only_admin = api.createAccount("only_admin", AccountRole.ADMIN)

            assertFailsWith<LastAdminException> { service.demoteAccount(only_admin.id) }
            assertEquals(AccountRole.ADMIN, api.findAccount(only_admin.id)!!.role)
        }
    }
}
