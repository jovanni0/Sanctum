package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.database.sharedTransaction
import io.ktor.server.application.Application
import io.ktor.server.application.log
import kotlinx.coroutines.runBlocking



/**
 *  Creates the `admin` account when the server has no admin, so a fresh server can be set up.
 *  Once any admin exists it does nothing: `SEED_ADMIN_PASSWORD` only matters on the first start.
 */
fun Application.seedAdminAccount(
    password:        String,
    account_repo:    AccountRepository,
    account_creator: AccountCreator,
)
{
    val admin_username     = Username.parseOrNull("admin")            ?: error("seed username is invalid")
    val admin_display_name = DisplayName.parseOrNull("Administrator") ?: error("seed display name is invalid")

    runBlocking()
    {
        val has_admin = sharedTransaction { account_repo.hasAdmin() }

        if (has_admin)
        {
            return@runBlocking
        }

        val is_name_taken = sharedTransaction { account_repo.hasAccountWithUsername(admin_username) }

        check(!is_name_taken) { "cannot seed admin: username '${admin_username.value}' is taken by a non-admin account" }

        account_creator.createAccount(admin_username, admin_display_name, password, AccountRole.ADMIN, AccountStatus.ACTIVE)

        log.warn("no admin account found, created 'admin' from SEED_ADMIN_PASSWORD")
    }
}
