package dev.jovanni0.sanctum.server.account

import kotlinx.serialization.Serializable
import kotlin.uuid.Uuid



@Serializable
data class AccountResponse(
    val id:         Uuid,
    val username:   String,
    val role:       AccountRole,
    val created_at: String
)



fun AccountRow.toAccountResponse(): AccountResponse
{
    return AccountResponse(
        id         = this.id,
        username   = this.username,
        role       = this.role,
        created_at = this.created_at.toString()
    )
}
