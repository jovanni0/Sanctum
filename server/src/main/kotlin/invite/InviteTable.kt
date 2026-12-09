package dev.jovanni0.sanctum.server.invite

import org.jetbrains.exposed.v1.core.Table
import org.jetbrains.exposed.v1.javatime.timestampWithTimeZone



object InviteTable : Table("invite")
{
    val code       = text("code")
    val created_by = uuid("created_by").nullable()
    val used_by    = uuid("used_by").nullable()
    val created_at = timestampWithTimeZone("created_at").databaseGenerated()
    val expires_at = timestampWithTimeZone("expires_at")
    val used_at    = timestampWithTimeZone("used_at").nullable()
    val revoked_at = timestampWithTimeZone("revoked_at").nullable()

    override val primaryKey = PrimaryKey(code)
}
