package dev.jovanni0.sanctum.server.account

import java.time.Duration
import java.time.Instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.uuid.Uuid



class TemporaryPasswordExpiryTests
{
    companion object
    {
        private val CHANGED_AT = Instant.parse("2026-01-01T00:00:00Z")
        private val EXPIRES_AT = CHANGED_AT.plus(AccountRow.TEMPORARY_PASSWORD_LIFETIME)
        private val ONE_SECOND = Duration.ofSeconds(1)



        /**
         *  An account whose password was set at `CHANGED_AT`. Only the password fields matter here.
         */
        private fun account(must_change_password: Boolean): AccountRow
        {
            return AccountRow(
                id                   = Uuid.random(),
                username             = "reader",
                display_name         = "Reader",
                password_hash        = "hash",
                password_changed_at  = CHANGED_AT,
                role                 = AccountRole.USER,
                token_version        = 1,
                created_at           = CHANGED_AT,
                status               = AccountStatus.ACTIVE,
                must_change_password = must_change_password,
            )
        }
    }



    @Test
    fun `the temporary password lifetime is 48 hours`()
    {
        assertEquals(Duration.ofHours(48), AccountRow.TEMPORARY_PASSWORD_LIFETIME)
    }


    @Test
    fun `a temporary password expires one lifetime after it was set`()
    {
        assertEquals(EXPIRES_AT, account(must_change_password = true).temporaryPasswordExpiresAt())
    }


    @Test
    fun `a permanent password has no expiry`()
    {
        assertNull(account(must_change_password = false).temporaryPasswordExpiresAt())
    }


    @Test
    fun `a temporary password is valid just before it expires`()
    {
        assertFalse(account(must_change_password = true).isTemporaryPasswordExpired(EXPIRES_AT.minus(ONE_SECOND)))
    }


    @Test
    fun `a temporary password is still valid at the exact expiry instant`()
    {
        assertFalse(account(must_change_password = true).isTemporaryPasswordExpired(EXPIRES_AT))
    }


    @Test
    fun `a temporary password is expired just after it expires`()
    {
        assertTrue(account(must_change_password = true).isTemporaryPasswordExpired(EXPIRES_AT.plus(ONE_SECOND)))
    }


    @Test
    fun `a permanent password never expires, however old it is`()
    {
        val years_later = CHANGED_AT.plus(Duration.ofDays(3650))

        assertFalse(account(must_change_password = false).isTemporaryPasswordExpired(years_later))
    }
}
