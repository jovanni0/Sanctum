package dev.jovanni0.sanctum.server.authentication

import com.password4j.Argon2Function
import com.password4j.Password
import com.password4j.types.Argon2
import dev.jovanni0.sanctum.server.TestApi
import dev.jovanni0.sanctum.server.TestApi.Companion.PASSWORD
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.accountBody
import dev.jovanni0.sanctum.server.bearer
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.errorCode
import dev.jovanni0.sanctum.server.invite.InviteCode
import dev.jovanni0.sanctum.server.json
import dev.jovanni0.sanctum.server.jsonBody
import dev.jovanni0.sanctum.server.login
import dev.jovanni0.sanctum.server.serialization.FieldUpdate
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.post
import io.ktor.client.statement.HttpResponse
import io.ktor.http.HttpStatusCode
import kotlinx.coroutines.runBlocking
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.Nested
import org.testcontainers.junit.jupiter.Testcontainers
import java.time.Duration
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNotEquals
import kotlin.uuid.Uuid



/**
 *  The contract of login and signup, as `API.md` describes it. Suspended accounts and temporary passwords are
 *  tested on the service, in `AccountStatusIntegrationTests` and `TemporaryPasswordIntegrationTests`.
 */
@Testcontainers
class AuthenticationRoutesTests
{
    companion object
    {
        private val api = TestApi("authentication_routes_tests")

        private lateinit var invite_creator_id: Uuid



        @BeforeAll
        @JvmStatic
        fun setUpAll()
        {
            api.start()

            invite_creator_id = runBlocking { api.createAccount("invite_creator", AccountRole.ADMIN).id }
        }


        @AfterAll
        @JvmStatic
        fun tearDownAll()
        {
            api.close()
        }


        private suspend fun createInvite(): String
        {
            val code = InviteCode.generate()

            sharedTransaction()
            {
                api.invite_repo.insert(code, invite_creator_id, api.clock.instant().plus(Duration.ofDays(1)))
            }

            return code.value
        }


        private suspend fun HttpClient.signup(
            invite_code:  String,
            username:     String,
            display_name: String = "Display Name",
            password:     String = PASSWORD,
        ): HttpResponse
        {
            return post("/auth/signup")
            {
                json("""{ "invite_code": "$invite_code", "username": "$username", "display_name": "$display_name", "password": "$password" }""")
            }
        }
    }



    @Nested
    inner class Login
    {
        @Test
        fun `a login returns a token that works`() = api.withApi()
        {
            api.createAccount("login_ok")

            val response = client.login("login_ok", PASSWORD)

            assertEquals(HttpStatusCode.OK, response.status)

            val token = response.jsonBody<LoginResponse>().token

            assertEquals(HttpStatusCode.OK, client.get("/accounts/me") { bearer(token) }.status)
        }


        @Test
        fun `the username is matched ignoring case`() = api.withApi()
        {
            api.createAccount("login_case")

            assertEquals(HttpStatusCode.OK, client.login("Login_CASE", PASSWORD).status)
        }


        @Test
        fun `a wrong password gets CREDENTIALS_INVALID`() = api.withApi()
        {
            api.createAccount("login_wrong")

            val response = client.login("login_wrong", "not_the_password")

            assertEquals(HttpStatusCode.Unauthorized, response.status)
            assertEquals(ErrorCode.CREDENTIALS_INVALID, response.errorCode())
        }


        @Test
        fun `an unknown username gets the same answer as a wrong password`() = api.withApi()
        {
            val response = client.login("login_nobody", PASSWORD)

            assertEquals(HttpStatusCode.Unauthorized, response.status)
            assertEquals(ErrorCode.CREDENTIALS_INVALID, response.errorCode())
        }


        @Test
        fun `a login with an outdated hash stores an upgraded one`() = api.withApi()
        {
            val account       = api.createAccount("login_rehash")
            val outdated_hash = Password
                .hash(PASSWORD)
                .addRandomSalt(16)
                .with(Argon2Function.getInstance(100, 1, 1, 10, Argon2.ID, 19))
                .result

            sharedTransaction { api.account_repo.update(account.id, password_hash = FieldUpdate.Replace(outdated_hash)) }

            assertEquals(HttpStatusCode.OK, client.login("login_rehash", PASSWORD).status)

            val stored_hash = api.findAccount(account.id)!!.password_hash

            assertNotEquals(outdated_hash, stored_hash)
            assertIs<PasswordState.Accepted>(PasswordHasher.checkHash(PASSWORD, stored_hash))
        }
    }



    @Nested
    inner class Signup
    {
        @Test
        fun `a signup creates the account and returns a token that works`() = api.withApi()
        {
            val response = client.signup(createInvite(), "signup_ok", display_name = "Signup Ok")

            assertEquals(HttpStatusCode.Created, response.status)

            val token = response.jsonBody<SignupResponse>().token
            val me    = client.get("/accounts/me") { bearer(token) }

            assertEquals(HttpStatusCode.OK, me.status)

            val account = me.accountBody()

            assertEquals("signup_ok", account.username)
            assertEquals("Signup Ok", account.display_name)
            assertEquals(AccountRole.USER, account.role)
        }


        @Test
        fun `an invite can only be used once`() = api.withApi()
        {
            val invite = createInvite()

            assertEquals(HttpStatusCode.Created, client.signup(invite, "signup_once_first").status)

            val response = client.signup(invite, "signup_once_second")

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.INVITE_INVALID, response.errorCode())
        }


        @Test
        fun `an invite that was never created gets INVITE_INVALID`() = api.withApi()
        {
            val response = client.signup(InviteCode.generate().value, "signup_no_invite")

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.INVITE_INVALID, response.errorCode())
        }


        @Test
        fun `a taken username is refused and leaves the invite usable`() = api.withApi()
        {
            api.createAccount("signup_taken")
            val invite = createInvite()

            val response = client.signup(invite, "signup_taken")

            assertEquals(HttpStatusCode.Conflict, response.status)
            assertEquals(ErrorCode.USERNAME_TAKEN, response.errorCode())
            assertEquals(HttpStatusCode.Created, client.signup(invite, "signup_retry").status)
        }


        @Test
        fun `an invalid username gets USERNAME_INVALID`() = api.withApi()
        {
            val response = client.signup(createInvite(), "Not Valid")

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.USERNAME_INVALID, response.errorCode())
        }


        @Test
        fun `an invalid display name gets DISPLAY_NAME_INVALID`() = api.withApi()
        {
            val response = client.signup(createInvite(), "signup_bad_display", display_name = "   ")

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.DISPLAY_NAME_INVALID, response.errorCode())
        }


        @Test
        fun `a password shorter than the minimum gets PASSWORD_INVALID`() = api.withApi()
        {
            val response = client.signup(createInvite(), "signup_short_pass", password = "short")

            assertEquals(HttpStatusCode.BadRequest, response.status)
            assertEquals(ErrorCode.PASSWORD_INVALID, response.errorCode())
        }
    }
}
