package dev.jovanni0.sanctum.server.authentication

import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountStatus
import kotlin.uuid.Uuid



/**
 *  The caller of an authenticated request. Role, status and the password flag are read from the database when the
 *  token is checked, not from the token, so changing them applies from the next request.
 */
data class AccountPrincipal(
    val account_id:           Uuid,
    val role:                 AccountRole,
    val status:               AccountStatus,
    val must_change_password: Boolean,
)
