package dev.jovanni0.sanctum.server.account



@JvmInline
value class Username private constructor(val value: String)
{
    companion object
    {
        private const val REGEX      = """^[a-zA-Z0-9_+'.-]+$"""
        private const val MIN_LENGTH = 3
        private const val MAX_LENGTH = 32

        private val regex = Regex(REGEX)



        /**
         *  Checks the username has a valid format.
         */
        fun parseOrNull(raw: String): Username?
        {
            if (raw.length !in MIN_LENGTH .. MAX_LENGTH) return null
            if (!regex.matches(raw))                   return null

            return Username(raw)
        }
    }
}
