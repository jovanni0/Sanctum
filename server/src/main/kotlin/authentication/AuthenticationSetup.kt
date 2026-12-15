package dev.jovanni0.sanctum.server.authentication

import dev.jovanni0.sanctum.server.account.AccountTokenInfo
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.error.ErrorResponse
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.auth.Authentication
import io.ktor.server.auth.jwt.jwt
import io.ktor.server.response.respond
import kotlin.uuid.Uuid



const val JWT_NAME = "auth_jwt"



/**
 *  Installs JWT authentication. A token is accepted only while its account exists and its version matches the
 *  account's `token_version`, so bumping the version signs the account out everywhere.
 */
fun Application.configureAuthentication(realm: String, jwt_service: JwtService, findTokenInfo: suspend (Uuid) -> AccountTokenInfo?)
{
    install(Authentication)
    {
        jwt(JWT_NAME)
        {
            this.realm = realm

            verifier(jwt_service.jwt_verifier)

            validate { credential ->
                val subject       = credential.payload.subject           ?: return@validate null
                val account_id    = Uuid.parseOrNull(subject) ?: return@validate null

                val token_version = credential.payload
                    .getClaim(JwtService.TOKEN_VERSION_CLAIM)
                    .asInt() ?: return@validate null

                val token_info = findTokenInfo(account_id) ?: return@validate null

                if (token_version != token_info.version)
                {
                    return@validate null
                }

                AccountPrincipal(account_id, token_info.role, token_info.status, token_info.must_change_password)
            }

            challenge { _, _ ->
                call.respond(HttpStatusCode.Unauthorized, ErrorResponse(ErrorCode.UNAUTHORIZED, "token missing or invalid"))
            }
        }
    }
}
