package dev.jovanni0.sanctum.server.database

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.jetbrains.exposed.v1.jdbc.JdbcTransaction
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.Uuid



/**
 *  Transaction that operates on the shared schema. Sets DB's `search_path` to `public`
 *  for the current transaction.
 */
suspend fun <type_T> sharedTransaction(block: JdbcTransaction.() -> type_T): type_T
{
    return withContext(Dispatchers.IO)
    {
        transaction {
            exec(""" SET LOCAL search_path TO public """)

            block()
        }
    }
}



/**
 *  Transaction that operates on an account's schema. Sets DB's `search_path` to that schema for the current
 *  transaction.
 */
suspend fun <type_T> tenantTransaction(account_id: Uuid, block: JdbcTransaction.() -> type_T): type_T
{
    return withContext(Dispatchers.IO)
    {
        transaction {
            exec(""" SET LOCAL search_path TO "${account_id.asSanctumSchemaName()}" """)

            block()
        }
    }
}
