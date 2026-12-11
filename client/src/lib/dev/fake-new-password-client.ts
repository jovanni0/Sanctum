import type { ServerClient }            from "#lib/core/http/server-client.ts"
import type { RequestOptions }          from "#lib/core/http/http-client.ts"
import type { AccountResponse }         from "#lib/features/account/account-dtos.ts"
import type { PasswordUpdateResponse }  from "#lib/features/account/account-dtos.ts"
import type { Guard }                   from "#lib/core/guards.ts"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"
import      { Fake }                    from "#lib/dev/fake.ts"
import      { FAKE_ACCOUNT }            from "#lib/dev/fake-account-client.ts"



export interface NewPasswordScenario
{
    slug:     string
    name:     string
    delay_ms: number
    online?:  boolean
    update:
        | "check"                           // like the real server: refuses the temporary password, accepts anything else
        | "password-change-not-required"    // the password was already changed (e.g. on another device)
        | "unreachable"
        | "timeout"
        | "server-error"
        | "not-json"
    new_password?: string                   // what the gallery types; unset leaves the field empty
    submit?:       boolean                  // whether the gallery presses the button; defaults to true
}



/** The temporary password the admin's reset produced. The real server refuses it as the new password. */
export const FAKE_TEMPORARY_PASSWORD = "k7m2xq9prt4hw8ne"
const NEW_PASSWORD                   = "new-password-456"

/** The signed-in account while the page is shown: reset by an admin, so it must change its password. */
export const FAKE_RESET_ACCOUNT: AccountResponse = {
    ...FAKE_ACCOUNT,
    must_change_password: true,
}

export const NEW_PASSWORD_SCENARIOS: NewPasswordScenario[] = [
    { slug: "idle",              name: "idle: empty, button disabled",                     delay_ms: 0,    update: "check", submit: false },
    { slug: "ready",             name: "idle: typed, not saved yet",                       delay_ms: 0,    update: "check", submit: false, new_password: NEW_PASSWORD },
    { slug: "success",           name: "success: password set",                            delay_ms: 700,  update: "check", new_password: NEW_PASSWORD },
    { slug: "slow",              name: "saving: slow server (4 s)",                        delay_ms: 4000, update: "check", new_password: NEW_PASSWORD },

    // local validation
    { slug: "too-short",         name: "new password: too-short",                          delay_ms: 0,    update: "check", new_password: "short" },
    { slug: "too-long",          name: "new password: too-long",                           delay_ms: 0,    update: "check", new_password: "p".repeat(129) },

    // server answers
    { slug: "reuses-temporary",  name: `password-invalid: the temporary one (${FAKE_TEMPORARY_PASSWORD})`, delay_ms: 600, update: "check", new_password: FAKE_TEMPORARY_PASSWORD },
    { slug: "not-required",      name: "password-change-not-required: already changed",    delay_ms: 600,  update: "password-change-not-required", new_password: NEW_PASSWORD },
    { slug: "unreachable",       name: "unreachable: server down",                         delay_ms: 300,  update: "unreachable",  new_password: NEW_PASSWORD },
    { slug: "timeout",           name: "timeout: no answer",                               delay_ms: 0,    update: "timeout",      new_password: NEW_PASSWORD },
    { slug: "server-error",      name: "error: server error (500)",                        delay_ms: 500,  update: "server-error", new_password: NEW_PASSWORD },
    { slug: "not-json",          name: "error: proxy HTML page",                           delay_ms: 500,  update: "not-json",     new_password: NEW_PASSWORD },
    { slug: "offline",           name: "no-internet: device offline",                      delay_ms: 0,    update: "check", online: false, new_password: NEW_PASSWORD },
]



/**
 *  Scenario client for the new password page. Paths only, like the real `SessionServerClient`.
 */
export class FakeNewPasswordClient implements ServerClient
{
    private readonly scenario: NewPasswordScenario



    /**
     *  FakeNewPasswordClient
     */
    public constructor(scenario: NewPasswordScenario)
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

        if (path === "/accounts/me/password/complete-reset" && options.method === "POST")
        {
            return Fake.checkGuard(path, guard, this.completeReset(options.body))
        }

        throw new UnexpectedResponseError(`The fake has no route for ${options.method ?? "GET"} ${path}`)
    }


    /**
     *  Not implemented.
     */
    public blob(): Promise<Blob>
    {
        throw new Error("not used by the new password page")
    }


    /**
     *  Not implemented.
     */
    public none(): Promise<void>
    {
        throw new Error("not used by the new password page")
    }


    /**
     *  Return a new token and the account with the flag cleared, based on the chosen scenario.
     */
    private completeReset(body: unknown): PasswordUpdateResponse
    {
        if (!Fake.isRecord(body) || typeof body["new_password"] !== "string")
        {
            throw new ApiError("REQUEST_MALFORMED", 400, "Expected new_password as a string")
        }

        switch (this.scenario.update)
        {
            case "check":
                if (body["new_password"] === FAKE_TEMPORARY_PASSWORD)
                {
                    throw new ApiError("PASSWORD_INVALID", 400, "The new password is the temporary one")
                }

                return {
                    token:   "fake-token-2",
                    account: { ...FAKE_RESET_ACCOUNT, must_change_password: false, password_changed_at: new Date().toISOString() },
                }

            case "password-change-not-required": throw new ApiError("PASSWORD_CHANGE_NOT_REQUIRED", 409, "The account has no temporary password")
            case "unreachable":                  throw new NetworkError("Could not reach the server")
            case "server-error":                 throw new ApiError("INTERNAL", 500, "Internal server error")
            case "not-json":                     throw new UnexpectedResponseError("Expected JSON, got 'text/html'")
            case "timeout":                      throw new TimeoutError("No response")
        }
    }
}
