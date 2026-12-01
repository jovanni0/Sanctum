import type { PingOutcome }   from "#lib/features/server-address/status-api.ts"
import type { StatusApi }     from "#lib/features/server-address/status-api.ts"
import      { expect }        from "vitest"
import      { vi }            from "vitest"
import      { it }            from "vitest"
import      { Address }       from "#lib/features/server-address/address.ts"
import      { ServerAddress } from "#lib/features/server-address/server-address.svelte.ts"



it(`a bad address sets the state to "invalid" and doesn't ping`, async () =>
{
    const status_api = { ping: vi.fn() } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check("http://")

    expect(checker.status.kind).toBe("invalid")
    expect(status_api.ping).not.toHaveBeenCalled()
})



it(`an offline device sets the state to "offline" and doesn't ping`, async () =>
{
    const isOnline   = vi.fn().mockReturnValue(false)
    const status_api = { ping: vi.fn() } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, isOnline)

    await checker.check("example.com")

    expect(checker.status.kind).toBe("offline")
    expect(isOnline).toHaveBeenCalledOnce()
    expect(status_api.ping).not.toHaveBeenCalled()
})


it(`a bad address while offline is "invalid"`, async () =>
{
    const isOnline   = vi.fn().mockReturnValue(false)
    const status_api = { ping: vi.fn() } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, isOnline)

    await checker.check("500.10")

    expect(checker.status.kind).toBe("invalid")
})


it(`pings the normalized origin of the input`, async () =>
{
    const address    = "example.com"
    const normalized = Address.parse(address)
    const status_api = { ping: vi.fn().mockResolvedValue({ kind: "sanctum", name: "NAS" }) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check(address)

    expect(status_api.ping).toHaveBeenCalledWith(normalized.getOrNull()?.origin)
})


it(`the state is "checking" while the ping is pending`, async () =>
{
    const ping       = Promise.withResolvers<PingOutcome>()
    const status_api = { ping: vi.fn().mockResolvedValue(ping.promise) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    const checking = checker.check("example.com")

    expect(checker.status.kind).toBe("checking")

    ping.resolve({ kind: "sanctum", name: "NAS" })
    await checking
})


it(`a successful ping sets "success" with the normalized origin and the server name`, async () =>
{
    const address    = "example.com"
    const normalized = Address.parse(address)
    const status_api = { ping: vi.fn().mockResolvedValue({ kind: "sanctum", name: "NAS" }) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check("example.com")

    expect(checker.status).toEqual({ kind: "success", server: { base_url: normalized.getOrNull()?.origin, name: "NAS" } })
})


it.each([
    { kind: "not-sanctum" },
    { kind: "app-outdated" },
    { kind: "server-outdated" },
    { kind: "unreachable" },
    { kind: "timeout" },
    { kind: "error" },
])(`each failed ping kind becomes the state with the same kind`, async (ping_response) =>
{
    const status_api = { ping: vi.fn().mockResolvedValue(ping_response) } as unknown as StatusApi
    const checker    = new ServerAddress(status_api, () => true)

    await checker.check("example.com")

    expect(checker.status).toEqual(ping_response)
})


it(`a slower earlier ping doesn't overwrite a newer result`, async () =>
{
    const first_ping  = Promise.withResolvers<PingOutcome>()
    const second_ping = Promise.withResolvers<PingOutcome>()
    const status_api  = { ping: vi.fn().mockResolvedValue(first_ping.promise).mockResolvedValue(second_ping.promise) } as unknown as StatusApi
    const checker     = new ServerAddress(status_api, () => true)

    const first_check  = checker.check("example1.com")
    const second_check = checker.check("example2.com")

    second_ping.resolve({ kind: "sanctum", name: "Second" })
    await second_check

    first_ping.resolve({ kind: "timeout" })
    await first_check

    expect(checker.status).toEqual({ kind: "success", server: { base_url: "http://example2.com", name: "Second" } })
})


it(`a bad address submitted during a ping stays "invalid" after the ping finishes`, async () =>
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
