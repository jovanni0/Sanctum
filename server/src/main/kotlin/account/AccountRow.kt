package dev.jovanni0.sanctum.server.account

import org.jetbrains.exposed.v1.core.ResultRow
import java.time.Instant
import kotlin.uuid.Uuid



data class AccountRow(
    val id:                  Uuid,
    val username:            String,
    val display_name:        String,
    val password_hash:       String,
    val password_changed_at: Instant,
    val role:                AccountRole,
    val token_version:       Int,
    val created_at:          Instant,
    val status:              AccountStatus,
)



data class AccountTokenInfo(
    val version: Int,
    val role:    AccountRole,
    val status:  AccountStatus,
)



fun ResultRow.toAccountRow(): AccountRow
{
    return AccountRow(
        id                  = this[AccountTable.id],
        username            = this[AccountTable.username],
        display_name        = this[AccountTable.display_name],
        password_hash       = this[AccountTable.password_hash],
        password_changed_at = this[AccountTable.password_changed_at].toInstant(),
        role                = this[AccountTable.role],
        token_version       = this[AccountTable.token_version],
        created_at          = this[AccountTable.created_at].toInstant(),
        status              = this[AccountTable.status],
    )
}



fun ResultRow.toAccountTokenInfo(): AccountTokenInfo
{
    return AccountTokenInfo(
        version = this[AccountTable.token_version],
        role    = this[AccountTable.role],
        status  = this[AccountTable.status],
    )
}
