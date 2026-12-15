package dev.jovanni0.sanctum.server.error



/**
 *  A route read a parameter its path doesn't declare. That's a bug, not a bad request, so it is not a
 *  `RequestException` and becomes a 500.
 */
class ParameterMissingException(val parameter_name: String)
    : Exception("$parameter_name is required but no value was provided")
