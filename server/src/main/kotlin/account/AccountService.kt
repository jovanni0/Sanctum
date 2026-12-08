package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.authentication.PasswordState
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.UniqueViolation
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.DisplayNameInvalidException
import dev.jovanni0.sanctum.server.error.PasswordIncorrectException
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



class AccountService(
    private val account_repo: AccountRepository,
    private val schema_ops:   SchemaOps,
    private val clock:        Clock,
)
{
    /**
     *  Create user account and it's associated schema.
     */
    suspend fun createAccount(
        username:           Username,
        display_name:       DisplayName,
        password:           String,
        role:               AccountRole,
        inside_transaction: Transaction.(account_id: Uuid) -> Unit = {},
    ): AccountRow
    {
        val id         = Uuid.random()
        val pw_hash    = withContext(Dispatchers.Default) { PasswordHasher.hash(password) }

        schema_ops.createTenantSchema(id)

        try
        {
            return sharedTransaction()
            {
                val account = account_repo.insert(id, username, display_name, pw_hash, role, Instant.now(clock))
                inside_transaction(id)

                account
            }
        }
        catch (exception: Exception)
        {
            withContext(NonCancellable)
            {
                schema_ops.dropTenantSchema(id)

                throw exception
            }
        }
    }


    /**
     *  Changes the account's display name and returns the updated account.
     *  If the account is not found, throws `UnauthorizedException`.
     */
    suspend fun updateDisplayName(account_id: Uuid, new_name: String): AccountRow
    {
        val display_name = DisplayName.parseOrNull(new_name) ?: throw DisplayNameInvalidException()

        return sharedTransaction()
        {
            account_repo.update(account_id, display_name = FieldUpdate.Replace(display_name))
        }
            // the token was valid, but the account was deleted since: the session is over
            ?: throw UnauthorizedException()
    }


    /**
     *  Updates the username.
     *  If the new username is invalid throws `UsernameInvalidException`.
     *  If the account is not found throws `UnauthorizedException`.
     *  If the password does not match throws `PasswordIncorrectException`.
     *  If the username is taken throws `UsernameTakenException`.
     */
    suspend fun updateUsername(account_id: Uuid, new_name: String, current_password: String): AccountRow
    {
        val new_username = Username.parseOrNull(new_name) ?: throw UsernameInvalidException()

        val account = sharedTransaction { account_repo.findById(account_id) } ?: throw UnauthorizedException()

        val password_state = withContext(Dispatchers.Default)
        {
            PasswordHasher.checkHash(current_password, account.password_hash)
        }

        if (password_state is PasswordState.Rejected)
        {
            throw PasswordIncorrectException()
        }

        if (new_username.value == account.username)
        {
            return account
        }

        if (sharedTransaction { account_repo.hasAccountWithUsername(new_username) })
        {
            throw UsernameTakenException(new_username.value)
        }

        val rehashed = (password_state as? PasswordState.AcceptedAndUpdated)?.new_hash

        return try
        {
            sharedTransaction()
            {
                account_repo.update(
                    account_id,
                    username      = FieldUpdate.Replace(new_username),
                    password_hash = if (rehashed != null) FieldUpdate.Replace(rehashed) else FieldUpdate.Keep,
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
     *  Find information about an account.
     */
    suspend fun findById(account_id: Uuid): AccountRow?
    {
        return sharedTransaction()
        {
            account_repo.findById(account_id)
        }
    }
}
