package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.database.updateIfPresent
import dev.jovanni0.sanctum.server.invite.InviteCode
import dev.jovanni0.sanctum.server.serialization.FieldUpdate
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.lowerCase
import org.jetbrains.exposed.v1.jdbc.insertReturning
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.updateReturning
import kotlin.uuid.Uuid



class AccountRepository
{
    /**
     *  Finds information about a specific token.
     */
    fun findTokenInfo(id: Uuid): AccountTokenInfo?
    {
        return AccountTable
            .select(AccountTable.token_version, AccountTable.role)
            .where { AccountTable.id eq id }
            .map { row -> row.toAccountTokenInfo() }
            .singleOrNull()
    }


    /**
     *  Find account information by username.
     */
    fun findByUsername(username: String): AccountRow?
    {
        return AccountTable
            .selectAll()
            .where { AccountTable.username.lowerCase() eq username.lowercase() }
            .map { row -> row.toAccountRow() }
            .singleOrNull()
    }

    /**
     *  Find account information by ID.
     */
    fun findById(id: Uuid): AccountRow?
    {
        return AccountTable
            .selectAll()
            .where { AccountTable.id eq id }
            .map { row -> row.toAccountRow() }
            .singleOrNull()
    }


    /**
     *  Creates a new account.
     */
    fun insert(id: Uuid, username: String, password_hash: String, role: AccountRole): AccountRow
    {
        return AccountTable
            .insertReturning {
                it[AccountTable.id]            = id
                it[AccountTable.username]      = username
                it[AccountTable.password_hash] = password_hash
                it[AccountTable.role]          = role
                it[AccountTable.token_version] = 1
            }
            .single()
            .toAccountRow()
    }


    /**
     *  Update account data.
     */
    fun update(
        id:            Uuid,
        username:      FieldUpdate<String>      = FieldUpdate.Keep,
        password_hash: FieldUpdate<String>      = FieldUpdate.Keep,
        role:          FieldUpdate<AccountRole> = FieldUpdate.Keep,
        token_version: FieldUpdate<Int>         = FieldUpdate.Keep
    ): AccountRow?
    {
        return AccountTable
            .updateReturning(where = { AccountTable.id eq id})
            {
                it.updateIfPresent(AccountTable.username, username)
                it.updateIfPresent(AccountTable.password_hash, password_hash)
                it.updateIfPresent(AccountTable.role, role)
                it.updateIfPresent(AccountTable.token_version, token_version)
            }
            .map { row -> row.toAccountRow() }
            .firstOrNull()
    }


    /**
     *  Checks if there are any ADMIN accounts in the database.
     *  Returns `true` if there is at least one, else `false`.
     */
    fun hasAdmin(): Boolean
    {
        return AccountTable
            .select(AccountTable.role)
            .where { AccountTable.role eq AccountRole.ADMIN }
            .empty()
            .not()
    }


    /**
     *  Checks if there are any accounts with the specified username.
     *  Returns `true` if there are any, else `false`.
     */
    fun hasAccountWithUsername(username: String): Boolean
    {
        return AccountTable
            .select(AccountTable.username)
            .where { AccountTable.username.lowerCase() eq username.lowercase() }
            .empty()
            .not()
    }
}
