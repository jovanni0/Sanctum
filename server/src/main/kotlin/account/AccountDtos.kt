package dev.jovanni0.sanctum.server.account

import kotlinx.serialization.Serializable
import kotlin.uuid.Uuid



@Serializable
data class AccountResponse(
    val id:                   Uuid,
    val username:             String,
    val display_name:         String,
    val role:                 AccountRole,
    val password_changed_at:  String,
    val created_at:           String,
    val status:               AccountStatus,
    val must_change_password: Boolean
)


/**
 *  `password` is the caller's, and only required when promoting to ADMIN.
 */
@Serializable
data class AccountRoleRequest(
    val new_role: AccountRole,
    val password: String? = null
)


/**
 *  `current_password` is always the caller's: the account itself for `DELETE /accounts/me`, the admin for
 *  `DELETE /accounts/{id}`.
 */
@Serializable
data class AccountDeleteRequest(
    val current_password: String,
)



fun AccountRow.toAccountResponse(): AccountResponse
{
    return AccountResponse(
        id                   = this.id,
        username             = this.username,
        display_name         = this.display_name,
        role                 = this.role,
        password_changed_at  = this.password_changed_at.toString(),
        created_at           = this.created_at.toString(),
        status               = this.status,
        must_change_password = this.must_change_password
    )
}
