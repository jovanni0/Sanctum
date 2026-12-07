package dev.jovanni0.sanctum.server.account

import java.text.BreakIterator
import java.text.Normalizer



@JvmInline
value class DisplayName private constructor(val value: String)
{
    companion object
    {
        const val MAX_LENGTH = 32

        private val whitespace_run = Regex("""\s+""")



        /**
         *  Normalizes the name (NFC, trimmed, whitespace runs collapsed to one space) and checks it: 1-32 visible
         *  characters, no control characters. Returns the normalized name, or `null` when it is not valid.
         */
        fun parseOrNull(raw: String): DisplayName?
        {
            val normalized = Normalizer.normalize(raw, Normalizer.Form.NFC)
                .trim()
                .replace(whitespace_run, " ")

            if (normalized.isEmpty())                                   return null
            if (graphemeCount(normalized) > MAX_LENGTH)                 return null
            if (normalized.codePoints().anyMatch { isForbidden(it) })   return null

            return DisplayName(normalized)
        }


        /**
         *  Counts user-perceived characters, so an emoji made of several code points counts as one.
         */
        private fun graphemeCount(text: String): Int
        {
            val iterator = BreakIterator.getCharacterInstance()
            iterator.setText(text)

            var count = 0
            while (iterator.next() != BreakIterator.DONE)
            {
                count++
            }

            return count
        }


        /**
         *  Control characters and line/paragraph separators. Format characters (e.g. the joiner inside emoji) are
         *  allowed.
         */
        private fun isForbidden(code_point: Int): Boolean
        {
            return when (Character.getType(code_point).toByte())
            {
                Character.CONTROL,
                Character.LINE_SEPARATOR,
                Character.PARAGRAPH_SEPARATOR -> true
                else                          -> false
            }
        }
    }
}
