package dev.jovanni0.sanctum.server.invite

import java.security.SecureRandom
import kotlin.random.asKotlinRandom



@JvmInline
value class InviteCode private constructor(val value: String)
{
    companion object
    {
        // Crockford's base32: no I, L, O or U, so a code passed on by hand is hard to misread
        private const val ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
        private const val LENGTH   = 8

        private val random = SecureRandom().asKotlinRandom()



        /**
         *  Checks the format, ignoring case: codes are stored uppercase.
         */
        fun parseOrNull(raw: String): InviteCode?
        {
            val normalized = raw.uppercase()

            if (normalized.length != LENGTH || !normalized.all { it in ALPHABET })
            {
                return null
            }

            return InviteCode(normalized)
        }


        /**
         *  Generates a new random code.
         */
        fun generate(): InviteCode
        {
            val code = (1..LENGTH)
                .map { ALPHABET[random.nextInt(ALPHABET.length)] }
                .joinToString("")

            return InviteCode(code)
        }


        /**
         *  A code read back from the database. It was validated when stored, so an invalid one is a bug, not user input.
         */
        fun fromStored(raw: String): InviteCode
        {
            return parseOrNull(raw) ?: error("invite code in the database has an invalid format: '$raw'")
        }
    }
}
