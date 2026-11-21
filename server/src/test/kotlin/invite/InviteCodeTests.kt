package dev.jovanni0.sanctum.server.invite

import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.ValueSource
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue



class InviteCodeTests
{
    companion object
    {
        private const val ITERATIONS = 1000
        private const val VALID_CODE = "ABCD2345"
    }



    @Test
    fun `an uppercase code is accepted`()
    {
        val result = InviteCode.parseOrNull(VALID_CODE.uppercase())

        assertIs<InviteCode>(result)
    }


    @Test
    fun `a lowercase code is accepted and normalized to uppercase`()
    {
        val result = InviteCode.parseOrNull(VALID_CODE.lowercase())

        assertIs<InviteCode>(result)
        assertEquals(VALID_CODE, result.value)
    }


    @Test
    fun `a code of 7 characters is rejected`()
    {
        val short_code = VALID_CODE.take(7)

        val result = InviteCode.parseOrNull(short_code)

        assertNull(result)
    }


    @Test
    fun `a code of 9 characters is rejected`()
    {
        val long_code = VALID_CODE + "A"

        val result = InviteCode.parseOrNull(long_code)

        assertNull(result)
    }


    @ParameterizedTest
    @ValueSource(chars = ['I', 'L', 'O', 'U', 'i', 'l', 'o', 'u'])
    fun `a code with an excluded letter is rejected`(char: Char)
    {
        val invalid_code = VALID_CODE.take(7) + char

        val result = InviteCode.parseOrNull(invalid_code)

        assertNull(result)
    }


    @ParameterizedTest
    @ValueSource(chars = ['(', '-', 'о'])
    fun `a code with a symbol or non-ASCII character is rejected`(char: Char)
    {
        val code = VALID_CODE.take(7) + char

        val result = InviteCode.parseOrNull(code)

        assertNull(result)
    }


    @Test
    fun `a generated code parses back to itself`()
    {
        repeat(ITERATIONS)
        {
            val code = InviteCode.generate()
            val result = InviteCode.parseOrNull(code.value)

            assertIs<InviteCode>(result)
            assertEquals(code.value, result.value)
        }
    }
}
