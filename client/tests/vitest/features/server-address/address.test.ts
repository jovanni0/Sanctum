import { describe } from "vitest"
import { expect   } from "vitest"
import { it       } from "vitest"
import { Address  } from "#lib/features/server-address/address.ts"



it.each([
    ["  http://10.10.10.10",   "http://10.10.10.10"],
    ["http://10.10.10.10  ",   "http://10.10.10.10"],
    ["  http://10.10.10.10  ", "http://10.10.10.10"]
])("'%s' has surrounding whitespace removed to %s", (input, expected) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
    expect(result.getOrNull()?.origin).toBe(expected)
})


it.each([
    "10.10.10.10", "example.com"
])("%s without a protocol gets http", (input) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
    expect(result.getOrNull()?.protocol).toBe("http:")
})


it.each([
    "http://10.10.10.10", "http://example.com"
])("%s maintains http protocol", (input) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
    expect(result.getOrNull()?.protocol).toBe("http:")
})


it.each([
    "https://10.10.10.10", "https://example.com"
])("%s maintains https protocol", (input) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
    expect(result.getOrNull()?.protocol).toBe("https:")
})


it.each([
    ["10.10.10.10:1000", "1000"],
    ["example.com:1000", "1000"]
])("%s with a port but no scheme is not mistaken for a scheme", (input, port) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
    expect(result.getOrNull()?.protocol).toBe("http:")
    expect(result.getOrNull()?.port).toBe(port)
})


it.each([
    "537.10.2.3", "examp le.test"
])("%s is rejected and returns none", (input) =>
{
    const result = Address.parse(input)

    expect(result.isNone()).toBe(true)
})


it("an empty input returns none", () =>
{
    const result = Address.parse("")

    expect(result.isNone()).toBe(true)
})


it.each([
    "ftp://10.10.10.0", "smb://example.com", "test://10.11.11.0"
])("%s with a scheme other than http or https returns none", (input) =>
{
    const result = Address.parse(input)

    expect(result.isNone()).toBe(true)
})


it.each([
    "10.10.10.10/", "example.com/"
])("%s with a trailing slash is accepted", (input) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
})


it.each([
    "10.10.10.10/test", "example.com/test"
])("%s containing a path returns none", (input) =>
{
    const result = Address.parse(input)

    expect(result.isNone()).toBe(true)
})


it.each([
    "10.10.10.10/?test=yes", "example.com/?test=yes"
])("%s containing a query returns none", (input) =>
{
    const result = Address.parse(input)

    expect(result.isNone()).toBe(true)
})


it.each([
    "10.10.10.10/test#yes", "example.com/test#yes"
])("%s containing a fragment returns none", (input) =>
{
    const result = Address.parse(input)

    expect(result.isNone()).toBe(true)
})


it.each([
    ["10.10.10.10:2000", "2000"],
    ["example.com:2000", "2000"]
])("%s has the explicit port kept", (input, port) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
    expect(result.getOrNull()?.port).toBe(port)
})


it.each([
    "10.10.10.10", "example.com"
])("%s without a port gets no port added", (input) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
    expect(result.getOrNull()?.port).toBe("")
})



