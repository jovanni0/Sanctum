package dev.jovanni0.sanctum.server

import dev.jovanni0.sanctum.server.account.AccountRepository
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountService
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.accountRoutes
import dev.jovanni0.sanctum.server.account.seedAdminAccount
import dev.jovanni0.sanctum.server.authentication.AuthenticationService
import dev.jovanni0.sanctum.server.authentication.JWT_NAME
import dev.jovanni0.sanctum.server.authentication.JwtService
import dev.jovanni0.sanctum.server.authentication.authenticationRoutes
import dev.jovanni0.sanctum.server.authentication.configureAuthentication
import dev.jovanni0.sanctum.server.authorization.requireRole
import dev.jovanni0.sanctum.server.authorization.requireStatus
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.configureDatabase
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.http.configureCors
import dev.jovanni0.sanctum.server.error.configureStatusPages
import dev.jovanni0.sanctum.server.invite.InviteRepository
import dev.jovanni0.sanctum.server.invite.InviteService
import dev.jovanni0.sanctum.server.invite.inviteRoutes
import dev.jovanni0.sanctum.server.serialization.configureSerialization
import dev.jovanni0.sanctum.server.status.statusRoutes
import io.ktor.server.application.Application
import io.ktor.server.auth.authenticate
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

    val jwt_service     = JwtService(config.auth)
    val schema_ops      = SchemaOps(data_source, migration_location)
    val account_service = AccountService(account_repo, schema_ops, clock, jwt_service)
    val auth_service    = AuthenticationService(account_repo, invite_repo, jwt_service, account_service, clock)
    val invite_service  = InviteService(clock, invite_repo)

    seedAdminAccount(config.seed_admin_password, account_repo, account_service)
    configureAuthentication(config.auth.realm, jwt_service) { id -> sharedTransaction { account_repo.findTokenInfo(id) } }

    routing {
        statusRoutes(config.server_name)
        authenticationRoutes(auth_service)

        authenticate(JWT_NAME)
        {
            requireStatus(AccountStatus.ACTIVE)
            {
                requireRole(AccountRole.ADMIN)
                {
                    inviteRoutes(invite_service)
                }

                accountRoutes(account_service)
            }
        }
    }
}
