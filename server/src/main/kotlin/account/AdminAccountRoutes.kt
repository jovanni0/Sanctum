package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.http.getUuidOrThrow
import io.ktor.server.auth.principal
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get
import io.ktor.server.routing.post



fun Route.adminAccountRoutes(
    admin_account_service: AdminAccountService,
)
{
    post("/accounts/{id}/reset-password")
    {
        val caller_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val target_id = call.parameters.getUuidOrThrow("id")

        val response = admin_account_service.resetPassword(caller_id, target_id)

        call.respond(response.toPasswordResetResponse())
    }


    get("/accounts")
    {
        val result = admin_account_service.getAllAccounts()

        call.respond(result.map { row -> row.toAccountResponse() })
    }
}
