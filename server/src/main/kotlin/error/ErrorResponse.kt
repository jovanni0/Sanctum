package dev.jovanni0.sanctum.server.error

import kotlinx.serialization.Serializable



@Serializable
data class ErrorResponse(
    val error:   ErrorCode,
    val message: String,
)
