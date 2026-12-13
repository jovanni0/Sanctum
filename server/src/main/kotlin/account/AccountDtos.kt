package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.serialization.FieldUpdate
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


@Serializable
data class DisplayNameUpdateRequest(
    val display_name: String
)


@Serializable
data class UsernameUpdateRequest(
    val new_username:     String,
    val current_password: String,
)


@Serializable
data class PasswordUpdateRequest(
    val current_password: String,
    val new_password:     String,
)


@Serializable
data class PasswordUpdatedResponse(
    val token:   String,
    val account: AccountResponse
)


@Serializable
data class AccountDeleteRequest(
    val current_password: String,
)


@Serializable
data class PasswordResetResponse(
    val temporary_password: String,
    val expires_at:         String,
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


@Serializable
data class AccountPasswordFinishReset(
    val new_password: String,
)

@Serializable
data class AccountRoleRequest(
    val new_role: AccountRole,
    val password: String? = null
)


@Serializable
data class AccountStatusRequest(
    val new_status: AccountStatus,
)
