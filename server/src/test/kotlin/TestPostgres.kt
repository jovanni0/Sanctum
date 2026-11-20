package dev.jovanni0.sanctum.server

import com.zaxxer.hikari.HikariConfig
import com.zaxxer.hikari.HikariDataSource
import org.testcontainers.postgresql.PostgreSQLContainer
import java.sql.DriverManager



/**
 *  Creates a single PostgreSQL container for the tests to use.
 */
object TestPostgres
{
    private const val POSTGRES_IMAGE = "postgres:16"

    private val container = PostgreSQLContainer(POSTGRES_IMAGE).apply { start() }



    /**
     *  Creates a new data source to se used with the container.
     */
    fun createDataSource(database_name: String, maximum_pool_size: Int = 10): HikariDataSource
    {
        DriverManager.getConnection(container.jdbcUrl, container.username, container.password).use { connection ->
            connection.createStatement().use { statement ->
                statement.execute(""" CREATE DATABASE "$database_name" """)
            }
        }

        val hikari_config = HikariConfig().apply {
            jdbcUrl         = "jdbc:postgresql://${container.host}:${container.getMappedPort(5432)}/$database_name"
            username        = container.username
            password        = container.password
            maximumPoolSize = maximum_pool_size
        }

        return HikariDataSource(hikari_config)
    }
}
