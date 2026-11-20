package authentication

import authentication._AuthTestFixtures.CLOCK
import authentication._AuthTestFixtures.CREATION_TIME
import authentication._AuthTestFixtures.USER_ID
import authentication._AuthTestFixtures.TOKEN_VERSION
import authentication._AuthTestFixtures.config
import authentication._AuthTestFixtures.createToken
import authentication._AuthTestFixtures.tokens
import com.auth0.jwt.exceptions.IncorrectClaimException
import com.auth0.jwt.exceptions.JWTVerificationException
import com.auth0.jwt.exceptions.TokenExpiredException
import dev.jovanni0.sanctum.server.authentication.JwtTokens
import org.junit.jupiter.api.assertDoesNotThrow
import java.time.Clock
import java.time.Duration
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith



class JwtTokensTests
{
    @Test
    fun `a created token is accepted`()
    {
        val token = tokens.createToken(USER_ID, TOKEN_VERSION)

        assertDoesNotThrow { tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a created token carries the user id`()
    {
        val token = tokens.createToken(USER_ID, TOKEN_VERSION)

        val result = tokens.jwt_verifier.verify(token)

        assertEquals(USER_ID.toString(), result.subject)
    }


    @Test
    fun `a token without a subject is rejected`()
    {
        val token = createToken(subject = null)

        assertFailsWith<JWTVerificationException> { tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token without an expiry is rejected`()
    {
        val token = createToken(expires_at = null)

        assertFailsWith<JWTVerificationException> { tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token without an issue time is rejected`()
    {
        val token = createToken(issued_at = null)

        assertFailsWith<JWTVerificationException> { tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token without a version is rejected`()
    {
        val token = createToken(token_version = null)

        assertFailsWith<JWTVerificationException> { tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token for another audience is rejected`()
    {
        val token = createToken(audience = "other-audience")

        assertFailsWith<IncorrectClaimException> { tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token from another issuer is rejected`()
    {
        val token = createToken(issuer = "other-issuer")

        assertFailsWith<IncorrectClaimException> { tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token signed with another secret is rejected`()
    {
        val token = createToken(secret = "other-secret")

        assertFailsWith<JWTVerificationException> { tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `an expired token is rejected`()
    {
        val later_clock        = Clock.offset(CLOCK, Duration.ofDays(91))
        val initial_jwt_tokens = JwtTokens(config, CLOCK)
        val later_jwt_tokens   = JwtTokens(config, later_clock)

        val token = initial_jwt_tokens.createToken(USER_ID, TOKEN_VERSION)

        assertFailsWith<TokenExpiredException> { later_jwt_tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a non-expired token passes`()
    {
        val later_clock        = Clock.offset(CLOCK, Duration.ofDays(89))
        val initial_jwt_tokens = JwtTokens(config, CLOCK)
        val later_jwt_tokens   = JwtTokens(config, later_clock)

        val token = initial_jwt_tokens.createToken(USER_ID, TOKEN_VERSION)

        assertDoesNotThrow { later_jwt_tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a created token carries the token version`()
    {
        val token = tokens.createToken(USER_ID, 7)

        val result = tokens.jwt_verifier.verify(token)

        assertEquals(7, result.getClaim(JwtTokens.TOKEN_VERSION_CLAIM).asInt())
    }


    @Test
    fun `a created token carries the creation time`()
    {
        val token = tokens.createToken(USER_ID, 1)

        val result = tokens.jwt_verifier.verify(token)

        assertEquals(CREATION_TIME, result.issuedAtAsInstant)
    }


    @Test
    fun `helper method creates a valid token`()
    {
        val token = createToken()

        assertDoesNotThrow { tokens.jwt_verifier.verify(token) }
    }
}
