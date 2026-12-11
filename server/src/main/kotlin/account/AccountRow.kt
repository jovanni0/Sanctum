package dev.jovanni0.sanctum.server.account

import org.jetbrains.exposed.v1.core.ResultRow
import java.time.Duration
import java.time.Instant
import kotlin.uuid.Uuid



data class AccountRow(
    val id:                   Uuid,
    val username:             String,
    val display_name:         String,
    val password_hash:        String,
    val password_changed_at:  Instant,
    val role:                 AccountRole,
    val token_version:        Int,
    val created_at:           Instant,
    val status:               AccountStatus,
    val must_change_password: Boolean
)
{
    companion object
    {
        val TEMPORARY_PASSWORD_LIFETIME: Duration = Duration.ofHours(48)
    }



    /**
     *  When the temporary password stops working. `null` when the password isn't temporary.
     */
    fun temporaryPasswordExpiresAt(): Instant?
    {
        return if (must_change_password) password_changed_at.plus(TEMPORARY_PASSWORD_LIFETIME) else null
    }


    /**
     *  Whether the account has a temporary password that is past its lifetime.
     */
    fun isTemporaryPasswordExpired(now: Instant): Boolean
    {
        return temporaryPasswordExpiresAt()?.isBefore(now) == true
    }
}


fun ResultRow.toAccountRow(): AccountRow
{
    return AccountRow(
        id                   = this[AccountTable.id],
        username             = this[AccountTable.username],
        display_name         = this[AccountTable.display_name],
        password_hash        = this[AccountTable.password_hash],
        password_changed_at  = this[AccountTable.password_changed_at].toInstant(),
        role                 = this[AccountTable.role],
        token_version        = this[AccountTable.token_version],
        created_at           = this[AccountTable.created_at].toInstant(),
        status               = this[AccountTable.status],
        must_change_password = this[AccountTable.must_change_password]
    )
}



data class AccountTokenInfo(
    val version:              Int,
    val role:                 AccountRole,
    val status:               AccountStatus,
    val must_change_password: Boolean,
)


fun ResultRow.toAccountTokenInfo(): AccountTokenInfo
{
    return AccountTokenInfo(
        version              = this[AccountTable.token_version],
        role                 = this[AccountTable.role],
        status               = this[AccountTable.status],
        must_change_password = this[AccountTable.must_change_password],
    )
}


data class PasswordResetInfo(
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
