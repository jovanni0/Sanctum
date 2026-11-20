package dev.jovanni0.sanctum.server.authentication

import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.auth.Authentication
import io.ktor.server.auth.jwt.jwt
import kotlin.uuid.Uuid



const val JWT_NAME = "auth_jwt"



fun Application.configureAuth(realm: String, jwt_services: JwtServices, findTokenVersion: suspend (Uuid) -> Int?)
{
    install(Authentication)
    {
        jwt(JWT_NAME)
        {
            this.realm = realm

            verifier(jwt_services.jwt_verifier)

            validate { credential ->
                val subject       = credential.payload.subject           ?: return@validate null
                val user_id       = Uuid.parseOrNull(subject) ?: return@validate null

                val token_version = credential.payload
                    .getClaim(JwtServices.TOKEN_VERSION_CLAIM)
                    .asInt() ?: return@validate null

                val current_version = findTokenVersion(user_id) ?: return@validate null

                if (token_version != current_version)
                {
                    return@validate null
                }

                UserPrincipal(user_id)
            }
        }
    }
}
