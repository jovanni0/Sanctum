package dev.jovanni0.sanctum.server

import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.admin.AdminAccountService
import dev.jovanni0.sanctum.server.account.self.SelfAccountService
import dev.jovanni0.sanctum.server.account.admin.adminAccountRoutes
import dev.jovanni0.sanctum.server.account.self.selfAccountRoutes
import dev.jovanni0.sanctum.server.account.self.selfSessionRoutes
import dev.jovanni0.sanctum.server.authentication.AuthenticationService
import dev.jovanni0.sanctum.server.authentication.JWT_NAME
import dev.jovanni0.sanctum.server.authentication.authenticationRoutes
import dev.jovanni0.sanctum.server.authorization.requirePermanentPassword
import dev.jovanni0.sanctum.server.authorization.requireRole
import dev.jovanni0.sanctum.server.authorization.requireStatus
import dev.jovanni0.sanctum.server.invite.InviteService
import dev.jovanni0.sanctum.server.invite.inviteRoutes
import dev.jovanni0.sanctum.server.status.statusRoutes
import io.ktor.server.auth.authenticate
import io.ktor.server.routing.Route



/**
 *  Every route of the API, and the plugins that guard each group.
 *  Kept apart from `module` so tests can check the real tree.
 */
fun Route.apiRoutes(
    server_name:           String,
    auth_service:          AuthenticationService,
    self_account_service:  SelfAccountService,
    admin_account_service: AdminAccountService,
    invite_service:        InviteService,
)
{
    statusRoutes(server_name)
    authenticationRoutes(auth_service)

    authenticate(JWT_NAME)
    {
        requireStatus(AccountStatus.ACTIVE)
        {
            // the only routes an account with a temporary password can use
            selfSessionRoutes(self_account_service)

            requirePermanentPassword()
            {
                selfAccountRoutes(self_account_service)

                requireRole(AccountRole.ADMIN)
                {
                    inviteRoutes(invite_service)
                    adminAccountRoutes(admin_account_service)
                }
            }
        }
    }
}
