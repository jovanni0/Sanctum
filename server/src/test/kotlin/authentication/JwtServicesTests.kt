package dev.jovanni0.sanctum.server.authentication

import dev.jovanni0.sanctum.server.authentication._AuthTestFixtures.CLOCK
import dev.jovanni0.sanctum.server.authentication._AuthTestFixtures.CREATION_TIME
import dev.jovanni0.sanctum.server.authentication._AuthTestFixtures.USER_ID
import dev.jovanni0.sanctum.server.authentication._AuthTestFixtures.TOKEN_VERSION
import dev.jovanni0.sanctum.server.authentication._AuthTestFixtures.config
import dev.jovanni0.sanctum.server.authentication._AuthTestFixtures.createToken
import dev.jovanni0.sanctum.server.authentication._AuthTestFixtures.jwt_services
import com.auth0.jwt.exceptions.IncorrectClaimException
import com.auth0.jwt.exceptions.JWTVerificationException
import com.auth0.jwt.exceptions.TokenExpiredException
import org.junit.jupiter.api.assertDoesNotThrow
import java.time.Clock
import java.time.Duration
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith



class JwtServicesTests
{
    @Test
    fun `a created token is accepted`()
    {
        val token = jwt_services.createToken(USER_ID, TOKEN_VERSION)

        assertDoesNotThrow { jwt_services.jwt_verifier.verify(token) }
    }


    @Test
    fun `a created token carries the user id`()
    {
        val token = jwt_services.createToken(USER_ID, TOKEN_VERSION)

        val result = jwt_services.jwt_verifier.verify(token)

        assertEquals(USER_ID.toString(), result.subject)
    }


    @Test
    fun `a token without a subject is rejected`()
    {
        val token = createToken(subject = null)

        assertFailsWith<JWTVerificationException> { jwt_services.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token without an expiry is rejected`()
    {
        val token = createToken(expires_at = null)

        assertFailsWith<JWTVerificationException> { jwt_services.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token without an issue time is rejected`()
    {
        val token = createToken(issued_at = null)

        assertFailsWith<JWTVerificationException> { jwt_services.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token without a version is rejected`()
    {
        val token = createToken(token_version = null)

        assertFailsWith<JWTVerificationException> { jwt_services.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token for another audience is rejected`()
    {
        val token = createToken(audience = "other-audience")

        assertFailsWith<IncorrectClaimException> { jwt_services.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token from another issuer is rejected`()
    {
        val token = createToken(issuer = "other-issuer")

        assertFailsWith<IncorrectClaimException> { jwt_services.jwt_verifier.verify(token) }
    }


    @Test
    fun `a token signed with another secret is rejected`()
    {
        val token = createToken(secret = "other-secret")

        assertFailsWith<JWTVerificationException> { jwt_services.jwt_verifier.verify(token) }
    }


    @Test
    fun `an expired token is rejected`()
    {
        val later_clock        = Clock.offset(CLOCK, Duration.ofDays(91))
        val initial_jwt_tokens = JwtServices(config, CLOCK)
        val later_jwt_tokens   = JwtServices(config, later_clock)

        val token = initial_jwt_tokens.createToken(USER_ID, TOKEN_VERSION)

        assertFailsWith<TokenExpiredException> { later_jwt_tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a non-expired token passes`()
    {
        val later_clock        = Clock.offset(CLOCK, Duration.ofDays(89))
        val initial_jwt_tokens = JwtServices(config, CLOCK)
        val later_jwt_tokens   = JwtServices(config, later_clock)

        val token = initial_jwt_tokens.createToken(USER_ID, TOKEN_VERSION)

        assertDoesNotThrow { later_jwt_tokens.jwt_verifier.verify(token) }
    }


    @Test
    fun `a created token carries the token version`()
    {
        val token = jwt_services.createToken(USER_ID, 7)

        val result = jwt_services.jwt_verifier.verify(token)

        assertEquals(7, result.getClaim(JwtServices.TOKEN_VERSION_CLAIM).asInt())
    }


    @Test
    fun `a created token carries the creation time`()
    {
        val token = jwt_services.createToken(USER_ID, 1)

        val result = jwt_services.jwt_verifier.verify(token)

        assertEquals(CREATION_TIME, result.issuedAtAsInstant)
    }


    @Test
    fun `helper method creates a valid token`()
    {
        val token = createToken()

        assertDoesNotThrow { jwt_services.jwt_verifier.verify(token) }
    }
}
