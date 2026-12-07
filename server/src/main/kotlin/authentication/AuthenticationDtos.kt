package dev.jovanni0.sanctum.server.authentication

import kotlinx.serialization.Serializable



@Serializable
data class LoginRequest(
    val username: String,
    val password: String,
)


@Serializable
data class LoginResponse(
    val token: String
)


@Serializable
data class SignupRequest(
    val invite_code:  String,
    val username:     String,
    val display_name: String,
    val password:     String,
)



@Serializable
data class SignupResponse(
    val token: String,
)
