package dev.jovanni0.sanctum.server.database

import dev.jovanni0.sanctum.server.TestPostgres
import kotlinx.coroutines.runBlocking
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.core.TextColumnType
import org.jetbrains.exposed.v1.jdbc.Database
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.assertDoesNotThrow
import org.testcontainers.junit.jupiter.Testcontainers
import kotlin.test.Test
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlin.uuid.Uuid



@Testcontainers
class SchemaOpsMigrationTests
{
    companion object
    {
        private const val TEST_MIGRATIONS = "classpath:db/test-migration/tenant"
        private const val MARKER_TABLE    = "marker"

        private val CREATED_TENANT    = Uuid.parse("00000000-0000-0000-0000-000000000001")
        private val MIGRATED_TENANT_A = Uuid.parse("00000000-0000-0000-0000-000000000002")
        private val MIGRATED_TENANT_B = Uuid.parse("00000000-0000-0000-0000-000000000003")
        private val REPEATED_TENANT   = Uuid.parse("00000000-0000-0000-0000-000000000004")

        private val data_source = TestPostgres.createDataSource("SchemaOps_migration_tests")
        private val schema_ops  = SchemaOps(data_source, TEST_MIGRATIONS)



        @BeforeAll
        @JvmStatic
        fun setUpAll()
        {
            Database.connect(data_source)

            // the real shared migrations, because migrateAllTenantSchemas reads the account table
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
         *  Creates an account and an empty schema for it, without migrating the schema.
         */
        private fun createAccountWithEmptySchema(account_id: Uuid)
        {
            transaction {
                val username = account_id.toHexString()     // 32 lowercase hex digits: a valid username
                exec(""" INSERT INTO account (id, username, display_name, password_hash) VALUES ('$account_id', '$username', '$username', 'hash') """)
                exec(""" CREATE SCHEMA "${account_id.asSanctumSchemaName()}" """)
            }
        }


        /**
         *  Checks whether the specified table exists in the specified schema.
         */
        private fun tableExists(schema_name: String, table_name: String): Boolean
        {
            return transaction {
                exec(
                    "SELECT 1 FROM information_schema.tables WHERE table_schema = ? AND table_name = ?",
                    listOf(TextColumnType() to schema_name, TextColumnType() to table_name),
                ) { result -> result.next() } ?: false
            }
        }
    }



    @Test
    fun `creating a tenant schema migrates it`()
    {
        runBlocking { schema_ops.createTenantSchema(CREATED_TENANT) }

        assertTrue(tableExists(CREATED_TENANT.asSanctumSchemaName(), MARKER_TABLE))
    }


    @Test
    fun `migrating all tenants migrates every account's schema`()
    {
        createAccountWithEmptySchema(MIGRATED_TENANT_A)
        createAccountWithEmptySchema(MIGRATED_TENANT_B)

        assertFalse(tableExists(MIGRATED_TENANT_A.asSanctumSchemaName(), MARKER_TABLE))
        assertFalse(tableExists(MIGRATED_TENANT_B.asSanctumSchemaName(), MARKER_TABLE))

        runBlocking { schema_ops.migrateAllSchemas() }

        assertTrue(tableExists(MIGRATED_TENANT_A.asSanctumSchemaName(), MARKER_TABLE))
        assertTrue(tableExists(MIGRATED_TENANT_B.asSanctumSchemaName(), MARKER_TABLE))
    }


    @Test
    fun `migrating an up-to-date schema again changes nothing`()
    {
        createAccountWithEmptySchema(REPEATED_TENANT)
        runBlocking { schema_ops.migrateAllSchemas() }

        assertDoesNotThrow { runBlocking { schema_ops.migrateAllSchemas() } }

        assertTrue(tableExists(REPEATED_TENANT.asSanctumSchemaName(), MARKER_TABLE))
    }
}
