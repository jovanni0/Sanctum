package dev.jovanni0.sanctum.server.utils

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
