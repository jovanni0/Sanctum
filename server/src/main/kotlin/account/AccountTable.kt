package dev.jovanni0.sanctum.server.account

import org.jetbrains.exposed.v1.core.Table
import org.jetbrains.exposed.v1.javatime.timestampWithTimeZone



object AccountTable : Table("account")
{
    val id                   = uuid("id").autoGenerate()
    val username             = text("username")
    val display_name         = text("display_name")
    val password_hash        = text("password_hash")
    val password_changed_at  = timestampWithTimeZone("password_changed_at")
    val role                 = enumerationByName<AccountRole>("role", 16)
    val token_version        = integer("token_version")
    val created_at           = timestampWithTimeZone("created_at").databaseGenerated()
    val status               = enumerationByName<AccountStatus>("status", 16)
    val must_change_password = bool("must_change_password")

    override val primaryKey = PrimaryKey(id)
}
