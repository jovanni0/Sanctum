package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.authorization.requireRole
import dev.jovanni0.sanctum.server.error.UnauthorizedException
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.principal
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.delete
import io.ktor.server.routing.get
import io.ktor.server.routing.patch
import io.ktor.server.routing.post
import io.ktor.server.routing.put



fun Route.accountRoutes(
    account_service: AccountService
)
{
    get("/accounts/me")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")

        // The only way a token was resolved to a valid principle but no account was found
        // after that is if the account was deleted in the meantime.
        val result = account_service.findById(account_id) ?: throw UnauthorizedException()

        call.respond(result.toAccountResponse())
    }


    delete("/accounts/me")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val request    = call.receive<AccountDeleteRequest>()

        account_service.deleteAccount(account_id, request.current_password)

        call.respond(HttpStatusCode.NoContent)
    }



    patch("/accounts/me/display-name")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val request    = call.receive<DisplayNameUpdateRequest>()

        val result = account_service.updateDisplayName(account_id, request.display_name)

        call.respond(result.toAccountResponse())
    }


    put("/accounts/me/username")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val request    = call.receive<UsernameUpdateRequest>()

        val result = account_service.updateUsername(account_id, request.new_username, request.current_password)

        call.respond(result.toAccountResponse())
    }


    put("/accounts/me/password")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val request    = call.receive<PasswordUpdateRequest>()

        val result = account_service.updatePassword(account_id, request.current_password, request.new_password)

        call.respond(result.toPasswordUpdateResponse())
    }


    requireRole(AccountRole.ADMIN)
    {
        post("/accounts/me/demote")
        {
            val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")

            val result = account_service.demoteAccount(account_id)

            call.respond(result.toAccountResponse())
        }
    }
}
