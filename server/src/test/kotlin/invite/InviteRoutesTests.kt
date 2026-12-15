package dev.jovanni0.sanctum.server.invite

import dev.jovanni0.sanctum.server.MutableClock
import dev.jovanni0.sanctum.server.TestApi
import dev.jovanni0.sanctum.server.TestApi.Companion.PASSWORD
import dev.jovanni0.sanctum.server.TestApi.TestAccount
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.bearer
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.errorCode
import dev.jovanni0.sanctum.server.json
import dev.jovanni0.sanctum.server.jsonBody
import io.ktor.client.HttpClient
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.post
import io.ktor.http.HttpStatusCode
import kotlinx.coroutines.runBlocking
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.Nested
import org.testcontainers.junit.jupiter.Testcontainers
import java.time.Duration
import java.time.Instant
import java.time.temporal.ChronoUnit
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertTrue



/**
 *  The contract of the invite routes, as `API.md` describes it, and what each call changes.
 *  The clock runs ahead of the database's own time (see `clock`) and is moved forward to make invites expire.
 */
@Testcontainers
class InviteRoutesTests
{
    companion object
    {
        // a day ahead of the real time: the database sets `created_at` itself and refuses an invite revoked or expiring
        // before it; truncated like the database stores it, so instants read back compare equal
        private val clock = MutableClock(Instant.now().plus(Duration.ofDays(1)).truncatedTo(ChronoUnit.MILLIS))
        private val api   = TestApi("invite_routes_tests", clock)

        private lateinit var admin: TestAccount



        @BeforeAll
        @JvmStatic
        fun setUpAll()
        {
            api.start()

            admin = runBlocking { api.createAccount("invite_admin", AccountRole.ADMIN) }
        }


        @AfterAll
        @JvmStatic
        fun tearDownAll()
        {
            api.close()
        }


        private suspend fun insertInvite(lifetime: Duration = Duration.ofDays(1)): InviteCode
        {
            val code = InviteCode.generate()

            sharedTransaction { api.invite_repo.insert(code, admin.id, clock.instant().plus(lifetime)) }

            return code
        }


        private suspend fun revoke(code: InviteCode)
        {
            sharedTransaction { api.invite_repo.revoke(code, clock.instant()) }
        }


        private suspend fun claim(code: InviteCode, username: String): Boolean
        {
            val account = api.createAccount(username)

            return sharedTransaction { api.invite_repo.claim(code, account.id, clock.instant()) }
        }


        private suspend fun isClaimable(code: InviteCode): Boolean
        {
            return sharedTransaction { api.invite_repo.isClaimable(code, clock.instant()) }
        }


        private suspend fun HttpClient.listInvites(): Map<String, InviteDetailsResponse>
        {
            return get("/invites") { bearer(admin.token) }
                .jsonBody<List<InviteDetailsResponse>>()
                .associateBy { invite -> invite.code }
        }
    }



    @Nested
    inner class Create
    {
        @Test
        fun `a new invite can be claimed and expires after seven days`() = api.withApi()
        {
            val response = client.post("/invites") { bearer(admin.token) }

            assertEquals(HttpStatusCode.Created, response.status)

            val invite = response.jsonBody<InviteResponse>()

            assertEquals(clock.instant().plus(Duration.ofDays(7)), Instant.parse(invite.expires_at))
            assertTrue(isClaimable(InviteCode.fromStored(invite.code)))
        }
    }



    @Nested
    inner class Listing
    {
        @Test
        fun `every invite is listed with its current status`() = api.withApi()
        {
            val pending = insertInvite()
            val revoked = insertInvite().also { code -> revoke(code) }
            val used    = insertInvite().also { code -> claim(code, "list_invite_user") }
            val expired = insertInvite(Duration.ofHours(1))

            clock.advance(Duration.ofHours(2))

            val invites = client.listInvites()

            assertEquals(InviteStatus.PENDING, invites.getValue(pending.value).status)
            assertEquals(InviteStatus.EXPIRED, invites.getValue(expired.value).status)

            assertEquals(InviteStatus.REVOKED, invites.getValue(revoked.value).status)
            assertNotNull(invites.getValue(revoked.value).revoked_at)

            assertEquals(InviteStatus.USED, invites.getValue(used.value).status)
            assertNotNull(invites.getValue(used.value).used_at)
            assertEquals("list_invite_user", invites.getValue(used.value).used_by?.username)
        }


        @Test
        fun `a revoked invite stays REVOKED after it expires`() = api.withApi()
        {
            val invite = insertInvite(Duration.ofHours(1))
            revoke(invite)

            clock.advance(Duration.ofHours(2))

            assertEquals(InviteStatus.REVOKED, client.listInvites().getValue(invite.value).status)
        }
    }



