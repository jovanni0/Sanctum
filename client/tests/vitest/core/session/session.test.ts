import type { Guarded }         from "#lib/core/guards.ts"
import type { AccountResponse } from "#lib/features/account/account-dtos.ts"
import      { describe }        from "vitest"
import      { expect }          from "vitest"
import      { expectTypeOf }    from "vitest"
import      { it }              from "vitest"
import      { Session }         from "#lib/core/session/session.ts"



const SERVER: Session.ServerInfo = { base_url: "http://10.0.0.5:7490", name: "NAS" }
const TOKEN                      = "jwt-token"
const ACCOUNT: AccountResponse   = {
    id:                   "00000000-0000-0000-0000-000000000001",
    username:             "reader",
    display_name:         "Reader",
    role:                 "USER",
    password_changed_at:  "2026-01-01T00:00:00Z",
    created_at:           "2026-01-01T00:00:00Z",
    status:               "ACTIVE",
    must_change_password: false,
}



describe("Session.isServerInfo", () =>
{
    it("accepts a server with a base_url and a name", () =>
    {
        expect(Session.isServerInfo(SERVER)).toBe(true)
    })


    it.each([
        ["without a name",             { base_url: SERVER.base_url }],
        ["without a base_url",         { name: SERVER.name }],
        ["with a non-string base_url", { base_url: 7490, name: SERVER.name }],
        ["that is null",               null],
        ["that is a string",           SERVER.base_url],
    ])("rejects a server %s", (_name, value) =>
    {
        expect(Session.isServerInfo(value)).toBe(false)
    })
})



describe("Session.isSession: each variant", () =>
{
    it("accepts a none session", () =>
    {
        expect(Session.is({ kind: "none" })).toBe(true)
    })


    it("accepts a connected session", () =>
    {
        expect(Session.is({ kind: "connected", server: SERVER })).toBe(true)
    })


    it("accepts an authenticated session", () =>
    {
        expect(Session.is({ kind: "authenticated", server: SERVER, token: TOKEN, user: ACCOUNT })).toBe(true)
    })


    it.each([
        ["none",          Session.none()],
        ["connected",     Session.connected(SERVER)],
        ["authenticated", Session.authenticated(SERVER, TOKEN, ACCOUNT)],
    ])("accepts what Session.%s() builds", (_name, session) =>
    {
        expect(Session.is(session)).toBe(true)
    })


    it("accepts extra properties, e.g. from a newer app version", () =>
    {
        expect(Session.is({ kind: "connected", server: SERVER, added_later: true })).toBe(true)
    })
})



describe("Session.isSession: rejected values", () =>
{
    it.each([
        ["without a kind",     { server: SERVER }],
        ["with an unknown kind", { kind: "expired", server: SERVER }],
        ["with a kind of the wrong type", { kind: 1 }],
    ])("rejects a session %s", (_name, value) =>
    {
        expect(Session.is(value)).toBe(false)
    })


    it.each([
        ["without a server",          { kind: "connected" }],
        ["with an invalid server",    { kind: "connected", server: { base_url: 7490, name: "NAS" } }],
    ])("rejects a connected session %s", (_name, value) =>
    {
        expect(Session.is(value)).toBe(false)
    })


    it.each([
        ["without a token",                { kind: "authenticated", server: SERVER, user: ACCOUNT }],
        ["with a non-string token",        { kind: "authenticated", server: SERVER, token: 1, user: ACCOUNT }],
        ["without a user",                 { kind: "authenticated", server: SERVER, token: TOKEN }],
        ["without a server",               { kind: "authenticated", token: TOKEN, user: ACCOUNT }],
        ["with a user missing a field",    { kind: "authenticated", server: SERVER, token: TOKEN, user: { ...ACCOUNT, username: undefined } }],
        ["with a user of an unknown role", { kind: "authenticated", server: SERVER, token: TOKEN, user: { ...ACCOUNT, role: "OWNER" } }],
        ["with a lowercase role",          { kind: "authenticated", server: SERVER, token: TOKEN, user: { ...ACCOUNT, role: "user" } }],
    ])("rejects an authenticated session %s", (_name, value) =>
    {
        expect(Session.is(value)).toBe(false)
    })


    it.each([
        ["null",      null],
        ["undefined", undefined],
        ["a string",  "connected"],
        ["an array",  [{ kind: "none" }]],
    ])("rejects %s", (_name, value) =>
    {
        expect(Session.is(value)).toBe(false)
    })


    it("rejects the old flat format { base_url, token }", () =>
    {
        expect(Session.is({ base_url: SERVER.base_url, server_name: "NAS", token: TOKEN })).toBe(false)
    })
})



describe("Session.isSession: completeness (checked by svelte-check / tsc)", () =>
{
    it("the guard covers exactly the Session type: a missing variant fails `pnpm check`", () =>
    {
        expectTypeOf<Guarded<typeof Session.is>>().toEqualTypeOf<Session>()
    })
})
