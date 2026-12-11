import type { ServerClient }            from "#lib/core/http/server-client.ts"
import type { RequestOptions }          from "#lib/core/http/http-client.ts"
import type { AccountResponse }         from "#lib/features/account/account-dtos.ts"
import type { Guard }                   from "#lib/core/guards.ts"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"
import      { Fake }                    from "#lib/dev/fake.ts"



export interface DisplayNameScenario
{
    slug:     string
    name:     string
    delay_ms: number
    online?:  boolean
    update:
        | "check"                   // accepts the name like the real server
        | "display-name-invalid"    // the server's rules reject what the client allowed
        | "unreachable"
        | "timeout"
        | "server-error"
        | "not-json"
    display_name?: string           // what the gallery types; unset keeps the current name
    submit?:       boolean          // whether the gallery presses Save; defaults to true
}



export const FAKE_ACCOUNT: AccountResponse = {
    id:                   "00000000-0000-0000-0000-000000000001",
    username:             "johndoe",
    display_name:         "Big Bad John",
    role:                 "ADMIN",
    password_changed_at:  "2026-09-01T00:00:00Z",
    created_at:           "2025-05-10T00:00:00Z",
    status:               "ACTIVE",
    must_change_password: false,
}

export const DISPLAY_NAME_SCENARIOS: DisplayNameScenario[] = [
    { slug: "idle",                 name: "idle: unchanged, Save disabled",           delay_ms: 0,    update: "check", submit: false },
    { slug: "edited",               name: "idle: edited, not saved yet",              delay_ms: 0,    update: "check", submit: false, display_name: "Johnny" },
    { slug: "edited-spaces",        name: "idle: only spaces added (unchanged)",      delay_ms: 0,    update: "check", submit: false, display_name: "  Big Bad John " },
    { slug: "success",              name: "success: saved",                           delay_ms: 700,  update: "check", display_name: "Johnny" },
    { slug: "slow",                 name: "saving: slow server (4 s)",                delay_ms: 4000, update: "check", display_name: "Johnny" },

    // local validation
    { slug: "empty",                name: "invalid: empty",                           delay_ms: 0,    update: "check", display_name: "" },
    { slug: "blank",                name: "invalid: only spaces",                     delay_ms: 0,    update: "check", display_name: "    " },
    { slug: "too-long",             name: "invalid: too-long (33)",                   delay_ms: 0,    update: "check", display_name: "Johnny is the best guy ever heheh" },
    { slug: "control",              name: "invalid: control character",               delay_ms: 0,    update: "check", display_name: "Big\u0007John" },
    { slug: "emoji-limit",          name: "valid: 31 letters + family emoji (= 32)",  delay_ms: 0,    update: "check", submit: false, display_name: "a".repeat(31) + "👨‍👩‍👧" },

    // server answers
    { slug: "display-name-invalid", name: "display-name-invalid: server rejects it",  delay_ms: 600,  update: "display-name-invalid", display_name: "Johnny" },
    { slug: "unreachable",          name: "unreachable: server down",                 delay_ms: 300,  update: "unreachable",          display_name: "Johnny" },
    { slug: "timeout",              name: "timeout: no answer",                       delay_ms: 0,    update: "timeout",              display_name: "Johnny" },
    { slug: "server-error",         name: "error: server error (500)",                delay_ms: 500,  update: "server-error",         display_name: "Johnny" },
    { slug: "not-json",             name: "error: proxy HTML page",                   delay_ms: 500,  update: "not-json",             display_name: "Johnny" },
    { slug: "offline",              name: "no-internet: device offline",              delay_ms: 0,    update: "check", online: false, display_name: "Johnny" },
]



/**
 *  Scenario client for the display name page. Paths only, like the real `SessionServerClient`.
 */
export class FakeAccountClient implements ServerClient
{
    private readonly scenario: DisplayNameScenario



    /**
     *  FakeAccountClient
     */
    public constructor(scenario: DisplayNameScenario)
    {
        this.scenario = scenario
    }


    /**
     *  Fake implementation.
     */
    public async json<type_T>(path: string, guard: Guard<type_T>, options: RequestOptions = {}): Promise<type_T>
    {
        if (this.scenario.update === "timeout")
        {
            await Fake.wait(options.timeout_ms ?? 10_000)
            throw new TimeoutError(`No response from ${path}`)
        }

        await Fake.wait(this.scenario.delay_ms)

        if (options.method === "PATCH" && path.endsWith("/display-name"))
        {
            return Fake.checkGuard(path, guard, this.updateDisplayName(options.body))
        }

        throw new UnexpectedResponseError(`The fake has no route for ${options.method ?? "GET"} ${path}`)
    }


    /**
     *  Not implemented.
     */
    public blob(): Promise<Blob>
    {
        throw new Error("not used by the display name page")
    }


    /**
     *  Not implemented.
     */
    public none(): Promise<void>
    {
        throw new Error("not used by the display name page")
    }


    /**
     *  Return the updated account based on the chosen scenario.
     */
    private updateDisplayName(body: unknown): AccountResponse
    {
        if (!Fake.isRecord(body) || typeof body["display_name"] !== "string")
        {
            throw new ApiError("REQUEST_MALFORMED", 400, "Expected display_name as a string")
        }

        switch (this.scenario.update)
        {
            case "check":                return { ...FAKE_ACCOUNT, display_name: body["display_name"] }
            case "display-name-invalid": throw new ApiError("DISPLAY_NAME_INVALID", 400, "Display name is not valid")
            case "unreachable":          throw new NetworkError("Could not reach the server")
            case "server-error":         throw new ApiError("INTERNAL", 500, "Internal server error")
            case "not-json":             throw new UnexpectedResponseError("Expected JSON, got 'text/html'")
            case "timeout":              throw new TimeoutError("No response")
        }
    }
}
