package dev.jovanni0.sanctum.server.serialization

import kotlinx.serialization.Serializable



/**
 *  Represents a three-state value for converting from JSON to a concrete type. `value` and `null` should become
 *  `FieldUpdate.Replace` and missing should become `FieldUpdate.Keep`.
 */
@Serializable(with = FieldUpdateSerializer::class)
sealed class FieldUpdate<out type_T>
{
    /**
     *  Means no new value was provided, so retain the previous one.
     */
    data object Keep : FieldUpdate<Nothing>()


    /**
     *  Means a new value is provided, be it `null` or otherwise, so set it.
     */
    data class Replace<out type_T>(val value: type_T) : FieldUpdate<type_T>()



    /**
     *  Transforms the value of a `Replace`; a `Keep` stays `Keep`.
     */
    inline fun <type_R> map(transform: (type_T) -> type_R): FieldUpdate<type_R>
    {
        return when (this)
        {
            is Keep    -> Keep
            is Replace -> Replace(transform(value))
        }
    }
}
