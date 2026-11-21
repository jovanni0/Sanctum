package dev.jovanni0.sanctum.server.database

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.jetbrains.exposed.v1.core.Transaction
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.uuid.Uuid



/**
 *  Transaction that operates on the shared schema. Sets DB's `search_path` to `public`
 *  for the current transaction.
 */
suspend fun <type_T> sharedTransaction(block: Transaction.() -> type_T): type_T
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
 *  Transaction that operates on a user's schema. Sets DB's `search_path` to the provided `schema_name`
 *  for the current transaction.
 */
suspend fun <type_T> tenantTransaction(account_id: Uuid, block: Transaction.() -> type_T): type_T
{
    return withContext(Dispatchers.IO)
    {
        transaction {
            exec(""" SET LOCAL search_path TO "${account_id.asSanctumSchemaName()}" """)

            block()
        }
    }
}
