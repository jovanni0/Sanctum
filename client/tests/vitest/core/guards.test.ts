import type { Guarded }   from "#lib/core/guards.ts"
import      { describe }  from "vitest"
import      { expect }    from "vitest"
import      { expectTypeOf } from "vitest"
import      { it }        from "vitest"
import      { Guard }     from "#lib/core/guards.ts"



interface ServerInfo
{
    base_url: string
    name:     string
}

interface Account
{
    id:    string
    role:  "USER" | "ADMIN"
    note?: string
}

type Session =
    | { kind: "none" }
    | { kind: "connected", server: ServerInfo }


const isServerInfo = Guard.object<ServerInfo>({
    base_url: Guard.string,
    name:     Guard.string,
})

const isAccount = Guard.object<Account>({
    id:   Guard.string,
    role: Guard.oneOf(Guard.literal("USER"), Guard.literal("ADMIN")),
    note: Guard.optional(Guard.string),
})

const isSession: (value: unknown) => value is Session = Guard.oneOf(
    Guard.object<{ kind: "none" }>({ kind: Guard.literal("none") }),
    Guard.object<{ kind: "connected", server: ServerInfo }>({ kind: Guard.literal("connected"), server: isServerInfo }),
)



describe("Guard.record", () =>
{
    it.each([
        ["an empty object",  {}],
        ["an object",        { a: 1 }],
    ])("accepts %s", (_name, value) =>
    {
        expect(Guard.record(value)).toBe(true)
    })


    it.each([
        ["null",      null],
        ["undefined", undefined],
        ["an array",  []],
        ["a string",  "x"],
        ["a number",  1],
    ])("rejects %s", (_name, value) =>
    {
        expect(Guard.record(value)).toBe(false)
    })
})



describe("Guard.string / Guard.number / Guard.boolean", () =>
{
    it.each(["", "text"])("string accepts %j", (value) =>
    {
        expect(Guard.string(value)).toBe(true)
    })


    it.each([0, 1, null, undefined, {}, []])("string rejects %j", (value) =>
    {
        expect(Guard.string(value)).toBe(false)
    })


    it.each([0, -1, 3.5])("number accepts %j", (value) =>
    {
        expect(Guard.number(value)).toBe(true)
    })


    it.each([
        ["NaN",              Number.NaN],
        ["Infinity",         Number.POSITIVE_INFINITY],
        ["a numeric string", "1"],
        ["null",             null],
    ])("number rejects %s", (_name, value) =>
    {
        expect(Guard.number(value)).toBe(false)
    })


    it.each([true, false])("boolean accepts %j", (is_value) =>
    {
        expect(Guard.boolean(is_value)).toBe(true)
    })


    it.each([0, 1, "true", null])("boolean rejects %j", (value) =>
    {
        expect(Guard.boolean(value)).toBe(false)
    })
})



describe("Guard.literal", () =>
{
    it("accepts exactly its value", () =>
    {
        expect(Guard.literal("connected")("connected")).toBe(true)
        expect(Guard.literal(1)(1)).toBe(true)
        expect(Guard.literal(false)(false)).toBe(true)
    })


    it.each([
        ["another string",       "none"],
        ["a different case",     "CONNECTED"],
        ["a non-string",         1],
    ])("rejects %s", (_name, value) =>
    {
        expect(Guard.literal("connected")(value)).toBe(false)
    })


    it("doesn't convert types: the number 1 isn't the string '1'", () =>
    {
        expect(Guard.literal(1)("1")).toBe(false)
    })
})



describe("Guard.optional / Guard.nullable", () =>
{
    it("optional accepts undefined and what the inner guard accepts", () =>
    {
        const guard = Guard.optional(Guard.string)

        expect(guard(undefined)).toBe(true)
        expect(guard("x")).toBe(true)
    })


    it("optional rejects null and what the inner guard rejects", () =>
    {
        const guard = Guard.optional(Guard.string)

        expect(guard(null)).toBe(false)
        expect(guard(1)).toBe(false)
    })


    it("nullable accepts null and what the inner guard accepts", () =>
    {
        const guard = Guard.nullable(Guard.string)

        expect(guard(null)).toBe(true)
        expect(guard("x")).toBe(true)
    })


    it("nullable rejects undefined and what the inner guard rejects", () =>
    {
        const guard = Guard.nullable(Guard.string)

        expect(guard(undefined)).toBe(false)
        expect(guard(1)).toBe(false)
    })
})



