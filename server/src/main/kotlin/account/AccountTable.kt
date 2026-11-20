package dev.jovanni0.sanctum.server.accounts

import org.jetbrains.exposed.v1.core.Table
import org.jetbrains.exposed.v1.javatime.timestampWithTimeZone



object AccountTable : Table("account")
{
    val id            = uuid("id").autoGenerate()
    val username      = text("username")
    val password_hash = text("password_hash")
    val role          = enumerationByName<AccountRole>("role", 16)
    val token_version = integer("token_version")
    val created_at    = timestampWithTimeZone("created_at").databaseGenerated()

    override val primaryKey = PrimaryKey(id)
}
