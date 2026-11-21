package dev.jovanni0.sanctum.server.invite

import org.jetbrains.exposed.v1.core.ResultRow
import java.time.Instant
import kotlin.uuid.Uuid



data class InviteRow(
    val code:       InviteCode,
    val created_by: Uuid?,
    val used_by:    Uuid?,
    val created_at: Instant,
    val expires_at: Instant,
    val used_at:    Instant?
)



fun ResultRow.toInviteRow(): InviteRow
{
    val raw_code = this[InviteTable.code]

    return InviteRow(
        code       = InviteCode.parseOrNull(raw_code) ?: error("invite code in database has an invalid format"),
        created_by = this[InviteTable.created_by],
        used_by    = this[InviteTable.used_by],
        created_at = this[InviteTable.created_at].toInstant(),
        expires_at = this[InviteTable.expires_at].toInstant(),
        used_at    = this[InviteTable.used_at]?.toInstant()
    )
}
