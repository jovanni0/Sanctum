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
    },

    /**
     *  True if the host can only be on the local network, so plain HTTP doesn't cross the internet.
     */
    isLocal(url: URL): boolean
    {
        const host = url.hostname

        const ipv4 = host.split(".").map(Number)
        if (ipv4.length === 4 && ipv4.every(part => Number.isInteger(part)))
        {
            const [a = -1, b = -1] = ipv4
            return a === 10
                || a === 127
                || (a === 172 && b >= 16 && b <= 31)
                || (a === 192 && b === 168)
                || (a === 169 && b === 254)
        }

        if (host.startsWith("["))
        {
            return host === "[::1]" || /^\[f[cd]/.test(host) || /^\[fe[89ab]/.test(host)
        }

        return host === "localhost"
            || !host.includes(".")
            || /\.(local|lan|home\.arpa|internal)$/.test(host)
    },
}
