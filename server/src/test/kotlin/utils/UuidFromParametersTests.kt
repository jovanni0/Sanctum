package utils

import dev.jovanni0.sanctum.server.exceptions.ParameterMalformedException
import dev.jovanni0.sanctum.server.exceptions.ParameterMissingException
import dev.jovanni0.sanctum.server.exceptions.ParameterType
import dev.jovanni0.sanctum.server.utils.getOptionalUuid
import dev.jovanni0.sanctum.server.utils.getUuidOrThrow
import io.ktor.http.Parameters
import io.ktor.http.parametersOf
import org.junit.jupiter.api.Nested
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.uuid.Uuid



class UuidFromParametersTests
{
    companion object
    {
        const val PARAM_NAME = "id"
        const val UUID       = "3f2dd185-0540-4d82-ad26-e6a181cb1893"
    }



    @Nested
    inner class GetUuidOrThrow
    {
        @Test
        fun `a valid UUID is returned`()
        {
            val parameters = parametersOf(PARAM_NAME, UUID)

            val result = parameters.getUuidOrThrow(PARAM_NAME)

            assertIs<Uuid>(result)
        }


        @Test
        fun `a malformed value is rejected as malformed, naming the parameter and expected type`()
        {
            val parameters = parametersOf(PARAM_NAME, "random-value")

            val result = assertFailsWith<ParameterMalformedException>
            {
                parameters.getUuidOrThrow(PARAM_NAME)
            }

            assertEquals(PARAM_NAME, result.parameter_name)
            assertEquals(ParameterType.UUID, result.expected_type)
        }


        @Test
        fun `a missing parameter is rejected as missing, naming the parameter`()
        {
            val parameters = Parameters.Empty

            val result = assertFailsWith<ParameterMissingException>
            {
                parameters.getUuidOrThrow(PARAM_NAME)
            }

            assertEquals(PARAM_NAME, result.parameter_name)
        }
    }



    @Nested
    inner class GetOptionalUuid
    {
        @Test
        fun `a valid UUID is returned`()
        {
            val parameters = parametersOf(PARAM_NAME, UUID)

            val result = parameters.getOptionalUuid(PARAM_NAME)

            assertEquals(Uuid.parse(UUID), result)
        }


        @Test
        fun `a malformed value is rejected as malformed, naming the parameter and expected type`()
        {
            val parameters = parametersOf(PARAM_NAME, "random-value")

            val result = assertFailsWith<ParameterMalformedException>
            {
                parameters.getOptionalUuid(PARAM_NAME)
            }

            assertEquals(PARAM_NAME, result.parameter_name)
            assertEquals(ParameterType.UUID, result.expected_type)
        }


        @Test
        fun `a missing parameter gives null`()
        {
            val parameters = Parameters.Empty

            val result = parameters.getOptionalUuid(PARAM_NAME)

            assertNull(result)
        }
    }
}
