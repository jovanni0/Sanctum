package dev.jovanni0.sanctum.server.authentication

import dev.jovanni0.sanctum.server.account.AccountCreator
import dev.jovanni0.sanctum.server.account.AccountRepository
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.self.SelfAccountService
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.DisplayName
import dev.jovanni0.sanctum.server.account.Username
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.AccountSuspendedException
import dev.jovanni0.sanctum.server.error.CredentialsInvalidException
import dev.jovanni0.sanctum.server.error.DisplayNameInvalidException
import dev.jovanni0.sanctum.server.error.InviteInvalidException
import dev.jovanni0.sanctum.server.error.PasswordInvalidException
import dev.jovanni0.sanctum.server.error.TemporaryPasswordExpiredException
import dev.jovanni0.sanctum.server.error.UsernameInvalidException
import dev.jovanni0.sanctum.server.error.UsernameTakenException
import dev.jovanni0.sanctum.server.invite.InviteCode
import dev.jovanni0.sanctum.server.invite.InviteRepository
import dev.jovanni0.sanctum.server.serialization.FieldUpdate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.jetbrains.exposed.v1.exceptions.ExposedSQLException
import org.postgresql.util.PSQLException
import java.time.Clock
import java.time.Instant



class AuthenticationService(
    private val account_repo:    AccountRepository,
    private val invite_repo:     InviteRepository,
    private val jwt_service:     JwtService,
    private val account_creator: AccountCreator,
    private val clock:           Clock,
)
{
    companion object
    {
        const val MIN_PASSWORD_LENGTH = 8
        const val MAX_PASSWORD_LENGTH = 128

        private const val UNIQUE_VIOLATION           = "23505"
        private const val USERNAME_UNIQUE_CONSTRAINT = "account_username_unique"
    }



    /**
     *  Checks the credentials and returns a new token.
     */
    suspend fun login(username: String, password: String): String
    {
        // too long to be a real password: refuse before spending time hashing it
        if (password.length > MAX_PASSWORD_LENGTH)
        {
            throw CredentialsInvalidException()
        }

        // usernames are stored lowercase; login accepts any case
        val username_p = Username.parseOrNull(username.lowercase())
        val account = username_p?.let {
            sharedTransaction { account_repo.findByUsername(username_p) }
        }

        if (account == null)
        {
            // take as long as a real check, so the response time doesn't reveal which usernames exist
            withContext(Dispatchers.Default) { PasswordHasher.checkDummy(password) }
            throw CredentialsInvalidException()
        }

        val password_state = withContext(Dispatchers.Default)
        {
            PasswordHasher.checkHash(password, account.password_hash)
        }

        when (password_state)
        {
            is PasswordState.Accepted           -> Unit
            is PasswordState.AcceptedAndUpdated -> sharedTransaction { account_repo.update(account.id, password_hash = FieldUpdate.Replace(password_state.new_hash)) }
            is PasswordState.Rejected           -> throw CredentialsInvalidException()
        }

        // checked after the password, so a wrong password never reveals the account's state
        if (account.status == AccountStatus.SUSPENDED)
        {
            throw AccountSuspendedException()
        }

        if (account.isTemporaryPasswordExpired(Instant.now(clock)))
        {
            throw TemporaryPasswordExpiredException()
        }

        return jwt_service.createToken(account.id, account.token_version)
    }


    /**
     *  Creates an account from an invite and returns a token for it. The checks before creating give clear errors;
     *  the invite claim and the unique username are enforced again inside the transaction, for signups that race.
     */
    suspend fun signup(invite: String, username: String, display_name: String, password: String): String
    {
        val invite_code    = InviteCode.parseOrNull(invite)         ?: throw InviteInvalidException()
        val username_p     = Username.parseOrNull(username)         ?: throw UsernameInvalidException()
        val display_name_p = DisplayName.parseOrNull(display_name)  ?: throw DisplayNameInvalidException()
        val now            = Instant.now(clock)

        if (password.length !in MIN_PASSWORD_LENGTH..MAX_PASSWORD_LENGTH)
        {
            throw PasswordInvalidException()
        }

        if (!sharedTransaction { invite_repo.isClaimable(invite_code, now) })
        {
            throw InviteInvalidException()
        }

        if (sharedTransaction { account_repo.hasAccountWithUsername(username_p) })
        {
            throw UsernameTakenException(username_p.value)
        }

        val account = try
        {
            account_creator.createAccount(username_p, display_name_p, password, AccountRole.USER, AccountStatus.ACTIVE)
            { account_id ->

                if (!invite_repo.claim(invite_code, account_id, now))
                {
                    throw InviteInvalidException()
                }
            }
        }
        catch (exception: ExposedSQLException)
        {
            val constraint = (exception.cause as? PSQLException)?.serverErrorMessage?.constraint

            if (exception.sqlState == UNIQUE_VIOLATION && constraint == USERNAME_UNIQUE_CONSTRAINT)
            {
                throw UsernameTakenException(username_p.value)
            }

            throw exception
        }

        return jwt_service.createToken(account.id, account.token_version)
    }
}
