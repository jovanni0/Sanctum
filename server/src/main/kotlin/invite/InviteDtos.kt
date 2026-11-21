package dev.jovanni0.sanctum.server.invite

import kotlinx.serialization.Serializable



@Serializable
data class InviteResponse(
    val code:       String,
    val expires_at: String
)



fun InviteRow.toInviteResponse(): InviteResponse
{
    return InviteResponse(
        code       = this.code.value,
        expires_at = this.expires_at.toString()
    )
}
