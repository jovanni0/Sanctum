import type { ServerClient }            from "#lib/core/http/server-client.ts"
import type { RequestOptions }          from "#lib/core/http/http-client.ts"
import type { AccountResponse }         from "#lib/features/account/account-dtos.ts"
import type { Guard }                   from "#lib/core/guards.ts"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"
import      { Fake }                    from "#lib/dev/fake.ts"
import      { FAKE_ACCOUNT }            from "#lib/dev/fake-account-client.ts"



export interface UsernameScenario
{
    slug:     string
    name:     string
    delay_ms: number
    online?:  boolean
    update:
        | "check"               // like the real server: checks the password, then whether the name is taken
        | "username-invalid"    // the server's rules reject what the client allowed
        | "unreachable"
        | "timeout"
        | "server-error"
        | "not-json"
    username?: string           // what the gallery types; unset keeps the current username
    password?: string           // what the gallery types; unset leaves the field empty
    submit?:   boolean          // whether the gallery presses the button; defaults to true
}



export const FAKE_PASSWORD        = "password123"
export const FAKE_TAKEN_USERNAMES = ["reader", "admin"]

export const USERNAME_SCENARIOS: UsernameScenario[] = [
    { slug: "idle",               name: "idle: unchanged, button disabled",          delay_ms: 0,    update: "check", submit: false },
    { slug: "edited",             name: "idle: new name, no password yet",           delay_ms: 0,    update: "check", submit: false, username: "big_bad_john" },
    { slug: "ready",              name: "idle: new name and password",               delay_ms: 0,    update: "check", submit: false, username: "big_bad_john", password: FAKE_PASSWORD },
    { slug: "success",            name: `success: password ${FAKE_PASSWORD}`,        delay_ms: 700,  update: "check", username: "big_bad_john", password: FAKE_PASSWORD },
    { slug: "slow",               name: "saving: slow server (4 s)",                 delay_ms: 4000, update: "check", username: "big_bad_john", password: FAKE_PASSWORD },

    // local validation
    { slug: "too-short",          name: "invalid: too-short",                        delay_ms: 0,    update: "check", username: "jd",             password: FAKE_PASSWORD },
    { slug: "too-long",           name: "invalid: too-long",                         delay_ms: 0,    update: "check", username: "j".repeat(33),   password: FAKE_PASSWORD },
    { slug: "bad-character",      name: "invalid: illegal-character",                delay_ms: 0,    update: "check", username: "big-bad.john",   password: FAKE_PASSWORD },
    { slug: "uppercase",          name: "typed with capitals (should be lowercased)", delay_ms: 0,   update: "check", submit: false, username: "BigBadJohn", password: FAKE_PASSWORD },

    // server answers
    { slug: "password-incorrect", name: "password-incorrect: wrong password",        delay_ms: 600,  update: "check", username: "big_bad_john", password: "wrong-password" },
    { slug: "password-empty",     name: "password-incorrect: empty password sent",   delay_ms: 600,  update: "check", username: "big_bad_john", password: "" },
    { slug: "username-taken",     name: "username-taken: \"reader\" exists",         delay_ms: 600,  update: "check", username: "reader",       password: FAKE_PASSWORD },
    { slug: "username-invalid",   name: "username-invalid: server rejects it",       delay_ms: 600,  update: "username-invalid", username: "big_bad_john", password: FAKE_PASSWORD },
    { slug: "unreachable",        name: "unreachable: server down",                  delay_ms: 300,  update: "unreachable",      username: "big_bad_john", password: FAKE_PASSWORD },
    { slug: "timeout",            name: "timeout: no answer",                        delay_ms: 0,    update: "timeout",          username: "big_bad_john", password: FAKE_PASSWORD },
    { slug: "server-error",       name: "error: server error (500)",                 delay_ms: 500,  update: "server-error",     username: "big_bad_john", password: FAKE_PASSWORD },
    { slug: "not-json",           name: "error: proxy HTML page",                    delay_ms: 500,  update: "not-json",         username: "big_bad_john", password: FAKE_PASSWORD },
    { slug: "offline",            name: "no-internet: device offline",               delay_ms: 0,    update: "check", online: false, username: "big_bad_john", password: FAKE_PASSWORD },
]



/**
 *  Scenario client for the username page. Paths only, like the real `SessionServerClient`.
 */
export class FakeUsernameClient implements ServerClient
{
    private readonly scenario: UsernameScenario



    /**
     *  FakeUsernameClient
     */
    public constructor(scenario: UsernameScenario)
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

        if (options.method === "PUT" && path === "/accounts/me/username")
        {
            return Fake.checkGuard(path, guard, this.updateUsername(options.body))
        }

        throw new UnexpectedResponseError(`The fake has no route for ${options.method ?? "GET"} ${path}`)
    }


    /**
     *  Not implemented.
     */
    public blob(): Promise<Blob>
    {
        throw new Error("not used by the username page")
    }


    /**
     *  Not implemented.
     */
    public none(): Promise<void>
    {
        throw new Error("not used by the username page")
    }


    /**
     *  Return the updated account based on the chosen scenario.
     */
    private updateUsername(body: unknown): AccountResponse
    {
        if (!Fake.isRecord(body) || typeof body["new_username"] !== "string" || typeof body["current_password"] !== "string")
        {
            throw new ApiError("REQUEST_MALFORMED", 400, "Expected new_username and current_password as strings")
        }

        const new_username = body["new_username"]

        switch (this.scenario.update)
        {
            case "check":
                if (body["current_password"] !== FAKE_PASSWORD)
                {
                    throw new ApiError("PASSWORD_INCORRECT", 403, "Password does not match")
                }

                if (FAKE_TAKEN_USERNAMES.includes(new_username))
                {
                    throw new ApiError("USERNAME_TAKEN", 409, `Username '${new_username}' is taken`)
                }

                return { ...FAKE_ACCOUNT, username: new_username }

            case "username-invalid": throw new ApiError("USERNAME_INVALID", 400, "Username is not valid")
            case "unreachable":      throw new NetworkError("Could not reach the server")
            case "server-error":     throw new ApiError("INTERNAL", 500, "Internal server error")
            case "not-json":         throw new UnexpectedResponseError("Expected JSON, got 'text/html'")
            case "timeout":          throw new TimeoutError("No response")
        }
    }
}
