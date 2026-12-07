import type { SessionManager }          from "#lib/core/session/session-manager.ts"
import type { AccountResponse }         from "#lib/features/account/account-dtos.ts"
import      { PersistedSessionManager } from "#lib/core/session/persisted-session-manager.svelte.ts"
import      { MemorySessionStorage }    from "#lib/core/session/memory-session-storage.ts"
import      { Session }                 from "#lib/core/session/session.ts"
import      { expect }                  from "vitest"
import      { it }                      from "vitest"
import      { vi }                      from "vitest"



const SERVER  = { base_url: "http://10.0.0.5:7490", name: "NAS" }
const TOKEN   = "token"
const ACCOUNT = { id: "1", username: "1", display_name: "1", role: "USER", password_changed_at: "1", created_at: "1"} as AccountResponse

const SESSION_NONE          = Session.none()
const SESSION_CONNECTED     = Session.connected(SERVER)
const SESSION_AUTHENTICATED = Session.authenticated(SESSION_CONNECTED.server, TOKEN, ACCOUNT)

const Mock =
{
    storage(session: Session = Session.none())
    {
        return {
            load:  vi.fn().mockResolvedValue(session),
            save:  vi.fn<(session: Session) => Promise<void>>().mockResolvedValue(undefined),
            clear: vi.fn().mockResolvedValue(undefined)
        }
    }
}



it("create() restores the stored session", async () =>
{
    const storage = Mock.storage(SESSION_CONNECTED)

    const manager = await PersistedSessionManager.create(storage)

    expect(manager.current).toEqual(SESSION_CONNECTED)
})


it.each([
    SESSION_NONE, SESSION_CONNECTED, SESSION_AUTHENTICATED] as const
)("connect() from any state becomes \"connected\" with that server and drops a previous login", async (session: Session) =>
{
    const storage     = Mock.storage(session)
    const manager     = await PersistedSessionManager.create(storage)
    const new_session = { base_url: "localhost", name: "Test" }

    await manager.connect(new_session)

    expect(manager.current).toEqual(Session.connected(new_session))
})


it("signIn() while connected becomes \"authenticated\" on the same server", async () =>
{
    const storage = Mock.storage(SESSION_CONNECTED)
    const manager = await PersistedSessionManager.create(storage)

    await manager.signIn(SESSION_AUTHENTICATED.token, SESSION_AUTHENTICATED.user)

    expect(manager.current).toEqual(SESSION_AUTHENTICATED)
})


it("signIn() without a server throws", async () =>
{
    const storage = Mock.storage(SESSION_NONE)
    const manager = await PersistedSessionManager.create(storage)

    await expect(manager.signIn(SESSION_AUTHENTICATED.token, SESSION_AUTHENTICATED.user)).rejects.toThrow()
    expect(manager.current).toEqual(SESSION_NONE)
    expect(storage.save).not.toHaveBeenCalled()
})


it("signOut() while authenticated becomes \"connected\" and keeps the server", async () =>
{
    const storage = Mock.storage(SESSION_AUTHENTICATED)
    const manager = await PersistedSessionManager.create(storage)

    await manager.signOut()

    expect(manager.current).toEqual(SESSION_CONNECTED)
    expect(storage.save).toHaveBeenCalled()
})


it("signOut() while not authenticated changes nothing", async () =>
{
    const storage = Mock.storage(SESSION_CONNECTED)
    const manager = await PersistedSessionManager.create(storage)

    await manager.signOut()

    expect(manager.current).toEqual(SESSION_CONNECTED)
    expect(storage.save).not.toHaveBeenCalled()
})


it("disconnect() becomes \"none\" and clears the storage", async () =>
{
    const storage = Mock.storage(SESSION_CONNECTED)
    const manager = await PersistedSessionManager.create(storage)

    await manager.disconnect()

    expect(manager.current).toEqual(SESSION_NONE)
    expect(storage.clear).toHaveBeenCalled()
})


it.each([
    ["connect",    (m: SessionManager) => m.connect(SERVER)],
    ["signIn",     async (m: SessionManager) => { await m.connect(SERVER); await m.signIn(TOKEN, ACCOUNT) }],
    ["signOut",    async (m: SessionManager) => { await m.connect(SERVER); await m.signIn(TOKEN, ACCOUNT); await m.signOut() }],
    ["disconnect", async (m: SessionManager) => { await m.connect(SERVER); await m.disconnect() }],
])("%s is restored after a restart", async (_name, transition) =>
{
    const storage = new MemorySessionStorage()
    const manager = await PersistedSessionManager.create(storage)

    await transition(manager)

    const restarted = await PersistedSessionManager.create(storage)
    expect(restarted.current).toEqual(manager.current)
})


it("server and token follow the session through its states", async () =>
{
    const manager = await PersistedSessionManager.create(new MemorySessionStorage())

    expect(manager.server).toBeNull()
    expect(manager.token).toBeNull()

    await manager.connect(SERVER)
    expect(manager.server).toEqual(SERVER)
    expect(manager.token).toBeNull()

    await manager.signIn(TOKEN, ACCOUNT)
    expect(manager.server).toEqual(SERVER)
    expect(manager.token).toBe(TOKEN)

    await manager.signOut()
    expect(manager.token).toBeNull()
    expect(manager.server).toEqual(SERVER)
})
