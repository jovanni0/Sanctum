import type { NativeDiscovery }      from "#lib/features/discovery/native-discovery-plugin.ts"
import type { PluginListenerHandle } from "@capacitor/core"
import type { Mock }                 from "vitest"
import      { expect }               from "vitest"
import      { it }                   from "vitest"
import      { beforeEach }           from "vitest"
import      { afterEach }            from "vitest"
import      { vi }                   from "vitest"
import      { describe }             from "vitest"
import      { NetworkDiscovery }     from "#lib/features/discovery/network-discovery.svelte.ts"



const CONFIG = {
    broadcast_interval_ms: 2000,
    broadcast_count:       5
}
const SERVER: NativeDiscovery.Server = {
    host:  "example.com",
    port:  1000,
    name:  "Test",
    https: true
}
const Mock =
{
    complete(): {
        plugin:    NativeDiscovery.Plugin
        open:      Mock<NativeDiscovery.Plugin["open"]>
        broadcast: Mock<NativeDiscovery.Plugin["broadcast"]>
        close:     Mock<NativeDiscovery.Plugin["close"]>
        remove:    Mock<() => Promise<void>>
        reply:     (server: NativeDiscovery.Server) => void
    }
    {
        let handler: ((server: NativeDiscovery.Server) => void) | null = null

        const open        = vi.fn<NativeDiscovery.Plugin["open"]>().mockResolvedValue()
        const close       = vi.fn<NativeDiscovery.Plugin["close"]>().mockResolvedValue()
        const broadcast   = vi.fn<NativeDiscovery.Plugin["broadcast"]>().mockResolvedValue()
        const remove      = vi.fn<() => Promise<void>>().mockResolvedValue()
        const addListener = vi.fn((_, listener) =>
        {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            handler = listener
            return Promise.resolve({ remove })
        })

        return {
            plugin: { open, close, broadcast, addListener },
            open,
            close,
            broadcast,
            remove,
            reply: (server) => { handler?.(server) },
        }
    }
}


/**
 *  Converts a server to an identifier.
 */
function serverToAddress(server: NativeDiscovery.Server): string
{
    return `${server.https ? "https://" : "http://"}${server.host}:${server.port.toString()}`
}



beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })



