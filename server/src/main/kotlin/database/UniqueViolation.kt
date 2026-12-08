package dev.jovanni0.sanctum.server.database

import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.postgresql.util.PSQLException



object UniqueViolation
{
    private const val SQL_STATE = "23505"



    /**
     *  Whether the exception is a unique violation of the named constraint (or index).
     */
    fun isOn(exception: ExposedSQLException, constraint: String): Boolean
    {
        val violated = (exception.cause as? PSQLException)?.serverErrorMessage?.constraint

        return exception.sqlState == SQL_STATE && violated == constraint
    }
}
