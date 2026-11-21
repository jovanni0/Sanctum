package dev.jovanni0.sanctum.server.http

import dev.jovanni0.sanctum.server.error.ParameterMalformedException
import dev.jovanni0.sanctum.server.error.ParameterMissingException
import dev.jovanni0.sanctum.server.error.ParameterType
import io.ktor.http.Parameters
import kotlin.uuid.Uuid



sealed class UuidState
{
    /**
     *  The UUID was valid and its value has been parsed.
     */
    data class Valid(val value: Uuid) : UuidState()


    /**
     *  The UUID was malformed and could not be parsed.
     */
    data object Malformed : UuidState()


    /**
     *  The UUID was missing.
     */
    data object Missing : UuidState()



    companion object
    {
        fun parse(value: String?): UuidState
        {
            if (value == null)
            {
                return UuidState.Missing
            }

            return when(val parse_result = Uuid.parseOrNull(value))
            {
                null -> UuidState.Malformed
                else -> UuidState.Valid(parse_result)
            }
        }
    }
}



/**
 *  Get the value of a UUID parameter and parse it as `UuidState`.
 */
fun Parameters.getUuidState(param_name: String): UuidState
{
    val param_value = this[param_name]

    return UuidState.parse(param_value)
}



/**
 *  Try getting the UUID from a parameter; if the parameter is missing throw `ParameterMissingException`
 *  or if the value is not a UUID throw `ParameterMalformedException`.
 */
fun Parameters.getUuidOrThrow(param_name: String): Uuid
{
    return when (val result = this.getUuidState(param_name))
    {
        is UuidState.Malformed -> throw ParameterMalformedException(param_name, ParameterType.UUID)
        is UuidState.Missing   -> throw ParameterMissingException(param_name)
        is UuidState.Valid     -> result.value
    }
}



/**
 *  Try getting an optional UUID from a parameter. Returns `null` if the parameter is missing and
 *  throws `ParameterMalformedException` if the value is not a UUID.
 */
fun Parameters.getOptionalUuid(param_name: String): Uuid?
{
    return when (val result = this.getUuidState(param_name))
    {
        is UuidState.Malformed -> throw ParameterMalformedException(param_name, ParameterType.UUID)
        is UuidState.Missing   -> null
        is UuidState.Valid     -> result.value
    }
}
