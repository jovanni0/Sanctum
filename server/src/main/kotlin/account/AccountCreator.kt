package dev.jovanni0.sanctum.server.account

import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.sharedTransaction
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.withContext
import org.jetbrains.exposed.v1.core.Transaction
import java.time.Clock
import java.time.Instant
import kotlin.uuid.Uuid



/**
 *  Creates accounts together with their schema. Used by signup and the admin seed, never by a signed-in account.
 */
class AccountCreator(
    private val account_repo: AccountRepository,
    private val schema_ops:   SchemaOps,
    private val clock:        Clock,
) {
    /**
     *  Creates the account and its schema. `inside_transaction` runs in the same transaction as the insert, so work
     *  that must happen together with the account (like claiming an invite) is undone if either one fails.
     */
    suspend fun createAccount(
        username: Username,
        display_name: DisplayName,
        password: String,
        role: AccountRole,
        status: AccountStatus,
        inside_transaction: Transaction.(account_id: Uuid) -> Unit = {},
    ): AccountRow
    {
        val id = Uuid.random()
        val pw_hash = withContext(Dispatchers.Default)
        {
            PasswordHasher.hash(password)
        }

        // the schema is created and migrated outside the transaction below, so a failure there has to drop it by hand
        schema_ops.createTenantSchema(id)

        try
        {
            return sharedTransaction()
            {
                val account = account_repo.insert(
                    id,
                    username,
                    display_name,
                    pw_hash,
                    role,
                    status,
                    false,
                    Instant.now(clock)
                )

                inside_transaction(id)

                account
            }
        }
        catch (exception: Exception)
        {
            // the cleanup must run even when the failure is the request being cancelled
            withContext(NonCancellable)
            {
                schema_ops.dropTenantSchema(id)

                throw exception
            }
        }
    }
}
