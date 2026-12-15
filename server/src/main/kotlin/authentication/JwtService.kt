package dev.jovanni0.sanctum.server.authentication

import com.auth0.jwt.JWT
import com.auth0.jwt.JWTVerifier
import com.auth0.jwt.algorithms.Algorithm
import java.time.Clock
import java.time.Duration
import java.time.ZoneOffset
import kotlin.uuid.Uuid



class JwtService(
    private val config: JwtConfig,
    private val clock: Clock = Clock.system(ZoneOffset.UTC)
)
{
    companion object
    {
        const val TOKEN_LIFETIME_DAYS = 90L
        const val TOKEN_VERSION_CLAIM = "tkv"
    }

    private val algorithm = Algorithm.HMAC256(config.secret)


    /**
     *  A JWT verifier that matches the configuration of the `createToken()` output.
     */
    val jwt_verifier: JWTVerifier = (JWT
            .require(algorithm)
            .withIssuer(config.issuer)
            .withAudience(config.audience)
            .withClaimPresence("exp")
            .withClaimPresence("sub")
            .withClaimPresence("iat")
            .withClaimPresence(TOKEN_VERSION_CLAIM)
            as JWTVerifier.BaseVerification
        ).build(clock)


    /**
     *  Creates a token for the account, valid for `TOKEN_LIFETIME_DAYS` or until the account's token version changes.
     */
    fun createToken(account_id: Uuid, token_version: Int): String
    {
        val now        = clock.instant()
        val expires_at = now.plus(Duration.ofDays(TOKEN_LIFETIME_DAYS))

        return JWT
            .create()
            .withIssuer(config.issuer)
            .withAudience(config.audience)
            .withSubject(account_id.toString())
            .withExpiresAt(expires_at)
            .withIssuedAt(now)
            .withClaim(TOKEN_VERSION_CLAIM, token_version)
            .sign(algorithm)
    }
}
