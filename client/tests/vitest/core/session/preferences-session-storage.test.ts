import type { KeyValueStore }             from "#lib/core/session/preferences-session-storage.ts"
import      { PreferencesSessionStorage } from "#lib/core/session/preferences-session-storage.ts"
import      { Session } from "#lib/core/session/session.ts"
import      { it }      from "vitest"
import      { vi }      from "vitest"
import      { expect }  from "vitest"



const SESSION = Session.connected({ base_url: "http://10.0.0.5:7490", name: "NAS" })
const Mock =
{
    storeAndPlugin(value: string | null = null): { plugin: KeyValueStore, store: Map<string, string> }
    {
        const storage = value !== null ? new Map([["preferences-session", value]]) : new Map()
        const plugin = {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            get:    vi.fn(({ key }) => Promise.resolve({ value: storage.get(key) ?? null })),
            set:    vi.fn(({ key, value }) => { storage.set(key, value); return Promise.resolve() }),
            remove: vi.fn(({ key }) => { storage.delete(key); return Promise.resolve() }),
        }

        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        return { store: storage, plugin }
    }
}



it("nothing stored loads as \"none\"", async () =>
{
    const { plugin } = Mock.storeAndPlugin()
    const storage    = new PreferencesSessionStorage(plugin)

    const result = await storage.load()

    expect(result.kind).toBe("none")
})


it("a saved session loads back unchanged (save then load)", async () =>
{
    const { plugin } = Mock.storeAndPlugin()
    const storage    = new PreferencesSessionStorage(plugin)

    await storage.save(SESSION)
    const result = await storage.load()

    expect(result).toEqual(SESSION)
})


it("save stores the session in a { version, session } wrapper", async () =>
{
    const { plugin, store } = Mock.storeAndPlugin()
    const storage = new PreferencesSessionStorage(plugin)

    await storage.save(SESSION)

    expect([ ...store.keys() ]).toEqual([ "preferences-session" ])
    expect(JSON.parse(store.get("preferences-session") ?? "")).toEqual({ version: 1, session: SESSION })
})


it("another version loads as \"none\" and clears the storage", async () =>
{
    const { plugin, store } = Mock.storeAndPlugin(JSON.stringify({ version: 2, session: SESSION }))
    const storage = new PreferencesSessionStorage(plugin)

    const result = await storage.load()

    expect(result).toEqual({ kind: "none" })
    expect(store.size).toBe(0)
})


it("corrupted JSON loads as \"none\" instead of throwing and clears the storage", async () =>
{
    const { plugin, store } = Mock.storeAndPlugin("not json")
    const storage = new PreferencesSessionStorage(plugin)

    const result = await storage.load()

    expect(result).toEqual({ kind: "none" })
    expect(store.size).toBe(0)
})


it("a wrong shape with the right version loads as \"none\"", async () =>
{
    const { plugin, store } = Mock.storeAndPlugin(JSON.stringify({ version: 1, session: { other: "type" } }))
    const storage = new PreferencesSessionStorage(plugin)

    const result = await storage.load()

    expect(result).toEqual({ kind: "none" })
    expect(store.size).toBe(0)
})


it("clear removes the stored session", async () =>
{
    const { plugin, store } = Mock.storeAndPlugin(JSON.stringify({ version: 1, session: SESSION }))
    const storage = new PreferencesSessionStorage(plugin)

    expect(store.size).toBe(1)

    await storage.clear()

    expect(store.size).toBe(0)
})


it("valid JSON that isn't an object loads as \"none\"", async () =>
{
    const { plugin, store } = Mock.storeAndPlugin("null")
    const storage = new PreferencesSessionStorage(plugin)

    const result = await storage.load()

    expect(result).toEqual({ kind: "none" })
    expect(store.size).toBe(0)
})
