package dev.jovanni0.sanctum.server.error

import io.ktor.http.HttpStatusCode
import kotlin.uuid.Uuid



enum class ParameterType(val type: String)
{
    UUID("UUID"),
    INVITE_CODE("InviteCode")
}



/**
 *  An error the client caused or has to handle. StatusPages turns it into `status` and an `ErrorResponse`.
 */
sealed class RequestException(
    val status: HttpStatusCode,
    val code:   ErrorCode,
    detail:     String,
) : Exception(detail)



class ParameterMalformedException(val parameter_name: String, val expected_type: ParameterType)
    : RequestException(HttpStatusCode.BadRequest, ErrorCode.PARAMETER_MALFORMED, "…")

class CredentialsInvalidException
    : RequestException(HttpStatusCode.Unauthorized, ErrorCode.CREDENTIALS_INVALID, "credentials invalid")

class UnauthorizedException(detail: String = "account no longer exists")
    : RequestException(HttpStatusCode.Unauthorized, ErrorCode.UNAUTHORIZED, detail)

class InviteInvalidException
    : RequestException(HttpStatusCode.BadRequest, ErrorCode.INVITE_INVALID, "invite code is invalid, expired or used")

class InviteNotFoundException
    : RequestException(HttpStatusCode.NotFound, ErrorCode.INVITE_NOT_FOUND, "invite code does not exist")

class InviteNotPendingException
    : RequestException(HttpStatusCode.Conflict, ErrorCode.INVITE_NOT_PENDING, "invite code is not pending")

class UsernameInvalidException
    : RequestException(HttpStatusCode.BadRequest, ErrorCode.USERNAME_INVALID, "username is not 3-32 characters of `[a-z][0-9]_`")

class DisplayNameInvalidException
    : RequestException(HttpStatusCode.BadRequest, ErrorCode.DISPLAY_NAME_INVALID, "display name is empty, longer than 32 characters or contains control characters")

class PasswordInvalidException
    : RequestException(HttpStatusCode.BadRequest, ErrorCode.PASSWORD_INVALID, "password is not between 8-128 characters")

class PasswordIncorrectException
    : RequestException(HttpStatusCode.Forbidden, ErrorCode.PASSWORD_INCORRECT, "password does not match")

class UsernameTakenException(username: String)
    : RequestException(HttpStatusCode.Conflict, ErrorCode.USERNAME_TAKEN, "username '$username' is taken")

class LastAdminException(id: Uuid)
    : RequestException(HttpStatusCode.Conflict, ErrorCode.LAST_ADMIN, "user '$id' is the last admin.")

class AccountSuspendedException
    : RequestException(HttpStatusCode.Forbidden, ErrorCode.SUSPENDED, "account is suspended.")

class PasswordChangeRequiredException
    : RequestException(HttpStatusCode.Forbidden, ErrorCode.PASSWORD_CHANGE_REQUIRED, "password must be changed first")

class SelfActionException
    : RequestException(HttpStatusCode.Conflict, ErrorCode.SELF_ACTION, "self action on generic endpoint.")

class AccountNotFoundException
    : RequestException(HttpStatusCode.NotFound, ErrorCode.ACCOUNT_NOT_FOUND, "account does not exist")

class TemporaryPasswordExpiredException
    : RequestException(HttpStatusCode.Unauthorized, ErrorCode.TEMPORARY_PASSWORD_EXPIRED, "temporary password has expired")

class PasswordChangeNotRequiredException
    : RequestException(HttpStatusCode.Conflict, ErrorCode.PASSWORD_CHANGE_NOT_REQUIRED, "the account has no temporary password")

class PasswordRequiredException
    : RequestException(HttpStatusCode.BadRequest, ErrorCode.PASSWORD_REQUIRED, "this operation requires the caller's password")

class ForbiddenException
    : RequestException(HttpStatusCode.Forbidden, ErrorCode.FORBIDDEN, "not enough permissions")
