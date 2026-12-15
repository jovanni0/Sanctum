package dev.jovanni0.sanctum.server.account.admin

import dev.jovanni0.sanctum.server.account.AccountStatus
import kotlinx.serialization.Serializable



@Serializable
data class PasswordResetResponse(
    val temporary_password: String,
    val expires_at:         String,
)


@Serializable
data class AccountStatusRequest(
    val new_status: AccountStatus,
)
