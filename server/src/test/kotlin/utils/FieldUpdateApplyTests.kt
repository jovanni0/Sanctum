package utils

import com.zaxxer.hikari.HikariConfig
import com.zaxxer.hikari.HikariDataSource
import dev.jovanni0.sanctum.server.utils.FieldUpdate
import dev.jovanni0.sanctum.server.utils.updateIfPresent
import org.jetbrains.exposed.v1.core.Table
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.statements.UpdateStatement
import org.jetbrains.exposed.v1.jdbc.Database
import org.jetbrains.exposed.v1.jdbc.SchemaUtils
import org.jetbrains.exposed.v1.jdbc.deleteAll
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.BeforeEach
import org.testcontainers.junit.jupiter.Container
import org.testcontainers.junit.jupiter.Testcontainers
import org.testcontainers.postgresql.PostgreSQLContainer
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull



@Testcontainers
class FieldUpdateApplyTests
{
    companion object
    {
        @Container
        @JvmStatic
        val postgres = PostgreSQLContainer("postgres:16")

        lateinit var data_source: HikariDataSource

        const val TABLE_NAME           = "test_table"
        const val RECORD_ID            = 1
        const val RECORD_INITIAL_NAME  = "field1"
        const val RECORD_INITIAL_COUNT = 10


        @BeforeAll
        @JvmStatic
        fun setUpAll()
        {
            val hikari_config = HikariConfig().apply {
                jdbcUrl  = postgres.jdbcUrl
                username = postgres.username
                password = postgres.password
                schema   = "public"
            }

            data_source = HikariDataSource(hikari_config)
            Database.connect(data_source)

            transaction {
                SchemaUtils.create(TestTable)
            }
        }


        @AfterAll
        @JvmStatic
        fun afterAll()
        {
            if (::data_source.isInitialized)
            {
                data_source.close()
            }
        }
    }



    object TestTable : Table(TABLE_NAME)
    {
        val id    = integer("id")
        val name  = text("name").nullable()
        val count = integer("count").nullable()

        override val primaryKey = PrimaryKey(id)
    }



    private data class TestTableRow(val name: String?, val count: Int?)



    private fun updateRow(body: TestTable.(UpdateStatement) -> Unit)
    {
        transaction {
            TestTable.update(where = { TestTable.id eq RECORD_ID }, body = body)
        }
    }


    private fun readRow(): TestTableRow
    {
        return transaction {
            TestTable
                .selectAll()
                .where { TestTable.id eq RECORD_ID }
                .single()
                .let { TestTableRow(it[TestTable.name], it[TestTable.count]) }
        }
    }



    @BeforeEach
    fun setUpEach()
    {
        transaction {
            TestTable.deleteAll()
            TestTable.insert {
                it[TestTable.id]    = RECORD_ID
                it[TestTable.name]  = RECORD_INITIAL_NAME
                it[TestTable.count] = RECORD_INITIAL_COUNT
            }
        }
    }



    @Test
    fun `Replace with a value sets the column to that value`()
    {
        val name_update = FieldUpdate.Replace("new value")

        updateRow {
            it.updateIfPresent(TestTable.name, name_update)
        }
        val result = readRow()

        assertEquals(name_update.value, result.name)
    }


    @Test
    fun `Replace with null clears the column`()
    {
        val name_update = FieldUpdate.Replace(null)

        updateRow {
            it.updateIfPresent(TestTable.name, name_update)
        }
        val result = readRow()

        assertNull(result.name)
    }


    @Test
    fun `Keep leaves the column unchanged`()
    {
        val name_update  = FieldUpdate.Keep
        val count_update = FieldUpdate.Replace(0)

        updateRow {
            it.updateIfPresent(TestTable.name, name_update)
            it.updateIfPresent(TestTable.count, count_update)
        }
        val result = readRow()

        assertEquals(RECORD_INITIAL_NAME, result.name)
        assertEquals(count_update.value, result.count)
    }
}
