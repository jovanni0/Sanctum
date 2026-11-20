package authentication

import dev.jovanni0.sanctum.server.authentication.AuthConfig
import kotlin.test.Test
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertIs



class AuthConfigTests
{
    private val valid_secret = "s".repeat(AuthConfig.SECRET_MIN_LENGTH)


    private fun configWith(
        secret: String = valid_secret,
        issuer: String = "sanctum-server",
        audience: String = "sanctum-client",
        realm: String = "sanctum"
    ): AuthConfig
    {
        return AuthConfig(secret, issuer, audience, realm)
    }


    @Test
    fun `a blank secret is rejected`()
    {
        assertFailsWith<IllegalArgumentException> { configWith(secret = " ".repeat(AuthConfig.SECRET_MIN_LENGTH)) }
    }


    @Test
    fun `a blank issuer is rejected`()
    {
        assertFailsWith<IllegalArgumentException> { configWith(issuer = "   ") }
    }


    @Test
    fun `a blank audience is rejected`()
    {
        assertFailsWith<IllegalArgumentException> { configWith(audience = "   ") }
    }


    @Test
    fun `a blank realm is rejected`()
    {
        assertFailsWith<IllegalArgumentException> { configWith(realm = "   ") }
    }


    @Test
    fun `a secret shorter then the minimum is rejected`()
    {
        val short_secret = "secret"

        assertFailsWith<IllegalArgumentException> { configWith(short_secret) }
    }


    @Test
    fun `a secret exactly at the minimum is accepted`()
    {
        assertIs<AuthConfig>(configWith())
    }


    @Test
    fun `a secret is hidden from toString`()
    {
        val result = configWith().toString()

        assertFalse(result.contains(valid_secret))
    }
}
