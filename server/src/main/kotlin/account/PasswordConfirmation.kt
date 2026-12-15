package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.authentication.AuthenticationService.Companion.MAX_PASSWORD_LENGTH
import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.authentication.PasswordState
import dev.jovanni0.sanctum.server.error.PasswordIncorrectException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext



/**
 *  Checks a password the account's owner typed to confirm a sensitive action.
 *  If the password is too long or does not match throws `PasswordIncorrectException`.
 *  Returns the upgraded hash when the stored one should be replaced, else `null`.
 */
suspend fun AccountRow.confirmPassword(password: String): String?
{
    // too long to be a real password: refuse before spending time hashing it
    if (password.length > MAX_PASSWORD_LENGTH)
    {
        throw PasswordIncorrectException()
    }

    val password_state = withContext(Dispatchers.Default)
    {
        PasswordHasher.checkHash(password, this@confirmPassword.password_hash)
    }

    if (password_state is PasswordState.Rejected)
    {
        throw PasswordIncorrectException()
    }

    return (password_state as? PasswordState.AcceptedAndUpdated)?.new_hash
}
