package dev.jovanni0.sanctum.server.serialization

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse



class FieldUpdateTests
{
    @Test
    fun `map on Keep returns Keep`()
    {
        val input: FieldUpdate<Int> = FieldUpdate.Keep
        var is_transform_called     = false

        val result = input.map { value ->
            is_transform_called = true
            value.toString()
        }

        assertEquals(FieldUpdate.Keep, result)
        assertFalse(is_transform_called)
    }


    @Test
    fun `map on Replace returns Replace with the transformed value`()
    {
        val value = 10
        val input = FieldUpdate.Replace(value)

        val result = input.map { it.toString() }

        assertEquals(FieldUpdate.Replace(value.toString()), result)
    }
}
