package dev.jovanni0.sanctum.server.account.admin

import java.time.Instant



data class PasswordResetResult(
    val temporary_password: String,
    val expires_at:         Instant,
)
{
    fun toPasswordResetResponse(): PasswordResetResponse
    {
        return PasswordResetResponse(
            temporary_password = this.temporary_password,
            expires_at         = this.expires_at.toString(),
        )
    }
}
