package dev.jovanni0.sanctum.server.account.admin

import dev.jovanni0.sanctum.server.account.AccountRepository
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountRow
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.confirmPassword
import dev.jovanni0.sanctum.server.authentication.AuthenticationService.Companion.MAX_PASSWORD_LENGTH
import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.authentication.PasswordState
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.AccountNotFoundException
import dev.jovanni0.sanctum.server.error.CredentialsInvalidException
import dev.jovanni0.sanctum.server.error.ForbiddenException
import dev.jovanni0.sanctum.server.error.LastAdminException
import dev.jovanni0.sanctum.server.error.PasswordIncorrectException
import dev.jovanni0.sanctum.server.error.PasswordRequiredException
import dev.jovanni0.sanctum.server.error.SelfActionException
import dev.jovanni0.sanctum.server.error.UnauthorizedException
import dev.jovanni0.sanctum.server.serialization.FieldUpdate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.time.Clock
import kotlin.uuid.Uuid



/**
 *  What an admin can do to other accounts. Every method refuses the caller's own account with `SelfActionException`:
 *  those actions go through `/accounts/me`, which has its own rules (like confirming the password).
 */
class AdminAccountService(
    private val account_repo: AccountRepository,
    private val schema_ops:   SchemaOps,
    private val clock:        Clock,
)
{
    /**
     *  Gives the target a temporary password and signs it out everywhere. The target has to sign in with it and
     *  replace it within `TEMPORARY_PASSWORD_LIFETIME`.
     */
    suspend fun resetPassword(caller_id: Uuid, target_id: Uuid): PasswordResetResult
    {
        if (caller_id == target_id)
        {
            throw SelfActionException()
        }

        val instant      = clock.instant()
        val new_password = TemporaryPassword.generate()
        val new_hash     = withContext(Dispatchers.Default)
        {
            PasswordHasher.hash(new_password)
        }

        val updated = sharedTransaction()
        {
            val account = account_repo.findById(target_id) ?: throw AccountNotFoundException()

            account_repo.update(
                target_id,
                password_hash        = FieldUpdate.Replace(new_hash),
                password_changed_at  = FieldUpdate.Replace(instant),
                token_version        = FieldUpdate.Replace(account.token_version + 1),
                must_change_password = FieldUpdate.Replace(true)
            )
                ?: throw AccountNotFoundException()
        }

        return PasswordResetResult(
            temporary_password = new_password,
            expires_at = updated.temporaryPasswordExpiresAt()
                ?: error("a reset account must have a temporary password"),
        )
    }


    /**
     *  All accounts, the caller's included.
     */
    suspend fun getAllAccounts(): List<AccountRow>
    {
        return sharedTransaction()
        {
            account_repo.findAll()
        }
    }


    /**
     *  Finds another account by id.
     */
    suspend fun findById(caller_id: Uuid, target_id: Uuid): AccountRow
    {
        this.checkSelfAction(caller_id, target_id)

        return sharedTransaction()
        {
            account_repo.findById(target_id)
        }
            ?: throw AccountNotFoundException()
    }


    /**
     *  Changes the target's role. Promoting needs the caller's password, since it hands out full control of the
     *  server; demoting refuses the last admin.
     */
    suspend fun updateRole(caller_id: Uuid, target_id: Uuid, new_role: AccountRole, password: String?): AccountRow
    {
        this.checkSelfAction(caller_id, target_id)

        if (new_role == AccountRole.ADMIN)
        {
            if (password == null)
            {
                throw PasswordRequiredException()
            }

            checkPasswordMatches(caller_id, password)
        }

        return sharedTransaction()
        {
            val admin_ids = account_repo.lockAdminIds()

            if (new_role != AccountRole.ADMIN && admin_ids == listOf(target_id))
            {
                throw LastAdminException(target_id)
            }

            account_repo.update(target_id, role = FieldUpdate.Replace(new_role))
                ?: throw AccountNotFoundException()
        }
    }


    /**
     *  Signs the target out on every device by invalidating its tokens.
     */
    suspend fun signOut(caller_id: Uuid, target_id: Uuid)
    {
        this.checkSelfAction(caller_id, target_id)

        sharedTransaction()
        {
            val account = account_repo.findById(target_id) ?: throw AccountNotFoundException()

            account_repo.update(
                target_id,
                token_version = FieldUpdate.Replace(account.token_version + 1)
            )
                ?: throw AccountNotFoundException()
        }
    }


    /**
     *  Suspends or reactivates the target. The last admin can't be suspended.
     */
    suspend fun updateStatus(caller_id: Uuid, target_id: Uuid, new_status: AccountStatus): AccountRow
    {
        this.checkSelfAction(caller_id, target_id)

        return sharedTransaction()
        {
            val admin_ids = account_repo.lockAdminIds()

            if (new_status != AccountStatus.ACTIVE && admin_ids == listOf(target_id))
            {
                throw LastAdminException(target_id)
            }

            account_repo.update(target_id, status = FieldUpdate.Replace(new_status))
                ?: throw AccountNotFoundException()
        }
    }


    /**
     *  Deletes the target account and its schema, after confirming the caller's password.
     */
    suspend fun deleteAccount(caller_id: Uuid, target_id: Uuid, password: String)
    {
        this.checkSelfAction(caller_id, target_id)
        this.checkPasswordMatches(caller_id, password)

        return sharedTransaction()
        {
            val admin_ids = account_repo.lockAdminIds()

            // the role plugin checked the caller's token, but the caller may have been demoted since
            if (!admin_ids.contains(caller_id))
            {
                throw ForbiddenException()
            }

            if (!account_repo.delete(target_id))
            {
                throw AccountNotFoundException()
            }

            schema_ops.dropTenantSchema(this, target_id)
        }
    }


    /**
     *  Refuses actions where the caller targets its own account.
     */
    private fun checkSelfAction(caller_id: Uuid, target_id: Uuid): Unit
    {
        if (caller_id == target_id)
        {
            throw SelfActionException()
        }
    }


    /**
     *  Confirms the caller's password. A caller that can't be found was deleted after its token was checked.
     */
    private suspend fun checkPasswordMatches(id: Uuid, password: String): Unit
    {
        val caller_account = sharedTransaction()
        {
            account_repo.findById(id)
        }
            ?: throw UnauthorizedException()

        caller_account.confirmPassword(password)
    }
}
