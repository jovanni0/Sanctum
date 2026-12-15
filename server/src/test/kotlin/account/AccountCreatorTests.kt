package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.TestApi
import dev.jovanni0.sanctum.server.TestApi.Companion.PASSWORD
import dev.jovanni0.sanctum.server.database.sharedTransaction
import kotlinx.coroutines.runBlocking
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.testcontainers.junit.jupiter.Testcontainers
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFails
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.uuid.Uuid



/**
 *  The schema is created outside the account's transaction, so when the account can't be created the schema has to
 *  be dropped by hand. Without that, every failed signup would leave an orphaned schema behind.
 */
@Testcontainers
class AccountCreatorTests
{
    companion object
    {
        private val api = TestApi("account_creator_tests")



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


        private suspend fun tenantSchemaCount(): Int
        {
            return sharedTransaction()
            {
                exec("SELECT count(*) FROM information_schema.schemata WHERE schema_name LIKE 'tenant%'") { result ->
                    result.next()
                    result.getInt(1)
                } ?: 0
            }
        }
    }



    @Test
    fun `a failure inside the transaction leaves no account and no schema behind`()
    {
        runBlocking {
            var account_id: Uuid? = null

            assertFails()
            {
                api.account_creator.createAccount(
                    Username.parseOrNull("creator_failed")!!,
                    DisplayName.parseOrNull("Creator Failed")!!,
                    PASSWORD,
                    AccountRole.USER,
                    AccountStatus.ACTIVE,
                )
                { id ->
                    account_id = id
                    throw IllegalStateException("the invite was claimed by someone else")
                }
            }

            val failed_id = assertNotNull(account_id)

            assertNull(api.findAccount(failed_id))
            assertFalse(api.schemaExists(failed_id))
        }
    }


    @Test
    fun `a taken username leaves no schema behind`()
    {
        runBlocking {
            api.createAccount("creator_taken")
            val schemas_before = tenantSchemaCount()

            assertFails()
            {
                api.account_creator.createAccount(
                    Username.parseOrNull("creator_taken")!!,
                    DisplayName.parseOrNull("Creator Taken")!!,
                    PASSWORD,
                    AccountRole.USER,
                    AccountStatus.ACTIVE,
                )
            }

            assertEquals(schemas_before, tenantSchemaCount())
        }
    }
}
