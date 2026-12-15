package dev.jovanni0.sanctum.server.account.self

import dev.jovanni0.sanctum.server.TestApi
import dev.jovanni0.sanctum.server.TestApi.Companion.PASSWORD
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.accountBody
import dev.jovanni0.sanctum.server.bearer
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.errorCode
import dev.jovanni0.sanctum.server.json
import dev.jovanni0.sanctum.server.jsonBody
import dev.jovanni0.sanctum.server.login
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.patch
import io.ktor.client.request.post
import io.ktor.client.request.put
import io.ktor.http.HttpStatusCode
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.Nested
import org.testcontainers.junit.jupiter.Testcontainers
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue



/**
 *  The contract of the `/accounts/me` routes, as `API.md` describes it, and what each call changes.
 *  The last-admin rules need a database with a single admin, so they are in `SelfAccountServiceTests`.
 */
@Testcontainers
class SelfAccountRoutesTests
{
    companion object
    {
        private val api = TestApi("self_account_routes_tests")



        @BeforeAll
        @JvmStatic
        fun setUpAll()
        {
            api.start()
        }


        @AfterAll
        @JvmStatic
        fun tearDownAll()
        {
            api.close()
        }
    }



    @Nested
    inner class Read
    {
        @Test
        fun `an account reads its own details`() = api.withApi()
        {
            val account = api.createAccount("read_me")

            val response = client.get("/accounts/me") { bearer(account.token) }

            assertEquals(HttpStatusCode.OK, response.status)

            val body = response.accountBody()

            assertEquals(account.id, body.id)
            assertEquals("read_me", body.username)
            assertFalse(body.must_change_password)
        }
    }



