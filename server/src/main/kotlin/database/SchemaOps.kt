package dev.jovanni0.sanctum.server.database

import dev.jovanni0.sanctum.server.account.AccountTable
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.jdbc.JdbcTransaction
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import javax.sql.DataSource
import kotlin.uuid.Uuid



/**
 *  Creates, migrates and drops schemas with Flyway. Each instance runs one set of migrations: `shared` for `public`,
 *  `tenant` for the schema of each account.
 */
class SchemaOps(
    private val data_source:        DataSource,
    private val migration_location: String,
)
{
    /**
     *  Migrates the named schema to the latest version of this instance's migrations.
     */
    fun migrateSchema(schema_name: String)
    {
        Flyway
            .configure()
            .dataSource(data_source)
            .schemas(schema_name)
            .locations(migration_location)
            .load()
            .migrate()
    }


    /**
     *  Migrates the schema of every account. Runs at startup, so a new server version updates every account.
     */
    suspend fun migrateAllSchemas()
    {
        val schema_names = sharedTransaction()
        {
            AccountTable
                .select(AccountTable.id)
                .map { id -> id[AccountTable.id].asSanctumSchemaName() }
        }

        for (schema in schema_names)
        {
            migrateSchema(schema)
        }
    }


    /**
     *  Creates and migrates the account's schema, outside of any transaction the caller has open.
     */
    suspend fun createTenantSchema(account_id: Uuid)
    {
        val schema_name = account_id.asSanctumSchemaName()

        withContext(Dispatchers.IO)
        {
            transaction { exec(""" CREATE SCHEMA "$schema_name" """) }

            migrateSchema(schema_name)
        }
    }


    /**
     *  Drops the account's schema, if it exists, in its own transaction.
     */
    suspend fun dropTenantSchema(account_id: Uuid)
    {
        val schema_name = account_id.asSanctumSchemaName()

        withContext(Dispatchers.IO)
        {
            transaction { exec(""" DROP SCHEMA IF EXISTS "$schema_name" CASCADE """) }
        }
    }


    /**
     *  Drops the account's schema as part of the current transaction: it is only gone if the transaction commits.
     */
    fun dropTenantSchema(transaction: JdbcTransaction, account_id: Uuid)
    {
        transaction.exec(""" DROP SCHEMA IF EXISTS "${account_id.asSanctumSchemaName()}" CASCADE """)
    }
}



/**
 *  Converts the UUID to a Sanctum schema name, like `tenant_123...`.
 *  It drops the hyphens of the UUID.
 */
fun Uuid.asSanctumSchemaName(): String
{
    return "tenant_${this.toHexString()}"
}
