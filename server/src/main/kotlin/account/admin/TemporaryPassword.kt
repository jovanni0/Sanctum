package dev.jovanni0.sanctum.server.account.admin

import java.security.SecureRandom
import kotlin.random.asKotlinRandom



object TemporaryPassword
{
    // no 0/o, 1/l/i: the admin passes it on by hand, so it must be easy to read and type
    private const val ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz"
    private const val LENGTH   = 16

    private val random = SecureRandom().asKotlinRandom()



    /**
     *  A random password for an account reset by an admin.
     */
    fun generate(): String
    {
        return (1..LENGTH)
            .map { ALPHABET[random.nextInt(ALPHABET.length)] }
            .joinToString("")
    }
}
