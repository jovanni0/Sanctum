import type { ServerClient }            from "#lib/core/http/server-client.ts"
import type { RequestOptions }          from "#lib/core/http/http-client.ts"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"
import      { Fake }                    from "#lib/dev/fake.ts"



export interface DeleteAccountScenario
{
    slug:     string
    name:     string
    delay_ms: number
    online?:  boolean
    delete:
        | "check"               // like the real server: checks the password, then whether this is the last admin
        | "last-admin"          // the password is right, but no other admin exists
        | "unreachable"
        | "timeout"
        | "server-error"
        | "not-json"
    password?: string           // what the gallery types; unset leaves the field empty
    submit?:   boolean          // whether the gallery presses the button; defaults to true
}



export const FAKE_DELETE_PASSWORD = "password123"

export const DELETE_ACCOUNT_SCENARIOS: DeleteAccountScenario[] = [
    { slug: "idle",               name: "idle: empty, button disabled",           delay_ms: 0,    delete: "check", submit: false },
    { slug: "ready",              name: "idle: password typed",                   delay_ms: 0,    delete: "check", submit: false, password: FAKE_DELETE_PASSWORD },
    { slug: "success",            name: `success: password ${FAKE_DELETE_PASSWORD}`, delay_ms: 700, delete: "check", password: FAKE_DELETE_PASSWORD },
    { slug: "slow",               name: "deleting: slow server (4 s)",            delay_ms: 4000, delete: "check", password: FAKE_DELETE_PASSWORD },

    // server answers
    { slug: "password-incorrect", name: "password-incorrect: wrong password",     delay_ms: 600,  delete: "check",        password: "wrong-password" },
    { slug: "last-admin",         name: "last-admin: the only administrator",     delay_ms: 600,  delete: "last-admin",   password: FAKE_DELETE_PASSWORD },
    { slug: "unreachable",        name: "unreachable: server down",               delay_ms: 300,  delete: "unreachable",  password: FAKE_DELETE_PASSWORD },
    { slug: "timeout",            name: "timeout: no answer",                     delay_ms: 0,    delete: "timeout",      password: FAKE_DELETE_PASSWORD },
    { slug: "server-error",       name: "error: server error (500)",              delay_ms: 500,  delete: "server-error", password: FAKE_DELETE_PASSWORD },
    { slug: "not-json",           name: "error: proxy HTML page",                 delay_ms: 500,  delete: "not-json",     password: FAKE_DELETE_PASSWORD },
    { slug: "offline",            name: "no-internet: device offline",            delay_ms: 0,    delete: "check", online: false, password: FAKE_DELETE_PASSWORD },
]



/**
 *  Scenario client for the delete account page. Paths only, like the real `SessionServerClient`.
 */
export class FakeDeleteAccountClient implements ServerClient
{
    private readonly scenario: DeleteAccountScenario



    /**
     *  FakeDeleteAccountClient
     */
    public constructor(scenario: DeleteAccountScenario)
    {
        this.scenario = scenario
    }


    /**
     *  Not implemented.
     */
    public json(): Promise<never>
    {
        throw new Error("not used by the delete account page")
    }


    /**
     *  Not implemented.
     */
    public blob(): Promise<Blob>
    {
        throw new Error("not used by the delete account page")
    }


    /**
     *  Fake implementation: `DELETE /accounts/me` answers with no body (204) on success.
     */
    public async none(path: string, options: RequestOptions = {}): Promise<void>
    {
        if (this.scenario.delete === "timeout")
        {
            await Fake.wait(options.timeout_ms ?? 10_000)
            throw new TimeoutError(`No response from ${path}`)
        }

        await Fake.wait(this.scenario.delay_ms)

        if (options.method !== "DELETE" || path !== "/accounts/me")
        {
            // what the real server answers when the path exists but the method doesn't
            throw new ApiError("REQUEST_MALFORMED", 405, `No ${options.method ?? "GET"} route for ${path}`)
        }

        const body = options.body

        if (!Fake.isRecord(body) || typeof body["current_password"] !== "string")
        {
            throw new ApiError("REQUEST_MALFORMED", 400, "Expected current_password as a string")
        }

        switch (this.scenario.delete)
        {
            case "check":
                if (body["current_password"] !== FAKE_DELETE_PASSWORD)
                {
                    throw new ApiError("PASSWORD_INCORRECT", 403, "Password does not match")
                }

                return

            case "last-admin":   throw new ApiError("LAST_ADMIN", 409, "The account is the last admin")
            case "unreachable":  throw new NetworkError("Could not reach the server")
            case "server-error": throw new ApiError("INTERNAL", 500, "Internal server error")
            case "not-json":     throw new UnexpectedResponseError("Expected an empty response, got 'text/html'")
        }
    }
}
