package utils

import dev.jovanni0.sanctum.server.utils.UuidState
import java.util.UUID
import kotlin.test.Test
import kotlin.test.assertIs
import kotlin.test.assertTrue



class UuidStateTests
{
    @Test
    fun `a well-formated UUID is valid`()
    {
        val result = UuidState.parse(UUID.randomUUID().toString())

        assertTrue(result is UuidState.Valid)
    }


    @Test
    fun `a non-UUID string is malformed`()
    {
        val result = UuidState.parse("random-string")

        assertIs<UuidState.Malformed>(result)
    }


    @Test
    fun `an empty string is malformed`()
    {
        val result = UuidState.parse("")

        assertIs<UuidState.Malformed>(result)
    }


    @Test
    fun `null is missing`()
    {
        val result = UuidState.parse(null)

        assertIs<UuidState.Missing>(result)
    }
}
