package dev.jovanni0.sanctum.server.account.self

import dev.jovanni0.sanctum.server.account.AccountRepository
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountRow
import dev.jovanni0.sanctum.server.account.DisplayName
import dev.jovanni0.sanctum.server.account.Username
import dev.jovanni0.sanctum.server.account.confirmPassword
import dev.jovanni0.sanctum.server.authentication.AuthenticationService.Companion.MAX_PASSWORD_LENGTH
import dev.jovanni0.sanctum.server.authentication.AuthenticationService.Companion.MIN_PASSWORD_LENGTH
import dev.jovanni0.sanctum.server.authentication.JwtService
import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.authentication.PasswordState
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.UniqueViolation
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.AccountNotFoundException
import dev.jovanni0.sanctum.server.error.DisplayNameInvalidException
import dev.jovanni0.sanctum.server.error.LastAdminException
import dev.jovanni0.sanctum.server.error.PasswordChangeNotRequiredException
import dev.jovanni0.sanctum.server.error.PasswordIncorrectException
import dev.jovanni0.sanctum.server.error.PasswordInvalidException
import dev.jovanni0.sanctum.server.error.UnauthorizedException
import dev.jovanni0.sanctum.server.error.UsernameInvalidException
import dev.jovanni0.sanctum.server.error.UsernameTakenException
import dev.jovanni0.sanctum.server.serialization.FieldUpdate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.withContext
import org.jetbrains.exposed.v1.core.Transaction
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import java.time.Clock
import java.time.Instant
import kotlin.uuid.Uuid



/**
 *  What an account can do to itself. `account_id` always comes from the caller's token, so an account that can't be
 *  found was deleted after the token was checked: the session is over and the methods throw `UnauthorizedException`.
 */
class SelfAccountService(
    private val account_repo: AccountRepository,
    private val schema_ops:   SchemaOps,
    private val clock:        Clock,
    private val jwt_service:  JwtService,
)
{
    /**
     *  Changes the display name. It doesn't identify the account, so no password is needed.
     */
    suspend fun updateDisplayName(account_id: Uuid, new_name: String): AccountRow
    {
        val display_name = DisplayName.parseOrNull(new_name) ?: throw DisplayNameInvalidException()

        return sharedTransaction()
        {
            account_repo.update(account_id, display_name = FieldUpdate.Replace(display_name))
        }
            ?: throw UnauthorizedException()
    }


    /**
     *  Changes the username after confirming the password. Changing it to the current one is not an error.
     */
    suspend fun updateUsername(account_id: Uuid, new_name: String, current_password: String): AccountRow
    {
        val new_username = Username.parseOrNull(new_name) ?: throw UsernameInvalidException()

        val account = sharedTransaction()
        {
            account_repo.findById(account_id)
        }
            ?: throw UnauthorizedException()

        val new_hash = account.confirmPassword(current_password)

        if (new_username.value == account.username)
        {
            return account
        }

        if (sharedTransaction { account_repo.hasAccountWithUsername(new_username) })
        {
            throw UsernameTakenException(new_username.value)
        }

        return try
        {
            sharedTransaction()
            {
                account_repo.update(
                    account_id,
                    username      = FieldUpdate.Replace(new_username),
                    password_hash = if (new_hash != null) FieldUpdate.Replace(new_hash) else FieldUpdate.Keep,
                )
            }
                ?: throw UnauthorizedException()
        }
        catch (exception: ExposedSQLException)
        {
            // someone took the name between the check above and this update
            if (UniqueViolation.isOn(exception, "account_username_unique"))
            {
                throw UsernameTakenException(new_username.value)
            }

            throw exception
        }
    }


    /**
     *  Changes the password after confirming the current one. The new password has to be different.
     */
    suspend fun updatePassword(account_id: Uuid, current_password: String, new_password: String): PasswordChangedResult
    {
        if (new_password.length !in MIN_PASSWORD_LENGTH..MAX_PASSWORD_LENGTH)
        {
            throw PasswordInvalidException()
        }

        val account = sharedTransaction { account_repo.findById(account_id) } ?: throw UnauthorizedException()
        account.confirmPassword(current_password)

        if (new_password == current_password)
        {
            throw PasswordInvalidException()
        }

        return replacePassword(account, new_password)
    }


    /**
     *  Deletes the account and its schema after confirming the password. The last admin can't delete itself.
     */
    suspend fun deleteAccount(account_id: Uuid, current_password: String)
    {
        val account = sharedTransaction { account_repo.findById(account_id) } ?: throw UnauthorizedException()
        account.confirmPassword(current_password)

        sharedTransaction()
        {
            val admin_ids = account_repo.lockAdminIds()

            if (admin_ids == listOf(account_id))
            {
                throw LastAdminException(account_id)
            }

            account_repo.delete(account_id)
            schema_ops.dropTenantSchema(this, account_id)
        }
    }


    /**
     *  Demotes the account to USER, unless it is the last admin.
     */
    suspend fun demoteAccount(account_id: Uuid): AccountRow
    {
        return sharedTransaction()
        {
            val admin_ids = account_repo.lockAdminIds()

            if (admin_ids == listOf(account_id))
            {
                throw LastAdminException(account_id)
            }

            account_repo.update(account_id, role = FieldUpdate.Replace(AccountRole.USER))
                ?: throw UnauthorizedException()
        }
    }


    /**
     *  Replaces the temporary password from an admin reset with the user's own, which can't be the temporary one.
     *  The token is enough to prove who the caller is: the temporary password was already checked at login.
     */
    suspend fun completePasswordReset(account_id: Uuid, new_password: String): PasswordChangedResult
    {
        if (new_password.length !in MIN_PASSWORD_LENGTH..MAX_PASSWORD_LENGTH)
        {
            throw PasswordInvalidException()
        }

        val account = sharedTransaction { account_repo.findById(account_id) } ?: throw UnauthorizedException()

        if (!account.must_change_password)
        {
            throw PasswordChangeNotRequiredException()
        }

        val reuses_temporary = withContext(Dispatchers.Default)
        {
            PasswordHasher.checkHash(new_password, account.password_hash) !is PasswordState.Rejected
        }

        if (reuses_temporary)
        {
            throw PasswordInvalidException()
        }

        return replacePassword(account, new_password)
    }


    /**
     *  The caller's own account.
     */
    suspend fun findById(account_id: Uuid): AccountRow
    {
        return sharedTransaction()
        {
            account_repo.findById(account_id)
        }
            ?: throw AccountNotFoundException()
    }


    /**
     *  Stores the new password and clears the temporary-password flag. Bumping the token version signs out every
     *  device, so the result carries a new token for the caller.
     */
    private suspend fun replacePassword(account: AccountRow, new_password: String): PasswordChangedResult
    {
        val new_hash = withContext(Dispatchers.Default)
        {
            PasswordHasher.hash(new_password)
        }

        val updated = sharedTransaction()
        {
            account_repo.update(
                account.id,
                password_hash        = FieldUpdate.Replace(new_hash),
                password_changed_at  = FieldUpdate.Replace(Instant.now(clock)),
                token_version        = FieldUpdate.Replace(account.token_version + 1),
                must_change_password = FieldUpdate.Replace(false),
            )
        }
            ?: throw UnauthorizedException()

        return PasswordChangedResult(
            account = updated,
            token   = jwt_service.createToken(updated.id, updated.token_version)
        )
    }
}
