package dev.jovanni0.sanctum.server.exceptions



enum class ParameterType(val type: String)
{
    UUID("UUID")
}



class ParameterMalformedException(val parameter_name: String, val expected_type: ParameterType)
    : Exception("$parameter_name contains a malformed ${expected_type.type}")



class ParameterMissingException(val parameter_name: String)
    : Exception("$parameter_name is required but no value was provided")
