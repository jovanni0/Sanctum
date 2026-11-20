package dev.jovanni0.sanctum.server.accounts

import dev.jovanni0.sanctum.server.database.sharedTransaction
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.select
import kotlin.uuid.Uuid



class AccountRepository
{
    suspend fun findTokenVersion(id: Uuid): Int?
    {
        return sharedTransaction()
        {
            AccountTable
                .select(AccountTable.token_version)
                .where { AccountTable.id eq id }
                .map { row -> row[AccountTable.token_version] }
                .singleOrNull()
        }
    }
}
