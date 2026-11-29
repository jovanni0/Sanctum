import { Optional } from "#lib/optional.ts"



/**
 *  Turns user input into a server origin. Adds `http://` when missing.
 *  "192.168.1.10" → "http://192.168.1.10",
 *  "https://lib.example.com:443" → "https://lib.example.com"
 */
export function parseAddress(input: string): Optional<URL>
{
    const trimmed = input.trim()
    const with_schema = /^[a-z]+:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`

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
