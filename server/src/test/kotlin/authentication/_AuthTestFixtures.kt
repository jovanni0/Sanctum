package authentication

import com.auth0.jwt.JWT
import com.auth0.jwt.algorithms.Algorithm
import dev.jovanni0.sanctum.server.authentication.AuthConfig
import dev.jovanni0.sanctum.server.authentication.JwtTokens
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.ZoneOffset
import kotlin.uuid.Uuid



object _AuthTestFixtures
{
    const val ISSUER        = "sanctum-server"
    const val AUDIENCE      = "sanctum-client"
    const val REALM         = "sanctum"
    const val TOKEN_VERSION = 1

    val USER_ID       = Uuid.parse("6f1c2a9e-3b4d-4c8e-9f1a-2b3c4d5e6f70")
    val SECRET        = "s".repeat(AuthConfig.SECRET_MIN_LENGTH)
    val CREATION_TIME = Instant.parse("2026-01-01T00:00:00Z")
    val CLOCK: Clock  = Clock.fixed(CREATION_TIME, ZoneOffset.UTC)

    val config = AuthConfig(SECRET, ISSUER, AUDIENCE, REALM)
    val tokens = JwtTokens(config, CLOCK)



    fun createToken(
        subject:       String?  = USER_ID.toString(),
        issuer:        String   = ISSUER,
        audience:      String   = AUDIENCE,
        secret:        String   = SECRET,
        issued_at:     Instant? = CREATION_TIME,
        expires_at:    Instant? = CREATION_TIME.plus(Duration.ofDays(JwtTokens.TOKEN_LIFETIME_DAYS)),
        token_version: Int?     = TOKEN_VERSION,
    ): String
    {
        val builder = JWT
            .create()
            .withIssuer(issuer)
            .withAudience(audience)

        if (subject != null)
        {
            builder.withSubject(subject)
        }

        if (issued_at != null)
        {
            builder.withIssuedAt(issued_at)
        }

        if (expires_at != null)
        {
            builder.withExpiresAt(expires_at)
        }

        if (token_version != null)
        {
            builder.withClaim(JwtTokens.TOKEN_VERSION_CLAIM, token_version)
        }

        return builder.sign(Algorithm.HMAC256(secret))
    }
}
