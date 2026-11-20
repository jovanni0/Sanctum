package dev.jovanni0.sanctum.server.upd_discovery

import kotlinx.serialization.Serializable



@Serializable
data class DiscoveryResponse(
    val type: String,
    val name: String,
    val port: Int,
    val https: Boolean,
)
