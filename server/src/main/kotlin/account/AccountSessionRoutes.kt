package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.error.UnauthorizedException
import io.ktor.server.auth.principal
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get
import io.ktor.server.routing.post



fun Route.accountSessionRoutes(
    self_account_service: SelfAccountService
)
{
    get("/accounts/me")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")

        // The only way a token was resolved to a valid principle but no account was found
        // after that is if the account was deleted in the meantime.
        val result = self_account_service.findById(account_id) ?: throw UnauthorizedException()

        call.respond(result.toAccountResponse())
    }


    post("/accounts/me/password/complete-reset")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val request = call.receive<AccountPasswordFinishReset>()

        val result = self_account_service.completePasswordReset(account_id, request.new_password)

        call.respond(result.toPasswordUpdateResponse())
    }
}
