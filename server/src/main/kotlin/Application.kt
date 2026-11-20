package dev.jovanni0.sanctum.server

import dev.jovanni0.sanctum.server.account.AccountRepository
import dev.jovanni0.sanctum.server.authentication.JwtServices
import dev.jovanni0.sanctum.server.authentication.configureAuth
import dev.jovanni0.sanctum.server.database.configureDatabase
import dev.jovanni0.sanctum.server.http.configureCors
import dev.jovanni0.sanctum.server.http.configureStatusPages
import dev.jovanni0.sanctum.server.serialization.configureSerializer
import dev.jovanni0.sanctum.server.status.statusRoutes
import io.ktor.server.application.Application
import io.ktor.server.routing.routing



fun Application.module(config: ServerConfig)
{
    configureSerializer()
    configureStatusPages()
    configureCors()

    configureDatabase(config)

    val jwt_services = JwtServices(config.auth)
    val account_repo = AccountRepository()

    configureAuth(config.auth.realm, jwt_services, account_repo::findTokenVersion)

    routing {
        statusRoutes(config.server_name)
    }
}