describe("Address.isLocal", () =>
{
    /** isLocal() takes a parsed URL; building it here keeps each row to the input that matters. */
    const isLocal = (input: string): boolean => Address.isLocal(new URL(input))


    it.each([
        ["the lowest address",  "http://10.0.0.0"],
        ["a typical address",   "http://10.10.10.10"],
        ["the highest address", "http://10.255.255.255"],
    ])("10.0.0.0/8: %s (%s) is local", (_name, input) =>
    {
        expect(isLocal(input)).toBe(true)
    })


    it.each([
        ["just below 10/8", "http://9.255.255.255"],
        ["just above 10/8", "http://11.0.0.0"],
    ])("%s (%s) is public", (_name, input) =>
    {
        expect(isLocal(input)).toBe(false)
    })


    it.each([
        ["the lowest address",  "http://172.16.0.0"],
        ["the highest address", "http://172.31.255.255"],
    ])("172.16.0.0/12: %s (%s) is local", (_name, input) =>
    {
        expect(isLocal(input)).toBe(true)
    })


    it.each([
        ["just below 172.16/12", "http://172.15.255.255"],
        ["just above 172.16/12", "http://172.32.0.0"],
    ])("%s (%s) is public", (_name, input) =>
    {
        expect(isLocal(input)).toBe(false)
    })


    it.each([
        ["the lowest address",  "http://192.168.0.0"],
        ["a typical address",   "http://192.168.0.247"],
        ["the highest address", "http://192.168.255.255"],
    ])("192.168.0.0/16: %s (%s) is local", (_name, input) =>
    {
        expect(isLocal(input)).toBe(true)
    })


    it.each([
        ["just below 192.168/16", "http://192.167.255.255"],
        ["just above 192.168/16", "http://192.169.0.0"],
    ])("%s (%s) is public", (_name, input) =>
    {
        expect(isLocal(input)).toBe(false)
    })


    it.each([
        ["loopback",            "http://127.0.0.1"],
        ["the top of loopback", "http://127.255.255.255"],
        ["link-local",          "http://169.254.0.1"],
    ])("%s (%s) is local", (_name, input) =>
    {
        expect(isLocal(input)).toBe(true)
    })


    it.each([
        ["just below loopback",   "http://126.255.255.255"],
        ["just above loopback",   "http://128.0.0.0"],
        ["just below link-local", "http://169.253.255.255"],
        ["just above link-local", "http://169.255.0.0"],
    ])("%s (%s) is public", (_name, input) =>
    {
        expect(isLocal(input)).toBe(false)
    })


    it.each([
        ["a public DNS server",                     "http://8.8.8.8"],
        ["another public address",                  "http://1.1.1.1"],
        ["shared address space (CGNAT, Tailscale)", "http://100.64.0.1"],
    ])("%s (%s) is public", (_name, input) =>
    {
        expect(isLocal(input)).toBe(false)
    })


    it("an IPv4 shorthand is judged by the address it resolves to (192.168.1 is 192.168.0.1)", () =>
    {
        expect(isLocal("http://192.168.1")).toBe(true)
    })


    it("an IPv4 part with a leading zero is octal to the URL parser (010.0.0.1 is 8.0.0.1, public)", () =>
    {
        expect(isLocal("http://010.0.0.1")).toBe(false)
    })


    it.each([
        ["IPv6 loopback",                      "http://[::1]"],
        ["unique local, fc prefix",            "http://[fc00::1]"],
        ["unique local, fd prefix",            "http://[fd12:3456::1]"],
        ["link-local, lowest (fe80)",          "http://[fe80::1]"],
        ["link-local, highest (febf)",         "http://[febf::1]"],
        ["an uppercase IPv6 link-local",       "http://[FE80::1]"],
    ])("%s (%s) is local", (_name, input) =>
    {
        expect(isLocal(input)).toBe(true)
    })


    it.each([
        ["just below link-local (fe7f)",                "http://[fe7f::1]"],
        ["just above link-local (fec0, deprecated)",    "http://[fec0::1]"],
        ["just below unique local (fbff)",              "http://[fbff::1]"],
        ["just above unique local (fe00)",              "http://[fe00::1]"],
        ["a global IPv6 address",                       "http://[2001:db8::1]"],
        ["an IPv4-mapped IPv6 address",                 "http://[::ffff:192.168.1.10]"],
    ])("%s (%s) is public", (_name, input) =>
    {
        expect(isLocal(input)).toBe(false)
    })


    it.each([
        ["localhost",                  "http://localhost"],
        ["uppercase localhost",        "http://LOCALHOST"],
        ["a single-label name",        "http://nas"],
        ["an mDNS name (.local)",      "http://nas.local"],
        ["a .lan name",                "http://server.lan"],
        ["a .home.arpa name",          "http://box.home.arpa"],
        ["an .internal name",          "http://svc.internal"],
        ["an uppercase .local name",   "http://NAS.LOCAL"],
    ])("%s (%s) is local", (_name, input) =>
    {
        expect(isLocal(input)).toBe(true)
    })


    it.each([
        ["a public domain",                          "http://example.com"],
        ["a local suffix in the middle of a domain", "http://nas.local.example.com"],
        ["localhost as a subdomain",                 "http://localhost.example.com"],
        ["a suffix without its dot (mylan.com)",     "http://mylan.com"],
    ])("%s (%s) is public", (_name, input) =>
    {
        expect(isLocal(input)).toBe(false)
    })


    it.each([
        ["https and a port on a local address",  "https://192.168.0.247:7490", true],
        ["a port on a public domain",            "http://example.com:7490",    false],
        // eslint-disable-next-line @typescript-eslint/naming-convention
    ])("the scheme and port don't matter: %s (%s)", (_name, input, expected) =>
    {
        expect(isLocal(input)).toBe(expected)
    })
})

