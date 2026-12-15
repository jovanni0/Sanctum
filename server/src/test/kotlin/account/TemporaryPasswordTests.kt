package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.account.admin.TemporaryPassword
import dev.jovanni0.sanctum.server.authentication.AuthenticationService.Companion.MAX_PASSWORD_LENGTH
import dev.jovanni0.sanctum.server.authentication.AuthenticationService.Companion.MIN_PASSWORD_LENGTH
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue



class TemporaryPasswordTests
{
    companion object
    {
        // enough samples that every character position sees most of the alphabet
        private const val SAMPLES = 1_000

        // characters that are easy to confuse when read out or copied by hand
        private const val AMBIGUOUS = "01ilo"
    }



    @Test
    fun `a temporary password is 16 characters long`()
    {
        assertEquals(16, TemporaryPassword.generate().length)
    }


    @Test
    fun `a temporary password only uses lowercase letters and digits`()
    {
        repeat(SAMPLES)
        {
            val password = TemporaryPassword.generate()

            assertTrue(password.all { it in 'a'..'z' || it in '0'..'9' }, "unexpected character in '$password'")
        }
    }


    @Test
    fun `a temporary password has no characters that are easy to confuse`()
    {
        repeat(SAMPLES)
        {
            val password = TemporaryPassword.generate()

            assertTrue(password.none { it in AMBIGUOUS }, "ambiguous character in '$password'")
        }
    }


    @Test
    fun `a temporary password passes the password rules`()
    {
        assertTrue(TemporaryPassword.generate().length in MIN_PASSWORD_LENGTH..MAX_PASSWORD_LENGTH)
    }


    @Test
    fun `two temporary passwords are different`()
    {
        assertNotEquals(TemporaryPassword.generate(), TemporaryPassword.generate())
    }
}
