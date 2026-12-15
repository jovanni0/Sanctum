package dev.jovanni0.sanctum.server.invite

import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.InviteNotFoundException
import dev.jovanni0.sanctum.server.error.InviteNotPendingException
import dev.jovanni0.sanctum.server.error.ParameterMalformedException
import dev.jovanni0.sanctum.server.error.ParameterType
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
     *  Creates an invite that expires after `INVITE_LIFETIME`.
     */
    suspend fun createInvite(account_id: Uuid): InviteRow
    {
        val code = InviteCode.generate()

        val expires_at = Instant.now(clock).plus(INVITE_LIFETIME)

        return sharedTransaction { invite_repo.insert(code, account_id, expires_at) }
    }


    /**
     *  Gets all invites and their details.
     */
    suspend fun getAllInvites(): List<InviteDetailsRow>
    {
        return sharedTransaction()
        {
            invite_repo.findAllDetails(clock.instant())
        }
    }


    /**
     *  Revokes a pending invite. Revoking it again succeeds; a used or expired one is a conflict.
     */
    suspend fun revokeInvite(code: String): InviteDetailsRow
    {
        val invite = InviteCode.parseOrNull(code) ?: throw ParameterMalformedException("code", ParameterType.INVITE_CODE)
        val now    = clock.instant()

        return sharedTransaction()
        {
            invite_repo.revoke(invite, now)
            val invite_details = invite_repo.findDetailsByCode(invite, now) ?: throw InviteNotFoundException()

            if (invite_details.status != InviteStatus.REVOKED)
            {
                throw InviteNotPendingException()
            }

            return@sharedTransaction invite_details
        }
    }


    /**
     *  Restores a revoked invite. Restoring a pending one succeeds; a used or expired one is a conflict.
     */
    suspend fun restoreInvite(code: String): InviteDetailsRow
    {
        val invite = InviteCode.parseOrNull(code) ?: throw ParameterMalformedException("code", ParameterType.INVITE_CODE)
        val now    = clock.instant()

        return sharedTransaction()
        {
            invite_repo.restore(invite, now)
            val invite_details = invite_repo.findDetailsByCode(invite, now) ?: throw InviteNotFoundException()

            if (invite_details.status != InviteStatus.PENDING)
            {
                throw InviteNotPendingException()
            }

            return@sharedTransaction invite_details
        }
    }
}
