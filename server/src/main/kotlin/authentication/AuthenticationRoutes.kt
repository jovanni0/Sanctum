package dev.jovanni0.sanctum.server.authentication

import io.ktor.http.HttpStatusCode
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.post



/**
 *  Login and signup: the routes that hand out tokens.
 */
fun Route.authenticationRoutes(
    authentication_service: AuthenticationService,
)
{
    post("/auth/login")
    {
        val request = call.receive<LoginRequest>()

        val token = authentication_service.login(request.username, request.password)

        call.respond(LoginResponse(token))
    }


    post("/auth/signup")
    {
        val request = call.receive<SignupRequest>()

        val result = authentication_service.signup(request.invite_code, request.username, request.display_name, request.password)

        call.respond(HttpStatusCode.Created, SignupResponse(result))
    }
}
