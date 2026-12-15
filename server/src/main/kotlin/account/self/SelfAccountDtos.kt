package dev.jovanni0.sanctum.server.account.self

import dev.jovanni0.sanctum.server.account.AccountResponse
import kotlinx.serialization.Serializable



@Serializable
data class DisplayNameUpdateRequest(
    val display_name: String
)


@Serializable
data class UsernameUpdateRequest(
    val new_username: String,
    val password:     String,
)


@Serializable
data class PasswordUpdateRequest(
    val current_password: String,
    val new_password:     String,
)


@Serializable
data class PasswordUpdateResponse(
    val token:   String,
    val account: AccountResponse
)


@Serializable
data class PasswordResetCompleteRequest(
    val new_password: String,
)
