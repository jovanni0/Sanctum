package utils

import dev.jovanni0.sanctum.server.utils.FieldUpdate
import dev.jovanni0.sanctum.server.utils.JsonSanctum
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import org.junit.jupiter.api.Nested
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.uuid.Uuid



class FieldUpdateSerializerTests
{
    @Serializable
    data class UpdateHolder(
        val name:      FieldUpdate<String> = FieldUpdate.Keep,
        val count:     FieldUpdate<Int?>    = FieldUpdate.Keep,
    )




    @Nested
    inner class Serialization
    {
        @Test
        fun `Replace with a value is written as that value`()
        {
            val value    = "replace"
            val update   = UpdateHolder(name = FieldUpdate.Replace(value))
            val expected = buildJsonObject { put("name", value) }

            val encoded_json = JsonSanctum.encodeToString(update)
            val decoded_json = JsonSanctum.parseToJsonElement(encoded_json)

            assertEquals(expected, decoded_json)
        }


        @Test
        fun `Replace with null is written as null`()
        {
            val value    = null
            val update   = UpdateHolder(count = FieldUpdate.Replace(value))
            val expected = buildJsonObject { put("count", value) }

            val encoded_json = JsonSanctum.encodeToString(update)
            val decoded_json = JsonSanctum.parseToJsonElement(encoded_json)

            assertEquals(expected, decoded_json)
        }


        @Test
        fun `Keep is left out of JSON`()
        {
            val update   = UpdateHolder()
            val expected = buildJsonObject { }

            val encoded_json = JsonSanctum.encodeToString(update)
            val decoded_json = JsonSanctum.parseToJsonElement(encoded_json)

            assertEquals(expected, decoded_json)
        }
    }



    @Nested
    inner class Deserialization
    {
        @Test
        fun `a value is read as Replace with that value`()
        {
            val json     = """ { "name": "replace" } """
            val expected = UpdateHolder(name = FieldUpdate.Replace("replace"))

            val result = JsonSanctum.decodeFromString<UpdateHolder>(json)

            assertEquals(expected, result)
        }


        @Test
        fun `null on a nullable field is read as Replace with null`()
        {
            val json     = """ { "count": null } """
            val expected = UpdateHolder(count = FieldUpdate.Replace(null))

            val result = JsonSanctum.decodeFromString<UpdateHolder>(json)

            assertEquals(expected, result)
        }


        @Test
        fun `null on a required field is rejected`()
        {
            val json = """ { "name": null } """

            assertFailsWith<SerializationException> { JsonSanctum.decodeFromString<UpdateHolder>(json) }
        }


        @Test
        fun `a missing field is read as Keep`()
        {
            val json     = """ { } """

            val result = JsonSanctum.decodeFromString<UpdateHolder>(json)

            assertEquals(FieldUpdate.Keep, result.name)
        }
    }
}
