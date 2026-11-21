package dev.jovanni0.sanctum.server.authentication

import dev.jovanni0.sanctum.server.account.AccountRole
import kotlin.uuid.Uuid



data class AccountPrincipal(
    val account_id: Uuid,
    val role:       AccountRole,
)