describe("start scanning", () =>
{
    it("the status is \"scanning\" once the plugin is open", async () =>
    {
        const { plugin } = Mock.complete()
        const discovery  = new NetworkDiscovery(plugin, CONFIG)

        await discovery.start()

        expect(discovery.status).toBe("scanning")
    })


    it("opens the plugin and adds a listener", async () =>
    {
        const { plugin } = Mock.complete()
        const discovery  = new NetworkDiscovery(plugin, CONFIG)

        await discovery.start()

        expect(plugin.open).toHaveBeenCalled()
        expect(plugin.addListener).toHaveBeenCalled()
    })


    it("broadcasts right away, then every interval, broadcast_count times in total", async () =>
    {
        const { plugin } = Mock.complete()
        const discovery  = new NetworkDiscovery(plugin, CONFIG)

        await discovery.start()
        await vi.advanceTimersByTimeAsync(0)

        expect(plugin.broadcast).toHaveBeenCalledOnce()

        await vi.advanceTimersByTimeAsync(CONFIG.broadcast_interval_ms)

        expect(plugin.broadcast).toHaveBeenCalledTimes(2)

        await vi.advanceTimersByTimeAsync(CONFIG.broadcast_interval_ms * CONFIG.broadcast_count)

        expect(plugin.broadcast).toHaveBeenCalledTimes(CONFIG.broadcast_count)
    })


    it("after the last interval the status is \"finished\", the listener is removed and the plugin is closed", async () =>
    {
        const { plugin, close } = Mock.complete()
        const discovery          = new NetworkDiscovery(plugin, CONFIG)

        await discovery.start()
        const closes_before = close.mock.calls.length

        await vi.advanceTimersByTimeAsync(CONFIG.broadcast_count * CONFIG.broadcast_interval_ms)

        expect(close.mock.calls.length).toBeGreaterThan(closes_before)
    })


    it("no broadcasts happen after the scan has finished", async () =>
    {
        const { plugin, broadcast } = Mock.complete()
        const discovery             = new NetworkDiscovery(plugin, CONFIG)

        await discovery.start()
        await vi.advanceTimersByTimeAsync(CONFIG.broadcast_count * CONFIG.broadcast_interval_ms)

        const calls_at_finish = broadcast.mock.calls.length

        await vi.advanceTimersByTimeAsync(60_000)

        expect(broadcast).toHaveBeenCalledTimes(calls_at_finish)
    })


    it("a failed broadcast doesn't stop the scan", async () =>
    {
        const { plugin, broadcast } = Mock.complete()
        const discovery             = new NetworkDiscovery(plugin, CONFIG)
        broadcast.mockRejectedValueOnce(new Error("socket error"))

        await discovery.start()
        await vi.advanceTimersByTimeAsync(10)

        expect(broadcast).toHaveBeenCalledOnce()
        expect(discovery.status).toBe("scanning")

        await vi.advanceTimersByTimeAsync(CONFIG.broadcast_interval_ms)
        expect(broadcast).toHaveBeenCalledTimes(2)
    })


    it("an open() failing with NO_WIFI sets \"no-wifi\" and doesn't broadcast", async () =>
    {
        const { plugin, open, broadcast } = Mock.complete()
        const discovery = new NetworkDiscovery(plugin, CONFIG)
        open.mockRejectedValue({ code: "NO_WIFI" })

        await discovery.start()
        await vi.advanceTimersByTimeAsync(0)

        expect(open).toHaveBeenCalledOnce()
        expect(discovery.status).toBe("no-wifi")

        await vi.advanceTimersByTimeAsync(CONFIG.broadcast_count * CONFIG.broadcast_interval_ms)

        expect(broadcast).not.toHaveBeenCalled()
        expect(plugin.addListener).not.toHaveBeenCalled()
    })


    it("an open() failing with another error sets \"error\"", async () =>
    {
        const { plugin, open } = Mock.complete()
        const discovery        = new NetworkDiscovery(plugin, CONFIG)
        open.mockRejectedValue({ code: "BAD_ERROR" })

        await discovery.start()
        await vi.advanceTimersByTimeAsync(0)

        expect(open).toHaveBeenCalledOnce()
        expect(discovery.status).toBe("error")
    })


    it("starting again clears the previous servers", async () =>
    {
        const { plugin, reply } = Mock.complete()
        const discovery         = new NetworkDiscovery(plugin, CONFIG)

        await discovery.start()
        reply({ host: "example.com", port: 1000, name: "Test", https: false })

        await vi.advanceTimersByTimeAsync(CONFIG.broadcast_count * CONFIG.broadcast_interval_ms)
        expect(discovery.servers.length).toBe(1)
        expect(discovery.status).toBe("finished")

        await discovery.start()
        await vi.advanceTimersByTimeAsync(0)
        expect(discovery.servers.length).toBe(0)
    })


    it("the status doesn't become \"scanning\" while open() is pending", async () =>
    {
        const { plugin, open } = Mock.complete()
        // eslint-disable-next-line @typescript-eslint/no-invalid-void-type
        const opening = Promise.withResolvers<void>()
        open.mockReturnValue(opening.promise)

        const discovery = new NetworkDiscovery(plugin, CONFIG)
        const starting  = discovery.start()
        await vi.waitFor(() => { expect(open).toHaveBeenCalled() })

        expect(discovery.status).toBe("idle")

        opening.resolve()
        await starting
        expect(discovery.status).toBe("scanning")
    })


    it("an open() failing with NO_WIFI goes straight to \"no-wifi\", never \"scanning\"", async () =>
    {
        const { plugin, open } = Mock.complete()
        // eslint-disable-next-line @typescript-eslint/no-invalid-void-type
        const opening = Promise.withResolvers<void>()
        open.mockReturnValue(opening.promise)

        const discovery = new NetworkDiscovery(plugin, CONFIG)
        const starting  = discovery.start()
        await vi.waitFor(() => { expect(open).toHaveBeenCalled() })

        expect(discovery.status).not.toBe("scanning")

        opening.reject({ code: "NO_WIFI" })
        await starting
        expect(discovery.status).toBe("no-wifi")
    })
})


