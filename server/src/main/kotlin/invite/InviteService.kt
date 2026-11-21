package dev.jovanni0.sanctum.server.invite

import dev.jovanni0.sanctum.server.database.sharedTransaction
import java.time.Clock
import java.time.Duration
import java.time.Instant
import kotlin.uuid.Uuid



class InviteService(
    private val clock:        Clock,
    private val invite_repo:  InviteRepository,
)
{
    private val INVITE_LIFETIME = Duration.ofDays(7)



    /**
     *  Create a new invite code.
     *  If the user is not ADMIN throws `ForbiddenException`.
     */
    suspend fun createInvite(account_id: Uuid): InviteRow
    {
        val code = InviteCode.generate()

        val expires_at = Instant.now(clock).plus(INVITE_LIFETIME)

        return sharedTransaction { invite_repo.insert(code, account_id, expires_at) }
    }
}
