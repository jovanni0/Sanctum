package dev.jovanni0.sanctum.server.database

import dev.jovanni0.sanctum.server.serialization.FieldUpdate
import org.jetbrains.exposed.v1.core.Column
import org.jetbrains.exposed.v1.core.statements.UpdateStatement



/**
 *  Automatically update the value of the specified column if the field update object contains a value.
 */
fun <type_T> UpdateStatement.updateIfPresent(column: Column<type_T>, field_update: FieldUpdate<type_T>)
{
    when (field_update)
    {
        is FieldUpdate.Replace<type_T> -> this[column] = field_update.value
        is FieldUpdate.Keep            -> return
    }
}
