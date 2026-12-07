package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.DisplayNameInvalidException
import dev.jovanni0.sanctum.server.error.UnauthorizedException
import dev.jovanni0.sanctum.server.serialization.FieldUpdate
import io.ktor.server.plugins.NotFoundException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.withContext
import org.jetbrains.exposed.v1.core.Transaction
import java.time.Clock
import java.time.Instant
import javax.security.auth.login.AccountNotFoundException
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
