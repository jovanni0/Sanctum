import { Optional } from "#lib/optional.ts"



const SCHEMA_REGEX   = /^[a-z]+:\/\//i
const DEFAULT_SCHEMA = "http://"



export const Address =
{
    /**
     *  Checks if the provided address in a valid IPv4 or base URL. Returns an URL if valid.
     *  If it has no schema, `http` is added.
     */
    parse(input: string): Optional<URL>
    {
        const trimmed     = input.trim()
        const with_schema = SCHEMA_REGEX.test(trimmed) ? trimmed : `${DEFAULT_SCHEMA}${trimmed}`

        if (!URL.canParse(with_schema))
        {
            return Optional.none()
        }

        const url = new URL(with_schema)

        if (url.protocol !== "http:" && url.protocol !== "https:")
        {
            return Optional.none()
        }

        if (url.pathname !== "/" || url.search !== "" || url.hash !== "")
        {
            return Optional.none()
        }

        return Optional.from(url)
    }
}
