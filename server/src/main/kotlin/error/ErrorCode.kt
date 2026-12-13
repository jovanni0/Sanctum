package dev.jovanni0.sanctum.server.error



enum class ErrorCode
{
    UNAUTHORIZED,
    SUSPENDED,                    // 403: the account is suspended
    SELF_ACTION,                  // 409: this action should use the dedicated CurrentUser endpoints, not the generic one.
    PASSWORD_CHANGE_REQUIRED,     // 403: the account has a temporary password set, and it needs to be changed
    REQUEST_MALFORMED,
    PARAMETER_MALFORMED,
    CREDENTIALS_INVALID,          // 401
    FORBIDDEN,                    // 403: not enough permissions
    INVITE_INVALID,               // 400: invite does not exist, is expired or has been used
    INVITE_NOT_FOUND,
    INVITE_NOT_PENDING,
    USERNAME_INVALID,             // 400: username is not 3-32 characters of `[a-z][0-9]_`
    DISPLAY_NAME_INVALID,         // 400: display name is empty, longer than 32 characters or contains control characters
    USERNAME_TAKEN,               // 409: user with that name already exists
    PASSWORD_INVALID,             // 400: password is not between 8-128 characters
    PASSWORD_INCORRECT,           // 403: the password does not match the one in the DB, used for confirming destructive actions
    LAST_ADMIN,                   // 403: the account is the last admin on the server and cannot be deleted until another admin exists
    ACCOUNT_NOT_FOUND,            // 404
    TEMPORARY_PASSWORD_EXPIRED,   // 401
    PASSWORD_CHANGE_NOT_REQUIRED, // 409
    PASSWORD_REQUIRED,            // 400: this operation requires the caller's password
    INTERNAL
}
