package dev.jovanni0.sanctum.server.status

import kotlinx.serialization.Serializable



@Serializable
data class PingResponse(
    val type:        String,
    val name:        String,
    val api_version: Int,
)
