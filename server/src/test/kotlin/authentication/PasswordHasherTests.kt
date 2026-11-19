package authentication

import com.password4j.Argon2Function
import com.password4j.Password
import com.password4j.types.Argon2
import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.authentication.PasswordState
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue



class PasswordHasherTests
{
    @Test
    fun `the right password with a current hash is accepted`()
    {
        val password = "password"

        val hash   = PasswordHasher.hash(password)
        val result = PasswordHasher.checkHash(password, hash)

        assertIs<PasswordState.Accepted>(result)
    }


    @Test
    fun `a wrong password is rejected`()
    {
        val password_1 = "password_1"
        val password_2 = "password_2"

        val hash_1 = PasswordHasher.hash(password_1)
        val result = PasswordHasher.checkHash(password_2, hash_1)

        assertIs<PasswordState.Rejected>(result)
    }


    @Test
    fun `the right password with an outdated hash is accepted with a new hash`()
    {
        val password      = "password"
        val hash_function = Argon2Function.getInstance(100, 1, 1, 10, Argon2.ID, 19)
        val hash = Password
            .hash(password)
            .addRandomSalt(16)
            .with(hash_function)
            .result

        val result = PasswordHasher.checkHash(password, hash)

        assertIs<PasswordState.AcceptedAndUpdated>(result)
    }


    @Test
    fun `a new hash meets the OWASP minimum parameters`()
    {
        val hash       = PasswordHasher.hash("password")
        val parameters = Argon2Function.getInstanceFromHash(hash)

        assertEquals(Argon2.ID, parameters.variant)
        assertTrue(parameters.memory >= 19_456)
        assertTrue(parameters.iterations >= 2)
    }
}
