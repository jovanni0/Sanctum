package dev.jovanni0.sanctum.server.serialization

import kotlinx.serialization.KSerializer
import kotlinx.serialization.SerializationException
import kotlinx.serialization.descriptors.SerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder



class FieldUpdateSerializer<type_T>(private val value_serializer: KSerializer<type_T>) : KSerializer<FieldUpdate<type_T>>
{
    override val descriptor: SerialDescriptor = SerialDescriptor("dev.jovanni0.sanctum.FieldUpdate<${value_serializer.descriptor.serialName}>", value_serializer.descriptor)



    override fun serialize(encoder: Encoder, value: FieldUpdate<type_T>)
    {
        when (value)
        {
            is FieldUpdate.Replace<type_T> -> value_serializer.serialize(encoder, value.value)
            is FieldUpdate.Keep            -> throw SerializationException("FieldUpdate.Keep is never written; give the property a default of FieldUpdate.Keep")
        }
    }


    override fun deserialize(decoder: Decoder): FieldUpdate<type_T>
    {
        return FieldUpdate.Replace(value_serializer.deserialize(decoder))
    }
}