    @Nested
    inner class Revoke
    {
        @Test
        fun `a revoked invite can no longer be used to sign up`() = api.withApi()
        {
            val invite = insertInvite()

            val response = client.post("/invites/${invite.value}/revoke") { bearer(admin.token) }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals(InviteStatus.REVOKED, response.jsonBody<InviteDetailsResponse>().status)

            val signup = client.post("/auth/signup")
            {
                json("""{ "invite_code": "${invite.value}", "username": "revoked_signup", "display_name": "Revoked", "password": "$PASSWORD" }""")
            }

            assertEquals(HttpStatusCode.BadRequest, signup.status)
            assertEquals(ErrorCode.INVITE_INVALID, signup.errorCode())
        }


        @Test
        fun `revoking an invite twice is not an error`() = api.withApi()
        {
            val invite = insertInvite()
            revoke(invite)

            val response = client.post("/invites/${invite.value}/revoke") { bearer(admin.token) }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals(InviteStatus.REVOKED, response.jsonBody<InviteDetailsResponse>().status)
        }


        @Test
        fun `a used invite can't be revoked`() = api.withApi()
        {
            val invite = insertInvite()
            claim(invite, "revoke_used_user")

            val response = client.post("/invites/${invite.value}/revoke") { bearer(admin.token) }

            assertEquals(HttpStatusCode.Conflict, response.status)
            assertEquals(ErrorCode.INVITE_NOT_PENDING, response.errorCode())
        }


        @Test
        fun `an expired invite can't be revoked`() = api.withApi()
        {
            val invite = insertInvite(Duration.ofHours(1))
            clock.advance(Duration.ofHours(2))

            val response = client.post("/invites/${invite.value}/revoke") { bearer(admin.token) }

            assertEquals(HttpStatusCode.Conflict, response.status)
            assertEquals(ErrorCode.INVITE_NOT_PENDING, response.errorCode())
        }


        @Test
        fun `revoking an unknown code gets INVITE_NOT_FOUND`() = api.withApi()
        {
            val response = client.post("/invites/${InviteCode.generate().value}/revoke") { bearer(admin.token) }

            assertEquals(HttpStatusCode.NotFound, response.status)
            assertEquals(ErrorCode.INVITE_NOT_FOUND, response.errorCode())
        }


        @Test
        fun `a malformed code gets PARAMETER_MALFORMED`() = api.withApi()
        {
            val response = client.post("/invites/not-a-code/revoke") { bearer(admin.token) }

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.PARAMETER_MALFORMED, response.errorCode())
        }
    }



    @Nested
    inner class Restore
    {
        @Test
        fun `a restored invite can be claimed again`() = api.withApi()
        {
            val invite = insertInvite()
            revoke(invite)

            val response = client.delete("/invites/${invite.value}/revoke") { bearer(admin.token) }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals(InviteStatus.PENDING, response.jsonBody<InviteDetailsResponse>().status)
            assertTrue(isClaimable(invite))
        }


        @Test
        fun `restoring a pending invite is not an error`() = api.withApi()
        {
            val invite = insertInvite()

            val response = client.delete("/invites/${invite.value}/revoke") { bearer(admin.token) }

            assertEquals(HttpStatusCode.OK, response.status)
            assertEquals(InviteStatus.PENDING, response.jsonBody<InviteDetailsResponse>().status)
        }


        @Test
        fun `an invite that expired while revoked can't be restored`() = api.withApi()
        {
            val invite = insertInvite(Duration.ofHours(1))
            revoke(invite)
            clock.advance(Duration.ofHours(2))

            val response = client.delete("/invites/${invite.value}/revoke") { bearer(admin.token) }

            assertEquals(HttpStatusCode.Conflict, response.status)
            assertEquals(ErrorCode.INVITE_NOT_PENDING, response.errorCode())
            assertFalse(isClaimable(invite))
        }
    }



    // the last line of defence when two signups race for the same invite: `claim` is a single conditional update
    @Nested
    inner class Claim
    {
        @Test
        fun `an invite can be claimed only once`()
        {
            runBlocking {
                val invite = insertInvite()

                assertTrue(claim(invite, "claim_first"))
                assertFalse(claim(invite, "claim_second"))
            }
        }
    }
}
