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



@Serializable
data class InviteDetailsResponse(
    val code:       String,
    val status:     InviteStatus,
    val expires_at: String,
    val revoked_at: String?,
    val used_at:    String?,
    val used_by:    UsedBy?,
)
{
    @Serializable
    data class UsedBy(
        val username: String
    )
}

fun InviteDetailsRow.toInviteDetailsResponse(): InviteDetailsResponse
{
    return InviteDetailsResponse(
        code       = this.code.value,
        status     = this.status,
        expires_at = this.expires_at.toString(),
        revoked_at = this.revoked_at?.toString(),
        used_at    = this.used_at?.toString(),
        used_by    = this.used_by?.let { InviteDetailsResponse.UsedBy(it.username) }
    )
}
