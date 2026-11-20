package dev.jovanni0.sanctum.server.authentication



/**
 *  Holds the configuration of the JWT token used by the authentication system.
 */
class AuthConfig(
    val secret:   String,
    val issuer:   String,
    val audience: String,
    val realm:    String
)
{
    companion object
    {
        const val SECRET_MIN_LENGTH = 32
    }


    init
    {
        require(secret.isNotBlank())                { "JWT secret must be provided" }
        require(secret.length >= SECRET_MIN_LENGTH) { "JWT secret must be at least $SECRET_MIN_LENGTH characters" }
        require(issuer.isNotBlank())                { "JWT issuer must be provided" }
        require(audience.isNotBlank())              { "JWT audience must be provided" }
        require(realm.isNotBlank())                 { "JWT realm must be provided" }
    }


    override fun toString(): String
    {
        return "Auth.Config(issuer=$issuer audience=$audience realm=$realm secret=...)"
    }
}
