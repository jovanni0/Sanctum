import type { PingOutcome }   from "#lib/features/server-address/status-api.ts"
import type { StatusApi }     from "#lib/features/server-address/status-api.ts"
import      { expect }        from "vitest"
import      { vi }            from "vitest"
import      { it }            from "vitest"
import      { Address }       from "#lib/features/server-address/address.ts"
import      { ServerAddress } from "#lib/features/server-address/server-address.svelte.ts"



it("a bad address sets the state to \"invalid\" and doesn't ping", async () =>
{
    const status_api = { ping: vi.fn() } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check("http://")

    expect(checker.status.kind).toBe("invalid")
    expect(status_api.ping).not.toHaveBeenCalled()
})



it("an offline device sets the state to \"offline\" and doesn't ping", async () =>
{
    const isOnline   = vi.fn().mockReturnValue(false)
    const status_api = { ping: vi.fn() } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, isOnline)

    await checker.check("example.com")

    expect(checker.status.kind).toBe("offline")
    expect(isOnline).toHaveBeenCalledOnce()
    expect(status_api.ping).not.toHaveBeenCalled()
})


it("a bad address while offline is \"invalid\"", async () =>
{
    const isOnline   = vi.fn().mockReturnValue(false)
    const status_api = { ping: vi.fn() } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, isOnline)

    await checker.check("500.10")

    expect(checker.status.kind).toBe("invalid")
})


it("pings the normalized origin of the input", async () =>
{
    const address    = "example.com"
    const normalized = Address.parse(address)
    const status_api = { ping: vi.fn().mockResolvedValue({ kind: "sanctum", name: "NAS" }) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check(address)

    expect(status_api.ping).toHaveBeenCalledWith(normalized.getOrNull()?.origin)
})


it("the state is \"checking\" while the ping is pending", async () =>
{
    const ping       = Promise.withResolvers<PingOutcome>()
    const status_api = { ping: vi.fn().mockResolvedValue(ping.promise) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    const checking = checker.check("example.com")

    expect(checker.status.kind).toBe("checking")

    ping.resolve({ kind: "sanctum", name: "NAS" })
    await checking
})


it("a successful ping sets \"success\" with the normalized origin and the server name", async () =>
{
    const address    = "192.168.1.100"
    const normalized = Address.parse(address)
    const status_api = { ping: vi.fn().mockResolvedValue({ kind: "sanctum", name: "NAS" }) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check(address)

    expect(checker.status).toEqual({ kind: "success", server: { base_url: normalized.getOrNull()?.origin, name: "NAS" } })
})


it.each([
    { kind: "not-sanctum" },
    { kind: "app-outdated" },
    { kind: "server-outdated" },
    { kind: "unreachable" },
    { kind: "timeout" },
    { kind: "error" },
])("each failed ping kind becomes the state with the same kind", async (ping_response) =>
{
    const status_api = { ping: vi.fn().mockResolvedValue(ping_response) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check("example.com")

    expect(checker.status).toEqual(ping_response)
})


it("a slower earlier ping doesn't overwrite a newer result", async () =>
{
    const first_ping  = Promise.withResolvers<PingOutcome>()
    const second_ping = Promise.withResolvers<PingOutcome>()
    const status_api  = { ping: vi.fn().mockResolvedValue(first_ping.promise).mockResolvedValue(second_ping.promise) } as unknown as StatusApi
    const checker     = new ServerAddress(status_api, () => true)

    const first_check  = checker.check("https://example1.com")
    const second_check = checker.check("https://example2.com")

    second_ping.resolve({ kind: "sanctum", name: "Second" })
    await second_check

    first_ping.resolve({ kind: "timeout" })
    await first_check

    expect(checker.status).toEqual({ kind: "success", server: { base_url: "https://example2.com", name: "Second" } })
})


it("a bad address submitted during a ping stays \"invalid\" after the ping finishes", async () =>
{
    const ping        = Promise.withResolvers<PingOutcome>()
    const status_api  = { ping: vi.fn().mockResolvedValue(ping.promise) } as unknown as StatusApi
    const checker     = new ServerAddress(status_api, () => true)

    const first_check  = checker.check("example1.com")
    await checker.check("500.10")

    ping.resolve({ kind: "sanctum", name: "NAS" })
    await first_check

    expect(checker.status).toEqual({ kind: "invalid" })
})


it("a public address using \"http\" sets the state to \"public-http\" and stores the server info", async () =>
{
    const status_api = { ping: vi.fn().mockResolvedValue({ kind: "sanctum", name: "NAS" }) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check("http://example.com")

    expect(status_api.ping).toHaveBeenCalledWith("http://example.com")
    expect(checker.status).toEqual({ kind: "public-http", server: { base_url: "http://example.com", name: "NAS" } })
})



it.each([
    { protocol: "http",  type: "private", address: "192.168.1.0" },
    { protocol: "https", type: "private", address: "192.168.1.0" },
    { protocol: "https", type: "public",  address: "example.com" },
])("a $type address using \"$protocol\" sets the state to \"success\" and stores the server info", async ({ protocol, address }) =>
{
    const url        = `${protocol}://${address}`
    const status_api = { ping: vi.fn().mockResolvedValue({ kind: "sanctum", name: "NAS" }) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check(url)

    expect(checker.status).toEqual({ kind: "success", server: { base_url: url, name: "NAS" } })
})


it("a public \"http\" address that doesn't answer is \"unreachable\", not \"public-http\"", async () =>
{
    const status_api = { ping: vi.fn().mockResolvedValue({ kind: "unreachable" }) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check("http://example.com")

    expect(checker.status).toEqual({ kind: "unreachable" })
})
