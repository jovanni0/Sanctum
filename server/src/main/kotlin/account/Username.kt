package dev.jovanni0.sanctum.server.account



@JvmInline
value class Username private constructor(val value: String)
{
    companion object
    {
        private const val REGEX      = """^[a-z0-9_]+$"""
        private const val MIN_LENGTH = 3
        private const val MAX_LENGTH = 32

        private val regex = Regex(REGEX)



        /**
         *  Checks the username has a valid format: 3-32 lowercase letters, digits or `_`. Does not change the case:
         *  callers that accept any case (login) lowercase first.
         */
        fun parseOrNull(raw: String): Username?
        {
            if (raw.length !in MIN_LENGTH .. MAX_LENGTH) return null
            if (!regex.matches(raw))                   return null

            return Username(raw)
        }
    }
}