describe("servers found", () =>
{
    it("a reply appears in the list right away, with host:port as its address", async () =>
    {
        const { plugin, reply } = Mock.complete()
        const discovery         = new NetworkDiscovery(plugin, CONFIG)
        const address           = serverToAddress(SERVER)

        await discovery.start()
        reply(SERVER)

        expect(discovery.servers).toEqual([{ id: address, name: SERVER.name, address }])
    })


    it("the same host and port twice appears once", async () =>
    {
        const { plugin, reply } = Mock.complete()
        const discovery         = new NetworkDiscovery(plugin, CONFIG)
        const address           = serverToAddress(SERVER)

        await discovery.start()
        reply(SERVER)

        expect(discovery.servers).toEqual([{ id: address, name: SERVER.name, address }])

        reply(SERVER)

        expect(discovery.servers).toEqual([{ id: address, name: SERVER.name, address }])
    })


    it("the same host on another port appears twice", async () =>
    {
        const server_1 = { ...SERVER, port: SERVER.port + 1 }
        const server_2 = { ...SERVER, port: SERVER.port + 2 }
        const { plugin, reply } = Mock.complete()
        const discovery = new NetworkDiscovery(plugin, CONFIG)

        await discovery.start()
        reply(server_1)

        expect(discovery.servers).toEqual([
            { id: serverToAddress(server_1), name: server_1.name, address: serverToAddress(server_1) }
        ])

        reply(server_2)

        expect(discovery.servers).toEqual([
            { id: serverToAddress(server_1), name: server_1.name, address: serverToAddress(server_1) },
            { id: serverToAddress(server_2), name: server_2.name, address: serverToAddress(server_2) }
        ])
    })


    it("a reply that arrives after stop() is ignored", async () =>
    {
        const { plugin, reply } = Mock.complete()
        const discovery         = new NetworkDiscovery(plugin, CONFIG)

        await discovery.start()
        await discovery.stop()
        reply(SERVER)

        expect(discovery.servers.length).toBe(0)
    })
})


describe("stop", () =>
{
    it("sets \"idle\", removes the listener and closes the plugin", async () =>
    {
        const { plugin, close, remove } = Mock.complete()
        const discovery = new NetworkDiscovery(plugin, CONFIG)

        await discovery.start()

        expect(discovery.status).toBe("scanning")

        await discovery.stop()

        expect(discovery.status).toBe("idle")
        expect(close).toHaveBeenCalled()
        expect(remove).toHaveBeenCalledOnce()
    })


    it("no broadcasts happen after stop()", async () =>
    {
        const { plugin, broadcast } = Mock.complete()
        const discovery             = new NetworkDiscovery(plugin, CONFIG)

        await discovery.start()
        await discovery.stop()

        const calls_at_stop = broadcast.mock.calls.length

        await vi.advanceTimersByTimeAsync(60_000)

        expect(broadcast).toHaveBeenCalledTimes(calls_at_stop)
    })

    it("stop() while open() is pending: no listener is added and nothing is broadcast", async () =>
    {
        const { plugin, open, broadcast } = Mock.complete()
        // eslint-disable-next-line @typescript-eslint/no-invalid-void-type
        const opening = Promise.withResolvers<void>()
        open.mockReturnValue(opening.promise)

        const discovery = new NetworkDiscovery(plugin, CONFIG)
        const starting  = discovery.start()
        await vi.waitFor(() => { expect(open).toHaveBeenCalled() })     // start() is now waiting for open()

        await discovery.stop()

        opening.resolve()                                               // open() finishes after the stop
        await starting
        await vi.advanceTimersByTimeAsync(CONFIG.broadcast_count * CONFIG.broadcast_interval_ms)

        expect(plugin.addListener).not.toHaveBeenCalled()
        expect(broadcast).not.toHaveBeenCalled()
        expect(discovery.status).toBe("idle")
    })


    it("stop() while the listener is being added: the listener is removed again", async () =>
    {
        const { plugin, remove, broadcast } = Mock.complete()
        const adding = Promise.withResolvers<PluginListenerHandle>()
        vi.mocked(plugin.addListener).mockReturnValueOnce(adding.promise)

        const discovery = new NetworkDiscovery(plugin, CONFIG)
        const starting  = discovery.start()
        await vi.waitFor(() => { expect(plugin.addListener).toHaveBeenCalled() })   // waiting for addListener()

        await discovery.stop()

        adding.resolve({ remove })                                      // the handle arrives after the stop
        await starting
        await vi.advanceTimersByTimeAsync(CONFIG.broadcast_count * CONFIG.broadcast_interval_ms)

        expect(remove).toHaveBeenCalledOnce()
        expect(broadcast).not.toHaveBeenCalled()
        expect(discovery.status).toBe("idle")
    })
})
