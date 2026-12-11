package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.AccountNotFoundException
import dev.jovanni0.sanctum.server.error.SelfActionException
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
}
