package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.authentication.AuthenticationService
import dev.jovanni0.sanctum.server.authentication.AuthenticationService.Companion.MAX_PASSWORD_LENGTH
import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.authentication.PasswordState
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.AccountNotFoundException
import dev.jovanni0.sanctum.server.error.CredentialsInvalidException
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



class AdminAccountService(
    private val account_repo: AccountRepository,
    private val clock:        Clock
)
{
    /**
     *  Resets the target account's password.
     *  If the caller and the target are the same, throws `SelfActionException`.
     *  If the target account is not found throws `AccountNotFoundException`.
     */
    suspend fun resetPassword(caller_id: Uuid, target_id: Uuid): PasswordResetInfo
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

        return PasswordResetInfo(
            temporary_password = new_password,
            expires_at         = updated.temporaryPasswordExpiresAt() ?: error("a reset account must have a temporary password"),
        )
    }


    /**
     *  Retrieves all accounts on the server.
     */
    suspend fun getAllAccounts(): List<AccountRow>
    {
        return sharedTransaction()
        {
            account_repo.findAll()
        }
    }


    /**
     *  Find information about an account.
     *  If the account is the caller it throws `SelfActionException`.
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
     *  Changes the role of the target user.
     *  If the account is the caller it throws `SelfActionException`.
     *  if the password does not match the caller's throws `PasswordIncorrectException`.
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

            if (password.length > MAX_PASSWORD_LENGTH)
            {
                throw CredentialsInvalidException()
            }

            val caller_account = sharedTransaction()
            {
                account_repo.findById(caller_id)
            }
                ?: throw UnauthorizedException()

            val password_state = withContext(Dispatchers.Default)
            {
                PasswordHasher.checkHash(password, caller_account.password_hash)
            }

            if (password_state is PasswordState.Rejected)
            {
                throw PasswordIncorrectException()
            }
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
     * Signs out a user across all devices.
     * If the account is the caller it throws `SelfActionException`.
     * If the account cannot be found throws `AccountNotFoundException`.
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
     *  Changes the status of the target user.
     *  If the account is the caller it throws `SelfActionException`.
     *  if the password does not match the caller's throws `PasswordIncorrectException`.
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
     *  Check if the caller and the target are the same account.
     *  If the account is the caller it throws `SelfActionException`.
     */
    private fun checkSelfAction(caller_id: Uuid, target_id: Uuid): Unit
    {
        if (caller_id == target_id)
        {
            throw SelfActionException()
        }
    }
}
