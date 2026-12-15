package dev.jovanni0.sanctum.server.invite

import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.error.ParameterMissingException
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.principal
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.delete
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.util.getOrFail
import kotlin.collections.map



/**
 *  Admin routes to list, create, revoke and restore invites.
 */
fun Route.inviteRoutes(
    invite_service: InviteService,
)
{
    get("/invites")
    {
        val result = invite_service.getAllInvites()

        call.respond(result.map { row -> row.toInviteDetailsResponse() })
    }


    post("/invites")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")

        val result = invite_service.createInvite(account_id)

        call.respond(HttpStatusCode.Created, result.toInviteResponse())
    }


    post("/invites/{code}/revoke")
    {
        val code = call.parameters.getOrFail<String>("code")

        val result = invite_service.revokeInvite(code)

        call.respond(result.toInviteDetailsResponse())
    }


    // undoes a revoke
    delete("/invites/{code}/revoke")
    {
        val code = call.parameters.getOrFail<String>("code")

        val result = invite_service.restoreInvite(code)

        call.respond(result.toInviteDetailsResponse())
    }
}
