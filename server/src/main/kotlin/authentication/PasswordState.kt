package dev.jovanni0.sanctum.server.authentication



/**
 *  Describes the states a password can be after it has been checked against a stored hash.
 */
sealed class PasswordState
{
    /**
     *  The password does not match the hash.
     */
    data object Rejected : PasswordState()


    /**
     *  The password matches the hash and the hash is up to date.
     */
    data object Accepted : PasswordState()


    /**
     *  The password matches the hash but the hash used outdated parameters. A new hash
     *  has been computed using the current parameters.
     */
    data class AcceptedAndUpdated(val new_hash: String) : PasswordState()
}
