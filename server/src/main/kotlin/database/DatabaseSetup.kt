package dev.jovanni0.sanctum.server.database

import com.zaxxer.hikari.HikariConfig
import com.zaxxer.hikari.HikariDataSource
import dev.jovanni0.sanctum.server.ServerConfig
import io.ktor.server.application.Application
import io.ktor.server.application.ApplicationStopped
import kotlinx.coroutines.runBlocking
import org.jetbrains.exposed.v1.jdbc.Database



/**
 *  Connects to the database and migrates all schemas to the latest version.
 */
fun Application.configureDatabase(config: ServerConfig): HikariDataSource
{
    val hikari_config = HikariConfig().apply {
        jdbcUrl         = config.database_url
        username        = config.database_user
        password        = config.database_password
        maximumPoolSize = 10
    }
    val data_source = HikariDataSource(hikari_config)
    val public_schema_ops = SchemaOps(data_source, "classpath:db/migration/shared")
    val tenant_schema_ops = SchemaOps(data_source, "classpath:db/migration/tenant")

    public_schema_ops.migrateSchema("public")

    // the tenant migration lists the accounts through Exposed, so the connection has to exist first
    Database.connect(data_source)

    runBlocking { tenant_schema_ops.migrateAllSchemas() }

    monitor.subscribe(ApplicationStopped) { data_source.close() }

    return data_source
}
