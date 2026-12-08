import type { ServerClient }            from "#lib/core/http/server-client.ts"
import type { RequestOptions }          from "#lib/core/http/http-client.ts"
import type { PasswordUpdateResponse }  from "#lib/features/account/account-dtos.ts"
import type { Guard }                   from "#lib/core/guards.ts"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"
import      { Fake }                    from "#lib/dev/fake.ts"
import      { FAKE_ACCOUNT }            from "#lib/dev/fake-account-client.ts"



export interface PasswordScenario
{
    slug:     string
    name:     string
    delay_ms: number
    online?:  boolean
    update:
        | "check"               // like the real server: checks the current password, then the new one
        | "password-invalid"    // the server's rules reject what the client allowed
        | "unreachable"
        | "timeout"
        | "server-error"
        | "not-json"
    current_password?: string   // what the gallery types; unset leaves the field empty
    new_password?:     string
    submit?:           boolean  // whether the gallery presses the button; defaults to true
}



export const FAKE_CURRENT_PASSWORD = "password123"
const NEW_PASSWORD                 = "new-password-456"

export const PASSWORD_SCENARIOS: PasswordScenario[] = [
    { slug: "idle",               name: "idle: empty, button disabled",                  delay_ms: 0,    update: "check", submit: false },
    { slug: "current-only",       name: "idle: only the current password",               delay_ms: 0,    update: "check", submit: false, current_password: FAKE_CURRENT_PASSWORD },
    { slug: "ready",              name: "idle: both filled",                             delay_ms: 0,    update: "check", submit: false, current_password: FAKE_CURRENT_PASSWORD, new_password: NEW_PASSWORD },
    { slug: "success",            name: `success: current ${FAKE_CURRENT_PASSWORD}`,     delay_ms: 700,  update: "check", current_password: FAKE_CURRENT_PASSWORD, new_password: NEW_PASSWORD },
    { slug: "slow",               name: "saving: slow server (4 s)",                     delay_ms: 4000, update: "check", current_password: FAKE_CURRENT_PASSWORD, new_password: NEW_PASSWORD },

    // local validation
    { slug: "too-short",          name: "new password: too-short",                      delay_ms: 0,    update: "check", current_password: FAKE_CURRENT_PASSWORD, new_password: "short" },
    { slug: "too-long",           name: "new password: too-long",                        delay_ms: 0,    update: "check", current_password: FAKE_CURRENT_PASSWORD, new_password: "p".repeat(129) },
    { slug: "identical",          name: "new password: same as the current one",         delay_ms: 0,    update: "check", current_password: FAKE_CURRENT_PASSWORD, new_password: FAKE_CURRENT_PASSWORD },

    // server answers
    { slug: "password-incorrect", name: "password-incorrect: wrong current password",    delay_ms: 600,  update: "check",            current_password: "wrong-password",      new_password: NEW_PASSWORD },
    { slug: "password-invalid",   name: "password-invalid: server rejects the new one",  delay_ms: 600,  update: "password-invalid", current_password: FAKE_CURRENT_PASSWORD, new_password: NEW_PASSWORD },
    { slug: "unreachable",        name: "unreachable: server down",                      delay_ms: 300,  update: "unreachable",      current_password: FAKE_CURRENT_PASSWORD, new_password: NEW_PASSWORD },
    { slug: "timeout",            name: "timeout: no answer",                            delay_ms: 0,    update: "timeout",          current_password: FAKE_CURRENT_PASSWORD, new_password: NEW_PASSWORD },
    { slug: "server-error",       name: "error: server error (500)",                     delay_ms: 500,  update: "server-error",     current_password: FAKE_CURRENT_PASSWORD, new_password: NEW_PASSWORD },
    { slug: "not-json",           name: "error: proxy HTML page",                        delay_ms: 500,  update: "not-json",         current_password: FAKE_CURRENT_PASSWORD, new_password: NEW_PASSWORD },
    { slug: "offline",            name: "no-internet: device offline",                   delay_ms: 0,    update: "check", online: false, current_password: FAKE_CURRENT_PASSWORD, new_password: NEW_PASSWORD },
]



/**
 *  Scenario client for the password page. Paths only, like the real `SessionServerClient`.
 */
export class FakePasswordClient implements ServerClient
{
    private readonly scenario: PasswordScenario



    /**
     *  FakePasswordClient
     */
    public constructor(scenario: PasswordScenario)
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

        if (path === "/accounts/me/password" && (options.method === "PUT" || options.method === "POST"))
        {
            return Fake.checkGuard(path, guard, this.updatePassword(options.body))
        }

        throw new UnexpectedResponseError(`The fake has no route for ${options.method ?? "GET"} ${path}`)
    }


    /**
     *  Not implemented.
     */
    public blob(): Promise<Blob>
    {
        throw new Error("not used by the password page")
    }


    /**
     *  Not implemented.
     */
    public none(): Promise<void>
    {
        throw new Error("not used by the password page")
    }


    /**
     *  Return a new token and the updated account based on the chosen scenario.
     */
    private updatePassword(body: unknown): PasswordUpdateResponse
    {
        if (!Fake.isRecord(body) || typeof body["current_password"] !== "string" || typeof body["new_password"] !== "string")
        {
            throw new ApiError("REQUEST_MALFORMED", 400, "Expected current_password and new_password as strings")
        }

        switch (this.scenario.update)
        {
            case "check":
                if (body["current_password"] !== FAKE_CURRENT_PASSWORD)
                {
                    throw new ApiError("PASSWORD_INCORRECT", 403, "Password does not match")
                }

                if (body["new_password"] === body["current_password"])
                {
                    throw new ApiError("PASSWORD_INVALID", 400, "The new password is the current one")
                }

                return {
                    token:   "fake-token-2",
                    account: { ...FAKE_ACCOUNT, password_changed_at: new Date().toISOString() },
                }

            case "password-invalid": throw new ApiError("PASSWORD_INVALID", 400, "Password is not valid")
            case "unreachable":      throw new NetworkError("Could not reach the server")
            case "server-error":     throw new ApiError("INTERNAL", 500, "Internal server error")
            case "not-json":         throw new UnexpectedResponseError("Expected JSON, got 'text/html'")
            case "timeout":          throw new TimeoutError("No response")
        }
    }
}
