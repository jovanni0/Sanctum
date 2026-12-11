package dev.jovanni0.sanctum.server.authentication

import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountStatus
import kotlin.uuid.Uuid



data class AccountPrincipal(
    val account_id:           Uuid,
    val role:                 AccountRole,
    val status:               AccountStatus,
    val must_change_password: Boolean,
)
