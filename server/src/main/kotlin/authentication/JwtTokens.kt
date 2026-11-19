package dev.jovanni0.sanctum.server.authentication

import com.auth0.jwt.JWT
import com.auth0.jwt.JWTVerifier
import com.auth0.jwt.algorithms.Algorithm
import dev.jovanni0.sanctum.server.security.AuthConfig
import java.time.Clock
import java.time.Duration
import java.time.ZoneOffset



class JwtTokens(
    private val config: AuthConfig,
    private val clock: Clock = Clock.system(ZoneOffset.UTC)
)
{
    companion object
    {
        const val TOKEN_LIFETIME_DAYS = 90L
    }

    private val algorithm = Algorithm.HMAC256(config.secret)


    val jwt_verifier: JWTVerifier = (JWT
            .require(algorithm)
            .withIssuer(config.issuer)
            .withAudience(config.audience)
            .withClaimPresence("exp")
            .withClaimPresence("sub")
            as JWTVerifier.BaseVerification
        ).build(clock)


    /**
     *  Creates a token for the specified user ID.
     */
    fun createToken(user_id: String): String
    {
        val now        = clock.instant()
        val expires_at = now.plus(Duration.ofDays(TOKEN_LIFETIME_DAYS))

        return JWT
            .create()
            .withIssuer(config.issuer)
            .withAudience(config.audience)
            .withSubject(user_id)
            .withExpiresAt(expires_at)
            .sign(algorithm)
    }
}
