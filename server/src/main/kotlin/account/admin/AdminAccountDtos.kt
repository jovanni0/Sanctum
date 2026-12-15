package dev.jovanni0.sanctum.server.account.admin

import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountStatus
import kotlinx.serialization.Serializable



@Serializable
data class PasswordResetResponse(
    val temporary_password: String,
    val expires_at:         String,
)


@Serializable
data class StatusUpdateRequest(
    val new_status: AccountStatus,
)


/**
 *  `password` is the caller's, and only required when promoting to ADMIN.
 */
@Serializable
data class RoleUpdateRequest(
    val new_role: AccountRole,
    val password: String? = null
)
