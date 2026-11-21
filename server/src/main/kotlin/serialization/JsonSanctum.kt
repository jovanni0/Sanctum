package dev.jovanni0.sanctum.server.serialization

import kotlinx.serialization.json.Json



/**
 *  Customized JSON instance, to be used across source code and test for consistent behavior.
 *  Special modification:
 *  - `FieldUpdate.Keep` are left out
 *  - `FieldUpdate.Replace(null)` becomes `null`
 *  - rejects malformed JSON
 *  - `null` on a required field becomes an error
 *  - rejects unknown fields
 */
val JsonSanctum = Json {
    encodeDefaults    = false
    explicitNulls     = true
    isLenient         = false
    coerceInputValues = false
    ignoreUnknownKeys = false

    allowSpecialFloatingPointValues = false
    allowStructuredMapKeys          = false
    prettyPrint                     = false
    useArrayPolymorphism            = false
    classDiscriminator              = "kind"
}