describe("Guard.arrayOf", () =>
{
    const strings = Guard.arrayOf(Guard.string)


    it("accepts an empty array", () =>
    {
        expect(strings([])).toBe(true)
    })


    it("accepts an array whose every element passes", () =>
    {
        expect(strings(["a", "b"])).toBe(true)
    })


    it("rejects an array with one bad element", () =>
    {
        expect(strings(["a", 1, "c"])).toBe(false)
    })


    it.each([
        ["an object with numeric keys", { 0: "a", length: 1 }],
        ["a string",                    "ab"],
        ["null",                        null],
    ])("rejects %s", (_name, value) =>
    {
        expect(strings(value)).toBe(false)
    })


    it("nests: an array of objects", () =>
    {
        const servers = Guard.arrayOf(isServerInfo)

        expect(servers([{ base_url: "http://x", name: "A" }])).toBe(true)
        expect(servers([{ base_url: "http://x" }])).toBe(false)
    })
})



describe("Guard.object", () =>
{
    it("accepts an object whose properties all pass", () =>
    {
        expect(isServerInfo({ base_url: "http://x", name: "NAS" })).toBe(true)
    })


    it("accepts extra properties", () =>
    {
        expect(isServerInfo({ base_url: "http://x", name: "NAS", extra: true })).toBe(true)
    })


    it("rejects a missing property", () =>
    {
        expect(isServerInfo({ base_url: "http://x" })).toBe(false)
    })


    it("rejects a property of the wrong type", () =>
    {
        expect(isServerInfo({ base_url: 1, name: "NAS" })).toBe(false)
    })


    it.each([
        ["null",     null],
        ["an array", []],
        ["a string", "x"],
    ])("rejects %s", (_name, value) =>
    {
        expect(isServerInfo(value)).toBe(false)
    })


    it("accepts an object without an optional property wrapped in Guard.optional", () =>
    {
        expect(isAccount({ id: "1", role: "USER" })).toBe(true)
    })


    it("accepts an optional property that is present and valid", () =>
    {
        expect(isAccount({ id: "1", role: "USER", note: "hi" })).toBe(true)
    })


    it("rejects an optional property that is present but invalid", () =>
    {
        expect(isAccount({ id: "1", role: "USER", note: 5 })).toBe(false)
    })


    it("rejects a literal property outside its union", () =>
    {
        expect(isAccount({ id: "1", role: "admin" })).toBe(false)
    })


    it("trap: a plain guard on an optional property rejects objects without it", () =>
    {
        const strict = Guard.object<Account>({
            id:   Guard.string,
            role: Guard.oneOf(Guard.literal("USER"), Guard.literal("ADMIN")),
            note: Guard.string,         // compiles, but should be Guard.optional(Guard.string)
        })

        expect(strict({ id: "1", role: "USER" })).toBe(false)
    })


    it("nests: an object inside an object", () =>
    {
        const isConnected = Guard.object<{ server: ServerInfo }>({ server: isServerInfo })

        expect(isConnected({ server: { base_url: "http://x", name: "NAS" } })).toBe(true)
        expect(isConnected({ server: { base_url: "http://x" } })).toBe(false)
    })
})



describe("Guard.oneOf", () =>
{
    it("accepts a value that matches any of the guards", () =>
    {
        expect(isSession({ kind: "none" })).toBe(true)
        expect(isSession({ kind: "connected", server: { base_url: "http://x", name: "NAS" } })).toBe(true)
    })


    it("rejects a value that matches none of the guards", () =>
    {
        expect(isSession({ kind: "authenticated" })).toBe(false)
    })


    it("rejects a known kind with the wrong fields for that kind", () =>
    {
        expect(isSession({ kind: "connected" })).toBe(false)
    })


    it("with no guards, rejects everything", () =>
    {
        expect(Guard.oneOf()("anything")).toBe(false)
    })
})



describe("compile-time checks (verified by svelte-check / tsc, not at runtime)", () =>
{
    it("a guard narrows unknown to its type", () =>
    {
        const value: unknown = { base_url: "http://x", name: "NAS" }

        if (isServerInfo(value))
        {
            expectTypeOf(value).toEqualTypeOf<ServerInfo>()
        }

        expectTypeOf<Guarded<typeof isAccount>>().toEqualTypeOf<Account>()
        expectTypeOf<Guarded<typeof isSession>>().toEqualTypeOf<Session>()
    })


    it("the shape must match the interface", () =>
    {
        // @ts-expect-error a property is missing from the shape
        Guard.object<ServerInfo>({ base_url: Guard.string })

        // @ts-expect-error the shape has a property the interface doesn't
        Guard.object<ServerInfo>({ base_url: Guard.string, name: Guard.string, extra: Guard.string })

        // @ts-expect-error Guard.string is too wide for a literal union
        Guard.object<Account>({ id: Guard.string, role: Guard.string, note: Guard.optional(Guard.string) })

        expect(true).toBe(true)
    })
})
