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



class SchemaOps(
    private val data_source:        DataSource,
    private val migration_location: String,
)
{
    /**
     *  Migrates the specified tenant's schema to the latest version.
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
     *  Migrates all tenant schemas to the laters version.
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
     *  Creates a new tenant schema.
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
     *  Deletes the tenant schema if exists.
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
