package dev.jovanni0.sanctum.server.authentication

import com.password4j.Argon2Function
import com.password4j.Password
import com.password4j.types.Argon2
import kotlin.uuid.Uuid



object PasswordHasher
{
    // OWASP minimums for Argon2id
    private const val MEMORY_KIB    = 19_456
    private const val ITERATIONS    = 2
    private const val PARALLELISM   = 1

    // RFC 9106 recommendations
    private const val OUTPUT_LENGTH = 32
    private const val SALT_SIZE     = 16

    // Argon2 version 1.3, written as 19 in hash strings
    private const val VERSION       = 19

    private val current_hash_function = Argon2Function.getInstance(MEMORY_KIB, ITERATIONS, PARALLELISM, OUTPUT_LENGTH, Argon2.ID, VERSION)
    private val dummy_hash            = hash(Uuid.random().toString())



    /**
     *  Hashes the provided plaintext password using Argon2id.
     */
    fun hash(plaintext_password: String): String
    {
        return Password
            .hash(plaintext_password)
            .addRandomSalt(SALT_SIZE)
            .with(current_hash_function)
            .result
    }


    /**
     *  Verifies that the hash matches the password. If the hash was computed with outdated parameters,
     *  a new hash is created for the password.
     */
    fun checkHash(plaintext_password: String, hashed_password: String): PasswordState
    {
        val stored_function = Argon2Function.getInstanceFromHash(hashed_password)

        val update =  Password
            .check(plaintext_password, hashed_password)
            .andUpdate()
            .with(stored_function, current_hash_function)

        if (update.isVerified)
        {
            return when (update.isUpdated)
            {
                true  -> PasswordState.AcceptedAndUpdated(update.hash.result)
                false -> PasswordState.Accepted
            }
        }

        return PasswordState.Rejected
    }


    /**
     *  Spends the same time as a real check, for accounts that don't exist.
     */
    fun checkDummy(plaintext_password: String)
    {
        checkHash(plaintext_password, dummy_hash)
    }
}
