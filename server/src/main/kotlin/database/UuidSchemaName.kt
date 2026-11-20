package dev.jovanni0.sanctum.server.database

import kotlin.uuid.Uuid



/**
 *  Converts the UUID to a Sanctum schema name, like `tenant_123...`.
 *  It drops the hyphens of the UUID.
 */
fun Uuid.asSanctumSchemaName(): String
{
    return "tenant_${this.toHexString()}"
}
