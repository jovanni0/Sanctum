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



class AccountCreator(
    private val account_repo: AccountRepository,
    private val schema_ops:   SchemaOps,
    private val clock:        Clock,
) {
    /**
     *  Create user account and it's associated schema.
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
            withContext(NonCancellable)
            {
                schema_ops.dropTenantSchema(id)

                throw exception
            }
        }
    }
}
