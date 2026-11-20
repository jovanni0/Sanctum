package dev.jovanni0.sanctum.server

import dev.jovanni0.sanctum.server.authentication.AuthConfig
import java.nio.file.Path



/**
 *  Contains every entry the server needs, read from environment variables at startup.
 *  Construction fails if a variable is not set.
 */
data class ServerConfig(
    val api_port:            Int,
    val discovery_port:      Int,
    val server_name:         String,
    val use_https:           Boolean,
    val database_url:        String,
    val database_user:       String,
    val database_password:   String,
    val storage_directory:   Path,
    val seed_admin_password: String,
    val auth:                AuthConfig,
)
{
    init
    {
        require(api_port in 1..65_535)                           { "PORT must be between 1 and 65535" }
        require(discovery_port in 1..65_535)                     { "DISCOVERY_PORT must be between 1 and 65535" }
        require(api_port != discovery_port)                            { "PORT and DISCOVERY_PORT must differ" }
        require(server_name.isNotBlank())                              { "SERVER_NAME must be provided" }
        require(database_url.startsWith("jdbc:postgresql://")) { "DB_URL must be a PostgreSQL JDBC URL" }
        require(seed_admin_password.length >= 8)                       { "SEED_ADMIN_PASSWORD must be at least 8 characters" }
    }


    override fun toString(): String
    {
        return "ServerConfig(" +
            "api_port=$api_port, " +
            "discovery_port=$discovery_port, " +
            "server_name=$server_name, " +
            "use_https=$use_https, " +
            "database_url=$database_url, " +
            "database_user=$database_user, " +
            "storage_directory=$storage_directory, " +
            "auth=$auth, " +
            "passwords=***)"
    }


    companion object
    {
        fun fromEnvironment(environment: Map<String, String> = System.getenv()): ServerConfig
        {
            return ServerConfig(
                api_port            = environment.requireInt("PORT"),
                discovery_port      = environment.requireInt("DISCOVERY_PORT"),
                server_name         = environment.require("SERVER_NAME"),
                use_https           = environment.requireBoolean("SERVER_HTTPS"),
                database_url        = environment.require("DB_URL"),
                database_user       = environment.require("DB_USER"),
                database_password   = environment.require("DB_PASSWORD"),
                storage_directory   = Path.of(environment.require("STORAGE_DIR")),
                seed_admin_password = environment.require("SEED_ADMIN_PASSWORD"),
                auth = AuthConfig(
                    secret   = environment.require("JWT_SECRET"),
                    issuer   = environment.require("JWT_ISSUER"),
                    audience = environment.require("JWT_AUDIENCE"),
                    realm    = environment.require("JWT_REALM"),
                ),
            )
        }


        private fun Map<String, String>.require(name: String): String
        {
            val value = this[name]

            require(!value.isNullOrBlank()) { "$name must be set" }

            return value
        }


        private fun Map<String, String>.requireInt(name: String): Int
        {
            return require(name).toIntOrNull() ?: throw IllegalArgumentException("$name must be a whole number")
        }


        private fun Map<String, String>.requireBoolean(name: String): Boolean
        {
            return require(name).toBooleanStrictOrNull() ?: throw IllegalArgumentException("$name must be true or false")
        }
    }
}
