package dev.jovanni0.sanctum.server.account

import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.CsvSource
import org.junit.jupiter.params.provider.ValueSource
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull



class DisplayNameTests
{
    @ParameterizedTest
    @ValueSource(strings = ["", " ", "   ", "\t\n"])
    fun `an empty or blank display name is rejected`(display_name: String)
    {
        val result = DisplayName.parseOrNull(display_name)

        assertNull(result)
    }


    @ParameterizedTest
    @ValueSource(ints = [1, 32])
    fun `a display name of X characters is accepted`(length: Int)
    {
        val result = DisplayName.parseOrNull("a".repeat(length))

        assertNotNull(result)
    }


    @Test
    fun `a display name of 33 characters is rejected`()
    {
        val result = DisplayName.parseOrNull("a".repeat(33))

        assertNull(result)
    }


    @Test
    fun `an emoji made of several code points counts as one character`()
    {
        val family = "\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC67"   // man, ZWJ, woman, ZWJ, girl: 8 chars in UTF-16

        val result = DisplayName.parseOrNull("a".repeat(31) + family)

        assertNotNull(result)
    }


    @ParameterizedTest
    @CsvSource(delimiter = '|', value = [
        "'  Big Bad John  ' | Big Bad John",     // quoted: CsvSource trims unquoted values itself
        "'Big   Bad John'   | Big Bad John",
    ])
    fun `surrounding whitespace is trimmed and runs of spaces collapse`(raw: String, expected: String)
    {
        val result = DisplayName.parseOrNull(raw)

        assertEquals(expected, result?.value)
    }


    @Test
    fun `tabs and line breaks become single spaces`()
    {
        val result = DisplayName.parseOrNull("Big\tBad\nJohn")

        assertEquals("Big Bad John", result?.value)
    }


    @ParameterizedTest
    @ValueSource(strings = ["Big\u0000John", "Big\u0007John", "Big\u2028John", "Big\u2029John"])
    fun `a display name with control characters or separators is rejected`(display_name: String)
    {
        val result = DisplayName.parseOrNull(display_name)

        assertNull(result)
    }


    @ParameterizedTest
    @ValueSource(strings = ["Ana-Maria", "Jöhn O'Brien", "李小龍", "Big Bad John \uD83D\uDCDA"])
    fun `letters of any script, punctuation and emoji are accepted`(display_name: String)
    {
        val result = DisplayName.parseOrNull(display_name)

        assertEquals(display_name, result?.value)
    }


    @Test
    fun `a decomposed accent is stored composed`()
    {
        val decomposed = "Jo\u0308hn"   // o + combining diaeresis

        val result = DisplayName.parseOrNull(decomposed)

        assertEquals("J\u00F6hn", result?.value)
    }
}
