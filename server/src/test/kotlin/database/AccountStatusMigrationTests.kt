package dev.jovanni0.sanctum.server.database

import dev.jovanni0.sanctum.server.TestPostgres
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.jetbrains.exposed.v1.jdbc.Database
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.testcontainers.junit.jupiter.Testcontainers
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.uuid.Uuid



@Testcontainers
class AccountStatusMigrationTests
{
    companion object
    {
        private const val VERSION_BEFORE_STATUS = "3"
        private const val CHECK_VIOLATION       = "23514"

        private val EXISTING_ACCOUNT = Uuid.parse("00000000-0000-0000-0000-0000000000a1")

        private val data_source = TestPostgres.createDataSource("account_status_migration_tests")



        private fun migrate(target: String? = null)
        {
            val configuration = Flyway
                .configure()
                .dataSource(data_source)
                .locations("classpath:db/migration/shared")

            if (target != null)
            {
                configuration.target(target)
            }

            configuration.load().migrate()
        }


        @BeforeAll
        @JvmStatic
        fun setUpAll()
        {
            Database.connect(data_source)

            // an account as it existed before V4: no status column yet
            migrate(VERSION_BEFORE_STATUS)
            transaction {
                exec(""" INSERT INTO account (id, username, display_name, password_hash) VALUES ('$EXISTING_ACCOUNT', 'existing', 'Existing', 'hash') """)
            }

            migrate()
        }


        @AfterAll
        @JvmStatic
        fun tearDownAll()
        {
            data_source.close()
        }
    }



    @Test
    fun `accounts that existed before the migration become ACTIVE`()
    {
        val status = transaction {
            exec(""" SELECT status FROM account WHERE id = '$EXISTING_ACCOUNT' """) { result ->
                result.next()
                result.getString("status")
            }
        }

        assertEquals("ACTIVE", status)
    }


    @Test
    fun `the database rejects an unknown status`()
    {
        val exception = assertFailsWith<ExposedSQLException> {
            transaction {
                exec(""" UPDATE account SET status = 'BANNED' WHERE id = '$EXISTING_ACCOUNT' """)
            }
        }

        assertEquals(CHECK_VIOLATION, exception.sqlState)
    }
}
