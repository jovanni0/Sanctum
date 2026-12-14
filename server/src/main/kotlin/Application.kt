package dev.jovanni0.sanctum.server

import dev.jovanni0.sanctum.server.account.AccountRepository
import dev.jovanni0.sanctum.server.account.SelfAccountService
import dev.jovanni0.sanctum.server.account.AdminAccountService
import dev.jovanni0.sanctum.server.account.seedAdminAccount
import dev.jovanni0.sanctum.server.authentication.AuthenticationService
import dev.jovanni0.sanctum.server.authentication.JwtService
import dev.jovanni0.sanctum.server.authentication.configureAuthentication
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.configureDatabase
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.http.configureCors
import dev.jovanni0.sanctum.server.error.configureStatusPages
import dev.jovanni0.sanctum.server.invite.InviteRepository
import dev.jovanni0.sanctum.server.invite.InviteService
import dev.jovanni0.sanctum.server.serialization.configureSerialization
import io.ktor.server.application.Application
import io.ktor.server.routing.routing
import java.time.Clock
import java.time.ZoneOffset



fun Application.module(config: ServerConfig)
{
    val migration_location = "classpath:db/migration/tenant"

    configureSerialization()
    configureStatusPages()
    configureCors()

    val data_source = configureDatabase(config)

    val clock           = Clock.system(ZoneOffset.UTC)
    val account_repo    = AccountRepository()
    val invite_repo     = InviteRepository()

    val jwt_service           = JwtService(config.auth)
    val schema_ops            = SchemaOps(data_source, migration_location)
    val self_account_service  = SelfAccountService(account_repo, schema_ops, clock, jwt_service)
    val admin_account_service = AdminAccountService(account_repo, schema_ops, clock)
    val auth_service          = AuthenticationService(account_repo, invite_repo, jwt_service, self_account_service, clock)
    val invite_service        = InviteService(clock, invite_repo)

    seedAdminAccount(config.seed_admin_password, account_repo, self_account_service)
    configureAuthentication(config.auth.realm, jwt_service) { id -> sharedTransaction { account_repo.findTokenInfo(id) } }

    routing {
        apiRoutes(
            config.server_name,
            auth_service,
            self_account_service,
            admin_account_service,
            invite_service
        )
    }
}
