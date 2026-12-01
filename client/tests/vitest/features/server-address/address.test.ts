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


it.each(["10.10.10.10", "example.com"])
("%s without a protocol gets http", (input) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
    expect(result.getOrNull()?.protocol).toBe("http:")
})


it.each(["http://10.10.10.10", "http://example.com"])
("%s maintains http protocol", (input) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
    expect(result.getOrNull()?.protocol).toBe("http:")
})


it.each(["https://10.10.10.10", "https://example.com"])
("%s maintains https protocol", (input) =>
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


it.each(["537.10.2.3", "examp le.test"])
("%s is rejected and returns none", (input) =>
{
    const result = Address.parse(input)

    expect(result.isNone()).toBe(true)
})


it("an empty input returns none", () =>
{
    const result = Address.parse("")

    expect(result.isNone()).toBe(true)
})


it.each(["ftp://10.10.10.0", "smb://example.com", "test://10.11.11.0"])
("%s with a scheme other than http or https returns none", (input) =>
{
    const result = Address.parse(input)

    expect(result.isNone()).toBe(true)
})


it.each(["10.10.10.10/", "example.com/"])
("%s with a trailing slash is accepted", (input) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
})


it.each(["10.10.10.10/test", "example.com/test"])
("%s containing a path returns none", (input) =>
{
    const result = Address.parse(input)

    expect(result.isNone()).toBe(true)
})


it.each(["10.10.10.10/?test=yes", "example.com/?test=yes"])
("%s containing a query returns none", (input) =>
{
    const result = Address.parse(input)

    expect(result.isNone()).toBe(true)
})


it.each(["10.10.10.10/test#yes", "example.com/test#yes"])
("%s containing a fragment returns none", (input) =>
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


it.each(["10.10.10.10", "example.com"])
("%s without a port gets no port added", (input) =>
{
    const result = Address.parse(input)

    expect(result.isSome()).toBe(true)
    expect(result.getOrNull()?.port).toBe("")
})
