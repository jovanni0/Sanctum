package dev.jovanni0.sanctum.server.invite

import dev.jovanni0.sanctum.server.account.AccountTable
import org.jetbrains.exposed.v1.core.JoinType
import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.greater
import org.jetbrains.exposed.v1.core.isNotNull
import org.jetbrains.exposed.v1.jdbc.Query
import org.jetbrains.exposed.v1.jdbc.insertReturning
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.update
import java.time.Instant
import java.time.OffsetDateTime
import java.time.ZoneOffset
import kotlin.uuid.Uuid



/**
 *  Queries on the `invite` table. Every method must run inside a transaction.
 */
class InviteRepository
{
    /**
     *  The invite with its status as of `now` and who used it, or `null` if no invite has that code.
     */
    fun findDetailsByCode(code: InviteCode, now: Instant): InviteDetailsRow?
    {
        return detailsQuery()
            .where { InviteTable.code eq code.value }
            .map { row -> row.toInviteDetailsRow(now) }
            .firstOrNull()
    }


    /**
     *  All invites with their status as of `now`, latest expiry first.
     */
    fun findAllDetails(now: Instant): List<InviteDetailsRow>
    {
        return detailsQuery()
            .orderBy(InviteTable.expires_at, SortOrder.DESC)
            .map { row -> row.toInviteDetailsRow(now) }
    }


    /**
     *  Insert a new code into the database.
     */
    fun insert(code: InviteCode, creator_id: Uuid, expires_at: Instant): InviteRow
    {
        return InviteTable
            .insertReturning {
                it[InviteTable.code]       = code.value
                it[InviteTable.created_by] = creator_id
                it[InviteTable.expires_at] = OffsetDateTime.ofInstant(expires_at, ZoneOffset.UTC)
            }
            .map { row -> row.toInviteRow() }
            .single()
    }


    /**
     *  Claims the invite code for the specified user.
     *  If the code does not exist, has been already claimed or has expired returns `false`, else `true`.
     */
    fun claim(code: InviteCode, account_id: Uuid, now: Instant): Boolean
    {
        val now_as_offset = OffsetDateTime.ofInstant(now, ZoneOffset.UTC)

        val updated_count = InviteTable.update(
            where = {
                (InviteTable.code eq code.value) and
                (InviteTable.expires_at greater now_as_offset) and
                (InviteTable.used_by eq null) and
                (InviteTable.used_at eq null) and
                (InviteTable.revoked_at eq null)
            }
        )
        {
            it[InviteTable.used_by] = account_id
            it[InviteTable.used_at] = now_as_offset
        }

        return updated_count == 1
    }


    /**
     *  Revokes the code if it is pending, else does nothing. The caller reads the invite back to know which happened.
     */
    fun revoke(code: InviteCode, now: Instant): Unit
    {
        val now_as_offset = OffsetDateTime.ofInstant(now, ZoneOffset.UTC)

        InviteTable.update(
            where = {
                (InviteTable.code eq code.value) and
                (InviteTable.used_at eq null) and
                (InviteTable.revoked_at eq null) and
                (InviteTable.expires_at greater now_as_offset)
            }
        )
        {
            it[InviteTable.revoked_at] = now_as_offset
        }
    }


    /**
     *  Restores the code if it is revoked and not expired, else does nothing. Like `revoke`, the caller reads it back.
     */
    fun restore(code: InviteCode, now: Instant): Unit
    {
        val now_as_offset = OffsetDateTime.ofInstant(now, ZoneOffset.UTC)

        InviteTable.update(
            where = {
                (InviteTable.code eq code.value) and
                (InviteTable.revoked_at.isNotNull()) and
                (InviteTable.expires_at greater now_as_offset)
            }
        )
        {
            it[InviteTable.revoked_at] = null
        }
    }


    /**
     *  Whether the code exists and is pending. `claim` checks the same conditions again, atomically, when it is used.
     */
    fun isClaimable(code: InviteCode, now: Instant): Boolean
    {
        val now_as_offset = OffsetDateTime.ofInstant(now, ZoneOffset.UTC)

        return InviteTable
            .selectAll()
            .where {
                (InviteTable.code eq code.value) and
                (InviteTable.expires_at greater now_as_offset) and
                (InviteTable.used_by eq null) and
                (InviteTable.used_at eq null) and
                (InviteTable.revoked_at eq null)
            }
            .empty()
            .not()
    }


    /**
     *  Invites left-joined with the account that used them: the columns `toInviteDetailsRow` reads.
     */
    private fun detailsQuery(): Query
    {
        return InviteTable
            .join(AccountTable, JoinType.LEFT, InviteTable.used_by, AccountTable.id)
            .select(InviteTable.code, InviteTable.expires_at, InviteTable.used_at, InviteTable.revoked_at, AccountTable.username)
    }
}