    @Nested
    inner class Delete
    {
        @Test
        fun `deleting the own account removes it, its schema and its sessions`() = api.withApi()
        {
            val account = api.createAccount("delete_me_ok")

            val response = client.delete("/accounts/me")
            {
                bearer(account.token)
                json("""{ "password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.NoContent, response.status)
            assertNull(api.findAccount(account.id))
            assertFalse(api.schemaExists(account.id))
            assertEquals(HttpStatusCode.Unauthorized, client.get("/accounts/me") { bearer(account.token) }.status)
        }


        @Test
        fun `a wrong password deletes nothing and keeps the session`() = api.withApi()
        {
            val account = api.createAccount("delete_me_wrong")

            val response = client.delete("/accounts/me")
            {
                bearer(account.token)
                json("""{ "password": "not_the_password" }""")
            }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.PASSWORD_INCORRECT, response.errorCode())
            assertNotNull(api.findAccount(account.id))
            assertTrue(api.schemaExists(account.id))
            assertEquals(HttpStatusCode.OK, client.get("/accounts/me") { bearer(account.token) }.status)
        }
    }



    @Nested
    inner class DisplayNameChange
    {
        @Test
        fun `a new display name is stored normalized`() = api.withApi()
        {
            val account = api.createAccount("display_ok")

            val response = client.patch("/accounts/me/display-name")
            {
                bearer(account.token)
                json("""{ "display_name": "  Jane   Doe  " }""")
            }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals("Jane Doe", response.accountBody().display_name)
            assertEquals("Jane Doe", api.findAccount(account.id)!!.display_name)
        }


        @Test
        fun `an invalid display name changes nothing`() = api.withApi()
        {
            val account = api.createAccount("display_invalid")

            val response = client.patch("/accounts/me/display-name")
            {
                bearer(account.token)
                json("""{ "display_name": "   " }""")
            }

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.DISPLAY_NAME_INVALID, response.errorCode())
            assertEquals("display_invalid", api.findAccount(account.id)!!.display_name)
        }
    }



    @Nested
    inner class UsernameChange
    {
        @Test
        fun `a new username is stored and used to sign in`() = api.withApi()
        {
            val account = api.createAccount("rename_old")

            val response = client.put("/accounts/me/username")
            {
                bearer(account.token)
                json("""{ "new_username": "rename_new", "password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals("rename_new", response.accountBody().username)
            assertEquals(HttpStatusCode.OK, client.login("rename_new", PASSWORD).status)
            assertEquals(HttpStatusCode.Unauthorized, client.login("rename_old", PASSWORD).status)
        }


        @Test
        fun `renaming to the current username is not an error`() = api.withApi()
        {
            val account = api.createAccount("rename_same")

            val response = client.put("/accounts/me/username")
            {
                bearer(account.token)
                json("""{ "new_username": "rename_same", "password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals("rename_same", response.accountBody().username)
        }


        @Test
        fun `a username another account has is refused`() = api.withApi()
        {
            api.createAccount("rename_taken")
            val account = api.createAccount("rename_taker")

            val response = client.put("/accounts/me/username")
            {
                bearer(account.token)
                json("""{ "new_username": "rename_taken", "password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.Conflict, response.status)
            assertEquals(ErrorCode.USERNAME_TAKEN, response.errorCode())
            assertEquals("rename_taker", api.findAccount(account.id)!!.username)
        }


        @Test
        fun `an invalid username is refused`() = api.withApi()
        {
            val account = api.createAccount("rename_invalid")

            val response = client.put("/accounts/me/username")
            {
                bearer(account.token)
                json("""{ "new_username": "Not Valid", "password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.USERNAME_INVALID, response.errorCode())
        }


        @Test
        fun `a wrong password changes nothing`() = api.withApi()
        {
            val account = api.createAccount("rename_wrong")

            val response = client.put("/accounts/me/username")
            {
                bearer(account.token)
                json("""{ "new_username": "rename_wrong_new", "password": "not_the_password" }""")
            }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.PASSWORD_INCORRECT, response.errorCode())
            assertEquals("rename_wrong", api.findAccount(account.id)!!.username)
        }
    }



    @Nested
    inner class PasswordChange
    {
        @Test
        fun `a password change signs out every session and returns a token that works`() = api.withApi()
        {
            val account = api.createAccount("password_ok")

            val response = client.put("/accounts/me/password")
            {
                bearer(account.token)
                json("""{ "current_password": "$PASSWORD", "new_password": "new_password456" }""")
            }

            assertEquals(HttpStatusCode.OK, response.status)

            val new_token = response.jsonBody<PasswordUpdateResponse>().token

            assertEquals(HttpStatusCode.OK, client.get("/accounts/me") { bearer(new_token) }.status)
            assertEquals(HttpStatusCode.Unauthorized, client.get("/accounts/me") { bearer(account.token) }.status)
            assertEquals(HttpStatusCode.OK, client.login("password_ok", "new_password456").status)
            assertEquals(HttpStatusCode.Unauthorized, client.login("password_ok", PASSWORD).status)
        }


        @Test
        fun `a wrong current password changes nothing and keeps the session`() = api.withApi()
        {
            val account = api.createAccount("password_wrong")

            val response = client.put("/accounts/me/password")
            {
                bearer(account.token)
                json("""{ "current_password": "not_the_password", "new_password": "new_password456" }""")
            }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.PASSWORD_INCORRECT, response.errorCode())
            assertEquals(HttpStatusCode.OK, client.get("/accounts/me") { bearer(account.token) }.status)
        }


        @Test
        fun `the new password can't be the current one`() = api.withApi()
        {
            val account = api.createAccount("password_same")

            val response = client.put("/accounts/me/password")
            {
                bearer(account.token)
                json("""{ "current_password": "$PASSWORD", "new_password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.PASSWORD_INVALID, response.errorCode())
        }


        @Test
        fun `a new password shorter than the minimum is refused`() = api.withApi()
        {
            val account = api.createAccount("password_short")

            val response = client.put("/accounts/me/password")
            {
                bearer(account.token)
                json("""{ "current_password": "$PASSWORD", "new_password": "short" }""")
            }

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.PASSWORD_INVALID, response.errorCode())
        }
    }



    @Nested
    inner class Demote
    {
        @Test
        fun `an admin that demotes itself loses admin access on its next request`() = api.withApi()
        {
            api.createAccount("demote_me_other", AccountRole.ADMIN)
            val admin = api.createAccount("demote_me_ok", AccountRole.ADMIN)

            val response = client.post("/accounts/me/demote") { bearer(admin.token) }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals(AccountRole.USER, response.accountBody().role)

            val invites_response = client.get("/invites") { bearer(admin.token) }

            assertEquals(HttpStatusCode.Forbidden, invites_response.status)
            assertEquals(ErrorCode.FORBIDDEN, invites_response.errorCode())
        }


        @Test
        fun `a user can't demote itself`() = api.withApi()
        {
            val user = api.createAccount("demote_me_user")

            val response = client.post("/accounts/me/demote") { bearer(user.token) }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.FORBIDDEN, response.errorCode())
        }
    }
}
