package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.error.UnauthorizedException
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.principal
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get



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
}
