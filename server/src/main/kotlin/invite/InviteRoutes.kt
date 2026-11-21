package dev.jovanni0.sanctum.server.invite

import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.principal
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.post



fun Route.inviteRoutes(
    invite_service: InviteService,
)
{
    post("/invites")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")

        val result = invite_service.createInvite(account_id)

        call.respond(HttpStatusCode.Created, result.toInviteResponse())
    }
}
