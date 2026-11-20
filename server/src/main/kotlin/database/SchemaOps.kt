package dev.jovanni0.sanctum.server.database

import dev.jovanni0.sanctum.server.accounts.AccountTable
import dev.jovanni0.sanctum.server.utils.asSanctumSchemaName
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import javax.sql.DataSource
import kotlin.uuid.Uuid



class SchemaOps(
    private val data_source:        DataSource,
    private val migration_location: String     = "classpath:db/migration/tenant"
)
{
    /**
     *  Migrates the specified tenant's schema to the latest version.
     */
    fun migrateTenantSchema(schema_name: String)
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
    suspend fun migrateAllTenantSchemas()
    {
        val schema_names = sharedTransaction()
        {
            AccountTable
                .select(AccountTable.id)
                .map { id -> id[AccountTable.id].asSanctumSchemaName() }
        }

        for (schema in schema_names)
        {
            migrateTenantSchema(schema)
        }
    }


    /**
     *  Creates a new tenant schema.
     */
    suspend fun createTenantSchema(user_id: Uuid)
    {
        val schema_name = user_id.asSanctumSchemaName()

        withContext(Dispatchers.IO)
        {
            transaction { exec(""" CREATE SCHEMA "$schema_name" """) }

            migrateTenantSchema(schema_name)
        }
    }
}
