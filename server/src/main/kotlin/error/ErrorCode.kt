package dev.jovanni0.sanctum.server.error



enum class ErrorCode
{
    UNAUTHORIZED,
    REQUEST_MALFORMED,
    PARAMETER_MALFORMED,
    CREDENTIALS_INVALID, // 401
    FORBIDDEN,           // 403: not enough permissions
    INVITE_INVALID,      // 400: invite does not exist, is expired or has been used
    USERNAME_INVALID,    // 400: username not between 3-32 characters, contains leading/trailing whitespaces and contains other characters then `[a-z][A-Z][0-9]-_'+.`
    USERNAME_TAKEN,      // 409: user with that name already exists
    PASSWORD_INVALID,    // 400: password is not between 8-128 characters
    INTERNAL
}
