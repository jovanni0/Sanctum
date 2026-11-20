package dev.jovanni0.sanctum.server.status

import dev.jovanni0.sanctum.server.module
import dev.jovanni0.sanctum.server.ServerConfig
import dev.jovanni0.sanctum.server.TestPostgres
import dev.jovanni0.sanctum.server.authentication.AuthConfig
import io.ktor.client.request.get
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.HttpStatusCode
import io.ktor.server.testing.testApplication
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.jupiter.api.AfterAll
import java.nio.file.Path
import kotlin.test.Test
import kotlin.test.assertEquals



class StatusRoutesTests
{
    companion object
    {
        private val data_source = TestPostgres.createDataSource("StatusRoutesTests")
        private val server_name = "Jonny's ădvanced server"
        private val config = ServerConfig(
            8000,
            8001,
            server_name,
            false,
            data_source.jdbcUrl,
            data_source.username,
            data_source.password,
            Path.of("/test"),
            "password",
            AuthConfig("s".repeat(AuthConfig.SECRET_MIN_LENGTH), "issuer", "audience", "realm")
        )



        @AfterAll
        @JvmStatic
        fun afterAll()
        {
            data_source.close()
        }


        private fun setupApplication(check: suspend (HttpResponse) -> Unit) = testApplication()
        {
            application { module(config) }

            val response = client.get("/ping")

            check(response)
        }
    }



    @Test
    fun `answers 200 without a token`() = setupApplication()
    { response ->

        assertEquals(HttpStatusCode.OK, response.status)
    }


    @Test
    fun `reports the configured server name`() = setupApplication()
    { response ->

        val body = Json
            .parseToJsonElement(response.bodyAsText())
            .jsonObject

        assertEquals(server_name, body["name"]?.jsonPrimitive?.content)
    }


    @Test
    fun `reports type as Sanctum`() = setupApplication()
    { response ->

        val body = Json
            .parseToJsonElement(response.bodyAsText())
            .jsonObject

        assertEquals("Sanctum", body["type"]?.jsonPrimitive?.content)
    }


    @Test
    fun `reports api version 1`() = setupApplication()
    { response ->

        val body = Json
            .parseToJsonElement(response.bodyAsText())
            .jsonObject

        assertEquals(1, body["api_version"]?.jsonPrimitive?.int)
    }

    @Test
    fun `response contains only type, name and api_version`() = setupApplication()
    { response ->

        val body = Json
            .parseToJsonElement(response.bodyAsText())
            .jsonObject

        assertEquals(setOf("type", "name", "api_version"), body.keys)
    }
}
