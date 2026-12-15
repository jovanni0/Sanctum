package dev.jovanni0.sanctum.server.account.admin

import dev.jovanni0.sanctum.server.TestApi
import dev.jovanni0.sanctum.server.TestApi.Companion.PASSWORD
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.AccountResponse
import dev.jovanni0.sanctum.server.accountBody
import dev.jovanni0.sanctum.server.bearer
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.errorCode
import dev.jovanni0.sanctum.server.json
import dev.jovanni0.sanctum.server.login
import dev.jovanni0.sanctum.server.jsonBody
import io.ktor.client.request.delete
import io.ktor.client.request.get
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
import kotlin.uuid.Uuid



/**
 *  The contract of the admin account routes, as `API.md` describes it, and what each call changes.
 */
@Testcontainers
class AdminAccountRoutesTests
{
    companion object
    {
        private val api = TestApi("admin_account_routes_tests")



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
    inner class Delete
    {
        @Test
        fun `deleting an account removes it, its schema and its sessions`() = api.withApi()
        {
            val admin  = api.createAccount("delete_ok_admin", AccountRole.ADMIN)
            val target = api.createAccount("delete_ok_target")

            val response = client.delete("/accounts/${target.id}")
            {
                bearer(admin.token)
                json("""{ "password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.NoContent, response.status)
            assertNull(api.findAccount(target.id))
            assertFalse(api.schemaExists(target.id))
            assertEquals(HttpStatusCode.Unauthorized, client.get("/accounts/me") { bearer(target.token) }.status)
        }


        @Test
        fun `a wrong password deletes nothing`() = api.withApi()
        {
            val admin  = api.createAccount("delete_wrong_admin", AccountRole.ADMIN)
            val target = api.createAccount("delete_wrong_target")

            val response = client.delete("/accounts/${target.id}")
            {
                bearer(admin.token)
                json("""{ "password": "not_the_password" }""")
            }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.PASSWORD_INCORRECT, response.errorCode())
            assertNotNull(api.findAccount(target.id))
            assertTrue(api.schemaExists(target.id))
        }


        @Test
        fun `an admin can't delete itself through this route`() = api.withApi()
        {
            val admin = api.createAccount("delete_self_admin", AccountRole.ADMIN)

            val response = client.delete("/accounts/${admin.id}")
            {
                bearer(admin.token)
                json("""{ "password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.Conflict, response.status)
            assertEquals(ErrorCode.SELF_ACTION, response.errorCode())
            assertNotNull(api.findAccount(admin.id))
        }


        @Test
        fun `deleting an unknown account gets ACCOUNT_NOT_FOUND`() = api.withApi()
        {
            val admin = api.createAccount("delete_unknown_admin", AccountRole.ADMIN)

            val response = client.delete("/accounts/${Uuid.random()}")
            {
                bearer(admin.token)
                json("""{ "password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.NotFound, response.status)
            assertEquals(ErrorCode.ACCOUNT_NOT_FOUND, response.errorCode())
        }
    }



    @Nested
    inner class Role
    {
        @Test
        fun `a promotion applies to the target's next request, without a new token`() = api.withApi()
        {
            val admin  = api.createAccount("promote_ok_admin", AccountRole.ADMIN)
            val target = api.createAccount("promote_ok_target")

            val response = client.put("/accounts/${target.id}/role")
            {
                bearer(admin.token)
                json("""{ "new_role": "ADMIN", "password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals(AccountRole.ADMIN, response.accountBody().role)
            assertEquals(HttpStatusCode.OK, client.get("/invites") { bearer(target.token) }.status)
        }


        @Test
        fun `promoting without the caller's password changes nothing`() = api.withApi()
        {
            val admin  = api.createAccount("promote_nopass_admin", AccountRole.ADMIN)
            val target = api.createAccount("promote_nopass_target")

            val response = client.put("/accounts/${target.id}/role")
            {
                bearer(admin.token)
                json("""{ "new_role": "ADMIN" }""")
            }

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.PASSWORD_REQUIRED, response.errorCode())
            assertEquals(AccountRole.USER, api.findAccount(target.id)!!.role)
        }


        @Test
        fun `promoting with a wrong password changes nothing`() = api.withApi()
        {
            val admin  = api.createAccount("promote_wrong_admin", AccountRole.ADMIN)
            val target = api.createAccount("promote_wrong_target")

            val response = client.put("/accounts/${target.id}/role")
            {
                bearer(admin.token)
                json("""{ "new_role": "ADMIN", "password": "not_the_password" }""")
            }

            assertEquals(HttpStatusCode.Forbidden, response.status)
            assertEquals(ErrorCode.PASSWORD_INCORRECT, response.errorCode())
            assertEquals(AccountRole.USER, api.findAccount(target.id)!!.role)
        }


        @Test
        fun `a demotion needs no password and applies to the target's next request`() = api.withApi()
        {
            val admin  = api.createAccount("demote_ok_admin", AccountRole.ADMIN)
            val target = api.createAccount("demote_ok_target", AccountRole.ADMIN)

            val response = client.put("/accounts/${target.id}/role")
            {
                bearer(admin.token)
                json("""{ "new_role": "USER" }""")
            }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals(AccountRole.USER, response.accountBody().role)

            val target_response = client.get("/invites") { bearer(target.token) }

            assertEquals(HttpStatusCode.Forbidden, target_response.status)
            assertEquals(ErrorCode.FORBIDDEN, target_response.errorCode())
        }


        @Test
        fun `an admin can't change its own role through this route`() = api.withApi()
        {
            val admin = api.createAccount("role_self_admin", AccountRole.ADMIN)

            val response = client.put("/accounts/${admin.id}/role")
            {
                bearer(admin.token)
                json("""{ "new_role": "USER" }""")
            }

            assertEquals(HttpStatusCode.Conflict, response.status)
            assertEquals(ErrorCode.SELF_ACTION, response.errorCode())
            assertEquals(AccountRole.ADMIN, api.findAccount(admin.id)!!.role)
        }


        @Test
        fun `changing the role of an unknown account gets ACCOUNT_NOT_FOUND`() = api.withApi()
        {
            val admin = api.createAccount("role_unknown_admin", AccountRole.ADMIN)

            val response = client.put("/accounts/${Uuid.random()}/role")
            {
                bearer(admin.token)
                json("""{ "new_role": "USER" }""")
            }

            assertEquals(HttpStatusCode.NotFound, response.status)
            assertEquals(ErrorCode.ACCOUNT_NOT_FOUND, response.errorCode())
        }
    }


    @Nested
    inner class Status
    {
        @Test
        fun `a suspension applies to the target's next request`() = api.withApi()
        {
            val admin  = api.createAccount("suspend_ok_admin", AccountRole.ADMIN)
            val target = api.createAccount("suspend_ok_target")

            val response = client.put("/accounts/${target.id}/status")
            {
                bearer(admin.token)
                json("""{ "new_status": "SUSPENDED" }""")
            }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals(AccountStatus.SUSPENDED, response.accountBody().status)

            val target_response = client.get("/accounts/me") { bearer(target.token) }

            assertEquals(HttpStatusCode.Forbidden, target_response.status)
            assertEquals(ErrorCode.SUSPENDED, target_response.errorCode())
        }


        @Test
        fun `a reactivated account can use its existing token again`() = api.withApi()
        {
            val admin  = api.createAccount("reactivate_ok_admin", AccountRole.ADMIN)
            val target = api.createAccount("reactivate_ok_target", status = AccountStatus.SUSPENDED)

            val response = client.put("/accounts/${target.id}/status")
            {
                bearer(admin.token)
                json("""{ "new_status": "ACTIVE" }""")
            }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals(HttpStatusCode.OK, client.get("/accounts/me") { bearer(target.token) }.status)
        }


        @Test
        fun `an admin can't change its own status through this route`() = api.withApi()
        {
            val admin = api.createAccount("status_self_admin", AccountRole.ADMIN)

            val response = client.put("/accounts/${admin.id}/status")
            {
                bearer(admin.token)
                json("""{ "new_status": "SUSPENDED" }""")
            }

            assertEquals(HttpStatusCode.Conflict, response.status)
            assertEquals(ErrorCode.SELF_ACTION, response.errorCode())
            assertEquals(AccountStatus.ACTIVE, api.findAccount(admin.id)!!.status)
        }


        @Test
        fun `changing the status of an unknown account gets ACCOUNT_NOT_FOUND`() = api.withApi()
        {
            val admin = api.createAccount("status_unknown_admin", AccountRole.ADMIN)

            val response = client.put("/accounts/${Uuid.random()}/status")
            {
                bearer(admin.token)
                json("""{ "new_status": "SUSPENDED" }""")
            }

            assertEquals(HttpStatusCode.NotFound, response.status)
            assertEquals(ErrorCode.ACCOUNT_NOT_FOUND, response.errorCode())
        }
    }



    @Nested
    inner class SignOut
    {
        @Test
        fun `signing out ends the target's sessions but keeps its account`() = api.withApi()
        {
            val admin  = api.createAccount("signout_ok_admin", AccountRole.ADMIN)
            val target = api.createAccount("signout_ok_target")

            val response = client.post("/accounts/${target.id}/sign-out") { bearer(admin.token) }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals(HttpStatusCode.Unauthorized, client.get("/accounts/me") { bearer(target.token) }.status)
            assertEquals(HttpStatusCode.OK, client.login("signout_ok_target", PASSWORD).status)
        }


        @Test
        fun `an admin can't sign itself out through this route`() = api.withApi()
        {
            val admin = api.createAccount("signout_self_admin", AccountRole.ADMIN)

            val response = client.post("/accounts/${admin.id}/sign-out") { bearer(admin.token) }

            assertEquals(HttpStatusCode.Conflict, response.status)
            assertEquals(ErrorCode.SELF_ACTION, response.errorCode())
            assertEquals(HttpStatusCode.OK, client.get("/accounts/me") { bearer(admin.token) }.status)
        }


        @Test
        fun `signing out an unknown account gets ACCOUNT_NOT_FOUND`() = api.withApi()
        {
            val admin = api.createAccount("signout_unknown_admin", AccountRole.ADMIN)

            val response = client.post("/accounts/${Uuid.random()}/sign-out") { bearer(admin.token) }

            assertEquals(HttpStatusCode.NotFound, response.status)
            assertEquals(ErrorCode.ACCOUNT_NOT_FOUND, response.errorCode())
        }
    }



    // the reset's rules are tested on the service in `TemporaryPasswordIntegrationTests`; this checks what the client gets
    @Nested
    inner class ResetPassword
    {
        @Test
        fun `a reset returns a temporary password that replaces the old one`() = api.withApi()
        {
            val admin  = api.createAccount("reset_route_admin", AccountRole.ADMIN)
            val target = api.createAccount("reset_route_target")

            val response = client.post("/accounts/${target.id}/reset-password") { bearer(admin.token) }

            assertEquals(HttpStatusCode.OK, response.status)

            val reset = response.jsonBody<PasswordResetResponse>()

            assertEquals(HttpStatusCode.OK, client.login("reset_route_target", reset.temporary_password).status)
            assertEquals(HttpStatusCode.Unauthorized, client.login("reset_route_target", PASSWORD).status)
            assertEquals(HttpStatusCode.Unauthorized, client.get("/accounts/me") { bearer(target.token) }.status)
        }
    }



    @Nested
    inner class Read
    {
        @Test
        fun `the account list has every account, the caller too, sorted by display name`() = api.withApi()
        {
            val admin  = api.createAccount("list_z_admin", AccountRole.ADMIN)
            val target = api.createAccount("list_a_target")

            val response = client.get("/accounts") { bearer(admin.token) }

            assertEquals(HttpStatusCode.OK, response.status)

            val ids = response.jsonBody<List<AccountResponse>>().map { account -> account.id }

            assertTrue(ids.contains(admin.id))
            assertTrue(ids.indexOf(target.id) < ids.indexOf(admin.id))
        }


        @Test
        fun `an account can be read by its id`() = api.withApi()
        {
            val admin  = api.createAccount("read_ok_admin", AccountRole.ADMIN)
            val target = api.createAccount("read_ok_target")

            val response = client.get("/accounts/${target.id}") { bearer(admin.token) }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals("read_ok_target", response.accountBody().username)
        }


        @Test
        fun `an admin can't read itself through this route`() = api.withApi()
        {
            val admin = api.createAccount("read_self_admin", AccountRole.ADMIN)

            val response = client.get("/accounts/${admin.id}") { bearer(admin.token) }

            assertEquals(HttpStatusCode.Conflict, response.status)
            assertEquals(ErrorCode.SELF_ACTION, response.errorCode())
        }


        @Test
        fun `reading an unknown account gets ACCOUNT_NOT_FOUND`() = api.withApi()
        {
            val admin = api.createAccount("read_unknown_admin", AccountRole.ADMIN)

            val response = client.get("/accounts/${Uuid.random()}") { bearer(admin.token) }

            assertEquals(HttpStatusCode.NotFound, response.status)
            assertEquals(ErrorCode.ACCOUNT_NOT_FOUND, response.errorCode())
        }
    }
}
