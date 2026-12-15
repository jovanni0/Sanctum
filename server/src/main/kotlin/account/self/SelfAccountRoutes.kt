package dev.jovanni0.sanctum.server.account.self

import dev.jovanni0.sanctum.server.account.AccountDeleteRequest
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.toAccountResponse
import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.authorization.requireRole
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



/**
 *  What a signed-in account can do to itself, under `/accounts/me`. Not reachable with a temporary password.
 */
fun Route.selfAccountRoutes(
    self_account_service: SelfAccountService
)
{
    delete("/accounts/me")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val request = call.receive<AccountDeleteRequest>()

        self_account_service.deleteAccount(account_id, request.current_password)

        call.respond(HttpStatusCode.NoContent)
    }


    patch("/accounts/me/display-name")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val request = call.receive<DisplayNameUpdateRequest>()

        val result = self_account_service.updateDisplayName(account_id, request.display_name)

        call.respond(result.toAccountResponse())
    }


    put("/accounts/me/username")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val request = call.receive<UsernameUpdateRequest>()

        val result = self_account_service.updateUsername(account_id, request.new_username, request.current_password)

        call.respond(result.toAccountResponse())
    }


    put("/accounts/me/password")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val request = call.receive<PasswordUpdateRequest>()

        val result = self_account_service.updatePassword(account_id, request.current_password, request.new_password)

        call.respond(result.toPasswordUpdateResponse())
    }


    requireRole(AccountRole.ADMIN)
    {
        post("/accounts/me/demote")
        {
            val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")

            val result = self_account_service.demoteAccount(account_id)

            call.respond(result.toAccountResponse())
        }
    }
}



/**
 *  The `/accounts/me` routes an account with a temporary password can still use: reading itself and replacing the
 *  temporary password.
 */
fun Route.selfSessionRoutes(
    self_account_service: SelfAccountService
)
{
    get("/accounts/me")
    {
        val account_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")

        val result = self_account_service.findById(account_id)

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
