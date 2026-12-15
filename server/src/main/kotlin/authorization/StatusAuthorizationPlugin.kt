package dev.jovanni0.sanctum.server.authorization

import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.authentication.AccountPrincipal
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.error.ErrorResponse
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.createRouteScopedPlugin
import io.ktor.server.application.isHandled
import io.ktor.server.auth.AuthenticationChecked
import io.ktor.server.auth.principal
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.RouteSelector
import io.ktor.server.routing.RouteSelectorEvaluation
import io.ktor.server.routing.RoutingResolveContext



/**
 *  Holds the configuration data for the plugin.
 */
class StatusAuthorizationConfig
{
    lateinit var required_status: AccountStatus
}


/**
 *  Plugin that checks the principal's status matches the required status.
 */
val StatusAuthorization = createRouteScopedPlugin("StatusAuthorization", ::StatusAuthorizationConfig)
{
    val required_status = pluginConfig.required_status

    on(AuthenticationChecked)
    { call ->

        if (call.isHandled)
        {
            return@on
        }

        val principal = call.principal<AccountPrincipal>()

        // only possible when installed outside `authenticate`: a bad token was already answered by its challenge
        if (principal == null)
        {
            call.respond(HttpStatusCode.Unauthorized, ErrorResponse(ErrorCode.UNAUTHORIZED, "token missing or invalid"))
            return@on
        }

        if (principal.status != required_status)
        {
            call.respond(HttpStatusCode.Forbidden, ErrorResponse(ErrorCode.SUSPENDED, "this account has been suspended"))
        }
    }
}



/**
 *  Creates an invisible child route, installs the `StatusAuthorization` plugin on it, and lets you declare routes inside.
 */
fun Route.requireStatus(status: AccountStatus, build: Route.() -> Unit): Route
{
    val route = createChild(object : RouteSelector()
    {
        override suspend fun evaluate(context: RoutingResolveContext, segmentIndex: Int): RouteSelectorEvaluation
        {
            return RouteSelectorEvaluation.Transparent
        }

        override fun toString(): String = "(requireStatus $status)"
    })

    route.install(StatusAuthorization)
    {
        required_status = status
    }
    route.build()

    return route
}
