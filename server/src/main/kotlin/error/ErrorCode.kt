package dev.jovanni0.sanctum.server.error



/**
 *  The `error` field of every error response. The HTTP status for each one is set by its exception in
 *  `RequestExceptions.kt`.
 */
enum class ErrorCode
{
    UNAUTHORIZED,                 // token missing, invalid or signed out, or the account was deleted: the session is over
    SUSPENDED,                    // the account is suspended
    SELF_ACTION,                  // an admin route targeted the caller's own account, which has its own `/accounts/me` routes
    PASSWORD_CHANGE_REQUIRED,     // the account has a temporary password and has to replace it first
    REQUEST_MALFORMED,            // the body is not valid JSON, or has missing or unknown fields
    PARAMETER_MALFORMED,          // a path parameter has the wrong format
    CREDENTIALS_INVALID,          // login failed: unknown username or wrong password, deliberately not told apart
    FORBIDDEN,                    // the account's role is not allowed to do this
    INVITE_INVALID,               // signup: the invite does not exist, is expired, revoked or used
    INVITE_NOT_FOUND,             // no invite has that code
    INVITE_NOT_PENDING,           // the invite is used or expired, so it can't be revoked or restored
    USERNAME_INVALID,             // not 3-32 characters of `[a-z0-9_]`
    DISPLAY_NAME_INVALID,         // empty, longer than 32 characters or contains control characters
    USERNAME_TAKEN,               // another account has that username, ignoring case
    PASSWORD_INVALID,             // not 8-128 characters, or the same as the password it replaces
    PASSWORD_INCORRECT,           // the password confirming a sensitive action is wrong; unlike UNAUTHORIZED the session goes on
    LAST_ADMIN,                   // the action would leave the server without an admin
    ACCOUNT_NOT_FOUND,            // no account has that id
    TEMPORARY_PASSWORD_EXPIRED,   // login with a temporary password past its lifetime: an admin has to reset it again
    PASSWORD_CHANGE_NOT_REQUIRED, // complete-reset on an account without a temporary password
    PASSWORD_REQUIRED,            // promoting to admin needs the caller's password
    INTERNAL                      // a bug on the server
}
