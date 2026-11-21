package dev.jovanni0.sanctum.server.account

import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.ValueSource
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull



class UsernameTests
{
    @ParameterizedTest
    @ValueSource(ints = [2, 33])
    fun `a username of X characters is rejected`(length: Int)
    {
        val username = "u".repeat(length)

        val result = Username.parseOrNull(username)

        assertNull(result)
    }


    @ParameterizedTest
    @ValueSource(ints = [3, 32])
    fun `a username of Y characters is accepted`(length: Int)
    {
        val username = "u".repeat(length)

        val result = Username.parseOrNull(username)

        assertIs<Username>(result)
    }


    @ParameterizedTest
    @ValueSource(strings = [" user", "user  ", "user user", "user\nuser", "\"us\\ter\""])
    fun `a username containing space is rejected`(username: String)
    {
        val result = Username.parseOrNull(username)

        assertNull(result)
    }


    @ParameterizedTest
    @ValueSource(strings = [
        "use(r", "u)sr", "*user", "@user", "user,user", "us/er", "#user", "us!r", "usăr",
        "оsar",        // chirilic char
        "us\uD83D\uDE00" // smile emoji, takes up 2 chars
    ])
    fun `a username containing an illegal character is rejected`(username: String)
    {
        val result = Username.parseOrNull(username)

        assertNull(result)
    }


    @ParameterizedTest
    @ValueSource(strings = ["user", "user01", "user_1", "user-1", "user.user", "user+1", "o'user"])
    fun `letters, digits, underscore, dot, hyphen, plus and apostrophe are accepted`(username: String)
    {
        val result = Username.parseOrNull(username)

        assertIs<Username>(result)
    }


    @ParameterizedTest
    @ValueSource(strings = ["user", "User", "UsEr", "USER"])
    fun `the username keeps its original letter case`(username: String)
    {
        val result = Username.parseOrNull(username)

        assertNotNull(result)
        assertEquals(username, result.value)
    }
}
