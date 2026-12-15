package dev.jovanni0.sanctum.server.account

import com.password4j.Argon2Function
import com.password4j.Password
import com.password4j.types.Argon2
import dev.jovanni0.sanctum.server.authentication.AuthenticationService.Companion.MAX_PASSWORD_LENGTH
import dev.jovanni0.sanctum.server.authentication.PasswordHasher
import dev.jovanni0.sanctum.server.authentication.PasswordState
import dev.jovanni0.sanctum.server.error.PasswordIncorrectException
import kotlinx.coroutines.runBlocking
import java.time.Instant
import kotlin.test.Test
import kotlin.test.assertFailsWith
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.uuid.Uuid



class PasswordConfirmationTests
{
    companion object
    {
        private const val PASSWORD = "password123"



        private fun accountWithHash(password_hash: String): AccountRow
        {
            return AccountRow(
                id                   = Uuid.random(),
                username             = "confirm",
                display_name         = "Confirm",
                password_hash        = password_hash,
                password_changed_at  = Instant.EPOCH,
                role                 = AccountRole.USER,
                token_version        = 1,
                created_at           = Instant.EPOCH,
                status               = AccountStatus.ACTIVE,
                must_change_password = false,
            )
        }
    }



    @Test
    fun `the right password is accepted and needs no new hash`()
    {
        runBlocking {
            val account = accountWithHash(PasswordHasher.hash(PASSWORD))

            assertNull(account.confirmPassword(PASSWORD))
        }
    }


    @Test
    fun `the right password with an outdated hash returns an upgraded hash`()
    {
        runBlocking {
            val outdated_hash = Password
                .hash(PASSWORD)
                .addRandomSalt(16)
                .with(Argon2Function.getInstance(100, 1, 1, 10, Argon2.ID, 19))
                .result

            val new_hash = assertNotNull(accountWithHash(outdated_hash).confirmPassword(PASSWORD))

            assertIs<PasswordState.Accepted>(PasswordHasher.checkHash(PASSWORD, new_hash))
        }
    }


    @Test
    fun `a wrong password is refused`()
    {
        runBlocking {
            val account = accountWithHash(PasswordHasher.hash(PASSWORD))

            assertFailsWith<PasswordIncorrectException> { account.confirmPassword("not_the_password") }
        }
    }


    // a password this long can't have been set, so it is refused before spending time hashing it
    @Test
    fun `a password over the maximum length is refused, even when it matches`()
    {
        runBlocking {
            val too_long = "a".repeat(MAX_PASSWORD_LENGTH + 1)
            val account  = accountWithHash(PasswordHasher.hash(too_long))

            assertFailsWith<PasswordIncorrectException> { account.confirmPassword(too_long) }
        }
    }
}
