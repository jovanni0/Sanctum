package dev.jovanni0.sanctum.server.account.admin

import dev.jovanni0.sanctum.server.account.AccountDeleteRequest
import dev.jovanni0.sanctum.server.account.AccountRoleRequest
import dev.jovanni0.sanctum.server.account.toAccountResponse
import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.http.getUuidOrThrow
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.principal
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.delete
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.put



fun Route.adminAccountRoutes(
    admin_account_service: AdminAccountService,
)
{
    post("/accounts/{id}/reset-password")
    {
        val caller_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val target_id = call.parameters.getUuidOrThrow("id")

        val result = admin_account_service.resetPassword(caller_id, target_id)

        call.respond(result.toPasswordResetResponse())
    }


    get("/accounts")
    {
        val result = admin_account_service.getAllAccounts()

        call.respond(result.map { row -> row.toAccountResponse() })
    }


    get("/accounts/{id}")
    {
        val caller_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val target_id = call.parameters.getUuidOrThrow("id")

        val result = admin_account_service.findById(caller_id, target_id)

        call.respond(result.toAccountResponse())
    }


    put("/accounts/{id}/role")
    {
        val caller_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val target_id = call.parameters.getUuidOrThrow("id")
        val request   = call.receive<AccountRoleRequest>()

        val result = admin_account_service.updateRole(caller_id, target_id, request.new_role, request.password)

        call.respond(result.toAccountResponse())
    }


    post("/accounts/{id}/sign-out")
    {
        val caller_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val target_id = call.parameters.getUuidOrThrow("id")

        admin_account_service.signOut(caller_id, target_id)

        call.respond(HttpStatusCode.OK)
    }

    put("/accounts/{id}/status")
    {
        val caller_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val target_id = call.parameters.getUuidOrThrow("id")
        val request   = call.receive<AccountStatusRequest>()

        val result = admin_account_service.updateStatus(caller_id, target_id, request.new_status)

        call.respond(result.toAccountResponse())
    }

    delete("/accounts/{id}")
    {
        val caller_id = call.principal<AccountPrincipal>()?.account_id ?: error("authenticated route has no principal")
        val target_id = call.parameters.getUuidOrThrow("id")
        val request   = call.receive<AccountDeleteRequest>()

        admin_account_service.deleteAccount(caller_id, target_id, request.current_password)

        call.respond(HttpStatusCode.NoContent)
    }
}
