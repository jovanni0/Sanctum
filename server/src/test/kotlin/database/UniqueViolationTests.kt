package dev.jovanni0.sanctum.server.database

import dev.jovanni0.sanctum.server.TestApi
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.DisplayName
import dev.jovanni0.sanctum.server.account.Username
import kotlinx.coroutines.runBlocking
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.testcontainers.junit.jupiter.Testcontainers
import java.time.Instant
import kotlin.test.Test
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlin.uuid.Uuid



/**
 *  `UniqueViolation` is what turns a lost race for a username into `USERNAME_TAKEN` instead of a 500, so it is
 *  checked against a real violation from PostgreSQL.
 */
@Testcontainers
class UniqueViolationTests
{
    companion object
    {
        private val api = TestApi("unique_violation_tests")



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



    @Test
    fun `a duplicate username is recognized by its constraint, and only by that one`()
    {
        runBlocking {
            api.createAccount("duplicate_name")

            val exception = assertFailsWith<ExposedSQLException>
            {
                sharedTransaction()
                {
                    api.account_repo.insert(
                        Uuid.random(),
                        Username.parseOrNull("duplicate_name")!!,
                        DisplayName.parseOrNull("Duplicate")!!,
                        "hash",
                        AccountRole.USER,
                        AccountStatus.ACTIVE,
                        false,
                        Instant.now(),
                    )
                }
            }

            assertTrue(UniqueViolation.isOn(exception, "account_username_unique"))
            assertFalse(UniqueViolation.isOn(exception, "invite_pkey"))
        }
    }
}
