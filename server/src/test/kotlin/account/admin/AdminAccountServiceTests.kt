package dev.jovanni0.sanctum.server.account.admin

import dev.jovanni0.sanctum.server.TestApi
import dev.jovanni0.sanctum.server.TestApi.Companion.PASSWORD
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.AccountTable
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.ForbiddenException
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
 *  The guards in `AdminAccountService` that the API can't reach: they only matter when the caller's role changes
 *  between its token being checked and the action running.
 */
@Testcontainers
class AdminAccountServiceTests
{
    companion object
    {
        private val api = TestApi("admin_account_service_tests")
        private val service get() = api.admin_account_service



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
    fun `the only admin can't be demoted, even by a caller that is no longer an admin`()
    {
        runBlocking {
            val former_admin = api.createAccount("former_admin")
            val only_admin   = api.createAccount("only_admin", AccountRole.ADMIN)

            assertFailsWith<LastAdminException> { service.updateRole(former_admin.id, only_admin.id, AccountRole.USER, null) }
            assertEquals(AccountRole.ADMIN, api.findAccount(only_admin.id)!!.role)
        }
    }


    @Test
    fun `a caller demoted since its token was checked can't delete accounts`()
    {
        runBlocking {
            val demoted_caller = api.createAccount("demoted_caller")
            val target         = api.createAccount("delete_target")

            assertFailsWith<ForbiddenException> { service.deleteAccount(demoted_caller.id, target.id, PASSWORD) }
            assertNotNull(api.findAccount(target.id))
            assertTrue(api.schemaExists(target.id))
        }
    }

    @Test
    fun `the only admin can't be suspended, even by a caller that is no longer an admin`()
    {
        runBlocking {
            val former_admin = api.createAccount("former_admin")
            val only_admin   = api.createAccount("only_admin", AccountRole.ADMIN)

            assertFailsWith<LastAdminException> { service.updateStatus(former_admin.id, only_admin.id, AccountStatus.SUSPENDED) }
            assertEquals(AccountStatus.ACTIVE, api.findAccount(only_admin.id)!!.status)
        }
    }
}
