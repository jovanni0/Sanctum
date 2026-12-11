package dev.jovanni0.sanctum.server.account

import kotlinx.serialization.Serializable
import kotlin.uuid.Uuid



@Serializable
data class AccountResponse(
    val id:                  Uuid,
    val username:            String,
    val display_name:        String,
    val role:                AccountRole,
    val password_changed_at: String,
    val created_at:          String,
    val status:              AccountStatus,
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



fun AccountRow.toAccountResponse(): AccountResponse
{
    return AccountResponse(
        id                  = this.id,
        username            = this.username,
        display_name        = this.display_name,
        role                = this.role,
        password_changed_at = this.password_changed_at.toString(),
        created_at          = this.created_at.toString(),
        status              = this.status,
    )
}
