import type { HttpClient, RequestOptions } from "#lib/core/http/http-client.ts"
import type { LoginResponse }              from "#lib/features/authentication/authentication-dtos.ts"
import type { AccountResponse }            from "#lib/features/account/account-dtos.ts"
import type { Guard }                      from "#lib/core/guards.ts"
import      { ApiError }                   from "#lib/core/http/api-error.ts"
import      { NetworkError }               from "#lib/core/http/api-error.ts"
import      { TimeoutError }               from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError }    from "#lib/core/http/api-error.ts"
import      { Fake }                       from "#lib/dev/fake.ts"



export interface LoginScenario
{
    slug:     string
    name:     string
    delay_ms: number
    online?:  boolean
    login:    "check-credentials" | "invalid" | "unreachable" | "timeout" | "server-error" | "not-json"
    account?: "ok" | "unauthorized" | "unreachable"     // GET /accounts/me after a successful login
    submit?:  boolean                                   // whether the gallery submits the form; defaults to true
}



export const FAKE_USERNAME = "reader"
export const FAKE_PASSWORD = "password123"
export const LOGIN_SCENARIOS: LoginScenario[] = [
    { slug: "idle",          name: "idle: nothing submitted",                               delay_ms: 0,    login: "check-credentials", submit: false },
    { slug: "check",         name: `success: only for ${FAKE_USERNAME} / ${FAKE_PASSWORD}`, delay_ms: 700,  login: "check-credentials" },
    { slug: "slow",          name: "checking: slow server (4 s)",                           delay_ms: 4000, login: "check-credentials" },
    { slug: "invalid",       name: "invalid-credentials: always wrong",                     delay_ms: 600,  login: "invalid" },
    { slug: "unreachable",   name: "unreachable: server down",                              delay_ms: 300,  login: "unreachable" },
    { slug: "timeout",       name: "timeout: no answer",                                    delay_ms: 0,    login: "timeout" },
    { slug: "server-error",  name: "error: server error (500)",                             delay_ms: 500,  login: "server-error" },
    { slug: "not-json",      name: "error: proxy HTML page",                                delay_ms: 500,  login: "not-json" },
    { slug: "offline",       name: "no-internet: device offline",                           delay_ms: 0,    login: "check-credentials", online: false },
    { slug: "account-fails", name: "unreachable: login OK, profile request fails",          delay_ms: 600,  login: "check-credentials", account: "unreachable" },
]



/**
 *  Scenario client for `/login` page/
 */
export class FakeLoginClient implements HttpClient
{
    private readonly scenario: LoginScenario


    
    /**
     *  FakeLoginClient
     */
    public constructor(scenario: LoginScenario)
    {
        this.scenario = scenario
    }


    /**
     *  Fake implementation.
     */
    public async json<type_T>(_base_url: string, path: string, guard: Guard<type_T>, options: RequestOptions = {}): Promise<type_T>
    {
        if (this.scenario.login === "timeout")
        {
            await Fake.wait(options.timeout_ms ?? 10_000)
            throw new TimeoutError(`No response from ${path}`)
        }

        await Fake.wait(this.scenario.delay_ms)

        switch (path)
        {
            case "/auth/login":   return Fake.checkGuard(path, guard, this.login(options.body))
            case "/accounts/me":  return Fake.checkGuard(path, guard, this.account())
            default:              throw new UnexpectedResponseError(`The fake has no route for ${path}`)
        }
    }


    /**
     *  Not implementation.
     */
    public blob(): Promise<Blob>
    {
        throw new Error("not used by the login flow")
    }


    /**
     *  Not implementation.
     */
    public none(): Promise<void>
    {
        throw new Error("not used by the login flow")
    }


    /**
     *  Return a login response based on the chosen scenario.
     */
    private login(body: unknown): LoginResponse
    {
        switch (this.scenario.login)
        {
            case "check-credentials":
                if (Fake.isRecord(body) && body["username"] === FAKE_USERNAME && body["password"] === FAKE_PASSWORD)
                {
                    return { token: "fake-token" }
                }

                throw new ApiError("CREDENTIALS_INVALID", 401, "Invalid username or password")

            case "invalid":      throw new ApiError("CREDENTIALS_INVALID", 401, "Invalid username or password")
            case "unreachable":  throw new NetworkError("Could not reach the server")
            case "server-error": throw new ApiError("INTERNAL", 500, "Internal server error")
            case "not-json":     throw new UnexpectedResponseError("Expected JSON from /auth/login, got 'text/html'")
            case "timeout":      throw new TimeoutError("No response from /auth/login")
        }
    }


    /**
     *  Return account information based on the chosen scenario.
     */
    private account(): AccountResponse
    {
        switch (this.scenario.account ?? "ok")
        {
            case "ok":
                return {
                    id:                   "00000000-0000-0000-0000-000000000001",
                    username:             FAKE_USERNAME,
                    display_name:         "Reader",
                    role:                 "USER",
                    password_changed_at:  "2026-01-01T00:00:00Z",
                    created_at:           "2026-01-01T00:00:00Z",
                    status:               "ACTIVE",
                    must_change_password: false,
                }
            case "unauthorized": throw new ApiError("UNAUTHORIZED", 401, "Token is invalid")
            case "unreachable":  throw new NetworkError("Could not reach the server")
        }
    }
}
