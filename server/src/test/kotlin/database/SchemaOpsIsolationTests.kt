package database

import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.database.tenantTransaction
import dev.jovanni0.sanctum.server.utils.asSanctumSchemaName
import kotlinx.coroutines.runBlocking
import org.jetbrains.exposed.v1.core.Table
import org.jetbrains.exposed.v1.jdbc.Database
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.testcontainers.junit.jupiter.Testcontainers
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.uuid.Uuid



@Testcontainers
class SchemaOpsIsolationTests
{
    companion object
    {
        private val TENANT_A = Uuid.parse("aaaaaaaa-0000-0000-0000-000000000001")
        private val TENANT_B = Uuid.parse("bbbbbbbb-0000-0000-0000-000000000002")

        // the max pool size has to be 1 for the test to actually test the isolation.
        private val data_source = TestPostgres.createDataSource("SchemaOps_isolation_tests", 1)



        /**
         *  Test table containing just the marker value.
         */
        object MarkerTable : Table("marker")
        {
            val value = text("value")
        }



        /**
         *  Creates the schema, the marker table and inserts the marker value.
         */
        private fun createMarker(schema_name: String, value: String)
        {
            transaction {
                exec(""" CREATE SCHEMA IF NOT EXISTS "$schema_name" """)
                exec(""" CREATE TABLE "$schema_name".marker (value TEXT NOT NULL) """)
                exec(""" INSERT INTO "$schema_name".marker VALUES ('$value') """)
            }
        }


        @BeforeAll
        @JvmStatic
        fun setUpAll()
        {
            Database.connect(data_source)

            createMarker("public", "public")
            createMarker(TENANT_A.asSanctumSchemaName(), "A")
            createMarker(TENANT_B.asSanctumSchemaName(), "B")
        }


        @AfterAll
        @JvmStatic
        fun afterAll()
        {
            data_source.close()
        }
    }



    private fun readMarker(): String
    {
        return MarkerTable
            .selectAll()
            .map { row -> row[MarkerTable.value] }
            .single()
    }


    @Test
    fun `a tenant transaction reads from the requested tenant`()
    {
        val value = runBlocking {
            tenantTransaction(TENANT_B)
            {
                readMarker()
            }
        }

        assertEquals("B", value)
    }


    @Test
    fun `a shared transaction reads from the public schema`()
    {
        val value = runBlocking {
            sharedTransaction { readMarker() }
        }

        assertEquals("public", value)
    }


    @Test
    fun `data does not leak between transactions in different schemas`()
    {
        runBlocking {
            tenantTransaction(TENANT_A) { readMarker() }
        }

        val result = runBlocking {
            sharedTransaction { readMarker() }
        }

        assertEquals("public", result)
    }
}
