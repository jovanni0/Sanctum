package dev.jovanni0.sanctum.server.invite

import dev.jovanni0.sanctum.server.account.AccountTable
import org.jetbrains.exposed.v1.core.ResultRow
import java.time.Instant



data class InviteDetailsRow(
    val code:       InviteCode,
    val status:     InviteStatus,
    val expires_at: Instant,
    val revoked_at: Instant?,
    val used_at:    Instant?,
    val used_by:    UsedByRow?,
)
{
    data class UsedByRow(
        val username: String,
    )
}


/**
 *  Maps a row of the invite details query (invite left-joined with the account that used it).
 *  `now` decides whether a pending invite has expired.
 */
fun ResultRow.toInviteDetailsRow(now: Instant): InviteDetailsRow
{
    val expires_at = this[InviteTable.expires_at].toInstant()
    val used_at    = this[InviteTable.used_at]?.toInstant()
    val revoked_at = this[InviteTable.revoked_at]?.toInstant()
    val username   = this.getOrNull(AccountTable.username)     // null when nobody used it (left join)

    val status = when
    {
        used_at != null     -> InviteStatus.USED
        revoked_at != null  -> InviteStatus.REVOKED
        expires_at <= now   -> InviteStatus.EXPIRED
        else                -> InviteStatus.PENDING
    }

    return InviteDetailsRow(
        code       = InviteCode.fromStored(this[InviteTable.code]),
        status     = status,
        expires_at = expires_at,
        revoked_at = revoked_at,
        used_at    = used_at,
        used_by    = username?.let { InviteDetailsRow.UsedByRow(it) },
    )
}
