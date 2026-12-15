package dev.jovanni0.sanctum.server

import dev.jovanni0.sanctum.server.account.AccountCreator
import dev.jovanni0.sanctum.server.account.AccountRepository
import dev.jovanni0.sanctum.server.account.AccountResponse
import dev.jovanni0.sanctum.server.account.AccountRole
import dev.jovanni0.sanctum.server.account.AccountRow
import dev.jovanni0.sanctum.server.account.AccountStatus
import dev.jovanni0.sanctum.server.account.DisplayName
import dev.jovanni0.sanctum.server.account.Username
import dev.jovanni0.sanctum.server.account.admin.AdminAccountService
import dev.jovanni0.sanctum.server.account.self.SelfAccountService
import dev.jovanni0.sanctum.server.authentication.AuthenticationService
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.REALM
import dev.jovanni0.sanctum.server.authentication.AuthenticationTestFixtures.jwt_service
import dev.jovanni0.sanctum.server.authentication.configureAuthentication
import dev.jovanni0.sanctum.server.database.SchemaOps
import dev.jovanni0.sanctum.server.database.asSanctumSchemaName
import dev.jovanni0.sanctum.server.database.sharedTransaction
import dev.jovanni0.sanctum.server.error.ErrorCode
import dev.jovanni0.sanctum.server.error.ErrorResponse
import dev.jovanni0.sanctum.server.error.configureStatusPages
import dev.jovanni0.sanctum.server.invite.InviteRepository
import dev.jovanni0.sanctum.server.invite.InviteService
import dev.jovanni0.sanctum.server.serialization.JsonSanctum
import dev.jovanni0.sanctum.server.serialization.configureSerialization
import io.ktor.client.HttpClient
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.header
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.contentType
import io.ktor.server.testing.ApplicationTestBuilder
import io.ktor.server.testing.testApplication
import org.flywaydb.core.Flyway
import org.jetbrains.exposed.v1.core.TextColumnType
import org.jetbrains.exposed.v1.jdbc.Database
import java.time.Clock
import kotlin.uuid.Uuid



/**
 *  The real API on its own database, for tests that go through HTTP: the same services, plugins and routes as
 *  `module`. One instance per test class: `start` it in `@BeforeAll` and `close` it in `@AfterAll`.
 */
class TestApi(database_name: String, val clock: Clock = Clock.systemUTC())
{
    companion object
    {
        const val PASSWORD = "password123"
    }


    /**
     *  An account made for a test, with a token that is valid when the account is created.
     */
    data class TestAccount(val id: Uuid, val token: String)



    private val data_source = TestPostgres.createDataSource(database_name)

    val account_repo          = AccountRepository()
    val invite_repo           = InviteRepository()
    val schema_ops            = SchemaOps(data_source, "classpath:db/migration/tenant")
    val account_creator       = AccountCreator(account_repo, schema_ops, clock)
    val self_account_service  = SelfAccountService(account_repo, schema_ops, clock, jwt_service)
    val admin_account_service = AdminAccountService(account_repo, schema_ops, clock)
    val auth_service          = AuthenticationService(account_repo, invite_repo, jwt_service, account_creator, clock)
    val invite_service        = InviteService(clock, invite_repo)



    /**
     *  Points Exposed at this database and migrates the shared schema.
     */
    fun start()
    {
        Database.connect(data_source)

        Flyway
            .configure()
            .dataSource(data_source)
            .locations("classpath:db/migration/shared")
            .load()
            .migrate()
    }


    fun close()
    {
        data_source.close()
    }


    /**
     *  Runs `test` against the real route tree.
     */
    fun withApi(test: suspend ApplicationTestBuilder.() -> Unit) = testApplication()
    {
        application {
            configureSerialization()
            configureStatusPages()
            configureAuthentication(REALM, jwt_service) { id -> sharedTransaction { account_repo.findTokenInfo(id) } }
        }
        routing { apiRoutes("test", auth_service, self_account_service, admin_account_service, invite_service) }

        test()
    }


    /**
     *  Creates an account with `PASSWORD`. Usernames must be unique within the test class.
     */
    suspend fun createAccount(
        username: String,
        role:     AccountRole   = AccountRole.USER,
        status:   AccountStatus = AccountStatus.ACTIVE,
    ): TestAccount
    {
        val account = account_creator.createAccount(Username.parseOrNull(username)!!, DisplayName.parseOrNull(username)!!, PASSWORD, role, status)

        return TestAccount(account.id, jwt_service.createToken(account.id, account.token_version))
    }


    suspend fun findAccount(id: Uuid): AccountRow?
    {
        return sharedTransaction { account_repo.findById(id) }
    }


    suspend fun schemaExists(account_id: Uuid): Boolean
    {
        return sharedTransaction()
        {
            exec(
                "SELECT 1 FROM information_schema.schemata WHERE schema_name = ?",
                listOf(TextColumnType() to account_id.asSanctumSchemaName()),
            ) { result -> result.next() } ?: false
        }
    }
}



fun HttpRequestBuilder.bearer(token: String)
{
    header(HttpHeaders.Authorization, "Bearer $token")
}


fun HttpRequestBuilder.json(body: String)
{
    contentType(ContentType.Application.Json)
    setBody(body)
}


suspend fun HttpResponse.errorCode(): ErrorCode
{
    return JsonSanctum.decodeFromString<ErrorResponse>(bodyAsText()).error
}


suspend fun HttpResponse.accountBody(): AccountResponse
{
    return JsonSanctum.decodeFromString<AccountResponse>(bodyAsText())
}


suspend fun HttpClient.login(username: String, password: String): HttpResponse
{
    return post("/auth/login") { json("""{ "username": "$username", "password": "$password" }""") }
}


suspend inline fun <reified type_T> HttpResponse.jsonBody(): type_T
{
    return JsonSanctum.decodeFromString<type_T>(bodyAsText())
}
