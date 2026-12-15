package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.database.updateIfPresent
import dev.jovanni0.sanctum.server.serialization.FieldUpdate
import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.lowerCase
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insertReturning
import org.jetbrains.exposed.v1.jdbc.select
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.updateReturning
import java.time.Instant
import java.time.OffsetDateTime
import java.time.ZoneOffset
import kotlin.uuid.Uuid



/**
 *  Queries on the `account` table. Every method must run inside a transaction.
 */
class AccountRepository
{
    /**
     *  Only the columns checked on every authenticated request, so token validation doesn't load the whole row.
     */
    fun findTokenInfo(id: Uuid): AccountTokenInfo?
    {
        return AccountTable
            .select(AccountTable.token_version, AccountTable.role, AccountTable.status, AccountTable.must_change_password)
            .where { AccountTable.id eq id }
            .map { row -> row.toAccountTokenInfo() }
            .singleOrNull()
    }


    /**
     *  Finds an account by username, ignoring case.
     */
    fun findByUsername(username: Username): AccountRow?
    {
        return AccountTable
            .selectAll()
            .where { AccountTable.username.lowerCase() eq username.value.lowercase() }
            .map { row -> row.toAccountRow() }
            .singleOrNull()
    }


    /**
     *  Finds an account by id.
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
     *  All accounts, sorted by display name.
     */
    fun findAll(): List<AccountRow>
    {
        return AccountTable
            .selectAll()
            .orderBy(AccountTable.display_name, SortOrder.ASC)
            .map { row -> row.toAccountRow() }
    }


    /**
     *  Inserts a new account with token version 1. `created_at` is set by the database.
     */
    fun insert(
        id:                   Uuid,
        username:             Username,
        display_name:         DisplayName,
        password_hash:        String,
        role:                 AccountRole,
        status:               AccountStatus,
        must_change_password: Boolean,
        now:                  Instant,
    ): AccountRow
    {
        return AccountTable
            .insertReturning {
                it[AccountTable.id]                   = id
                it[AccountTable.username]             = username.value
                it[AccountTable.display_name]         = display_name.value
                it[AccountTable.password_hash]        = password_hash
                it[AccountTable.password_changed_at]  = OffsetDateTime.ofInstant(now, ZoneOffset.UTC)
                it[AccountTable.role]                 = role
                it[AccountTable.token_version]        = 1
                it[AccountTable.status]               = status
                it[AccountTable.must_change_password] = must_change_password
            }
            .single()
            .toAccountRow()
    }


    /**
     *  Changes only the fields given as `FieldUpdate.Replace`. Returns `null` if no account has that id.
     *  `password_changed_at` is separate from `password_hash` on purpose: re-hashing on login (a new hashing
     *  algorithm or cost) replaces the hash without the user changing their password.
     */
    fun update(
        id:                   Uuid,
        username:             FieldUpdate<Username>      = FieldUpdate.Keep,
        display_name:         FieldUpdate<DisplayName>   = FieldUpdate.Keep,
        password_hash:        FieldUpdate<String>        = FieldUpdate.Keep,
        password_changed_at:  FieldUpdate<Instant>       = FieldUpdate.Keep,
        role:                 FieldUpdate<AccountRole>   = FieldUpdate.Keep,
        token_version:        FieldUpdate<Int>           = FieldUpdate.Keep,
        status:               FieldUpdate<AccountStatus> = FieldUpdate.Keep,
        must_change_password: FieldUpdate<Boolean>       = FieldUpdate.Keep,
    ): AccountRow?
    {
        return AccountTable
            .updateReturning(where = { AccountTable.id eq id})
            {
                it.updateIfPresent(AccountTable.username, username.map { name -> name.value })
                it.updateIfPresent(AccountTable.display_name, display_name.map { name -> name.value })
                it.updateIfPresent(AccountTable.password_hash, password_hash)
                it.updateIfPresent(AccountTable.password_changed_at, password_changed_at.map { time -> OffsetDateTime.ofInstant(time, ZoneOffset.UTC) })
                it.updateIfPresent(AccountTable.role, role)
                it.updateIfPresent(AccountTable.token_version, token_version)
                it.updateIfPresent(AccountTable.status, status)
                it.updateIfPresent(AccountTable.must_change_password, must_change_password)
            }
            .map { row -> row.toAccountRow() }
            .firstOrNull()
    }


    /**
     *  Deletes the account. Returns `false` if no account had that id.
     */
    fun delete(id: Uuid): Boolean
    {
        return AccountTable.deleteWhere { AccountTable.id eq id } > 0
    }


    /**
     *  Whether at least one admin account exists.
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
     *  Locks the admin accounts until the transaction ends and returns their IDs.
     *  Transactions that remove an admin then run one after another, so two of them can't each remove "the other" admin.
     */
    fun lockAdminIds(): List<Uuid>
    {
        return AccountTable
            .select(AccountTable.id)
            .where { AccountTable.role eq AccountRole.ADMIN }
            .forUpdate()
            .map { row -> row[AccountTable.id] }
    }


    /**
     *  Whether the username is taken, ignoring case.
     */
    fun hasAccountWithUsername(username: Username): Boolean
    {
        return AccountTable
            .select(AccountTable.username)
            .where { AccountTable.username.lowerCase() eq username.value.lowercase() }
            .empty()
            .not()
    }
}
