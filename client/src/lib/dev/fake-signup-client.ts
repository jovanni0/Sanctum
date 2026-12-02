import type { HttpClient }              from "#lib/core/http/http-client.ts"
import type { RequestOptions }          from "#lib/core/http/http-client.ts"
import type { SignupResponse }          from "#lib/features/authentication/authentication-dtos.ts"
import type { AccountResponse }         from "#lib/features/account/account-dtos.ts"
import type { Guard }                   from "#lib/core/guards.ts"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"
import      { Fake }                    from "#lib/dev/fake.ts"



export interface SignupScenario
{
    slug:     string
    name:     string
    delay_ms: number
    online?:  boolean
    signup:
        | "check"               // validates like the real server: invite, taken usernames
        | "invite-invalid"
        | "username-taken"
        | "username-invalid"    // the server's rules reject what the client allowed
        | "password-invalid"
        | "unreachable"
        | "timeout"
        | "server-error"
        | "not-json"
    account?: "ok" | "unauthorized" | "unreachable"     // GET /accounts/me after a successful signup
}



export const FAKE_INVITE          = "7K3M9QXZ"
export const FAKE_TAKEN_USERNAMES = ["reader", "admin"]
export const SIGNUP_SCENARIOS: SignupScenario[] = [
    { slug: "check",            name: `Valid with invite ${FAKE_INVITE}`,          delay_ms: 700,  signup: "check" },
    { slug: "slow",             name: "Slow server (4 s)",                         delay_ms: 4000, signup: "check" },
    { slug: "invite-invalid",   name: "Invite rejected",                           delay_ms: 600,  signup: "invite-invalid" },
    { slug: "username-taken",   name: "Username already exists",                   delay_ms: 600,  signup: "username-taken" },
    { slug: "username-invalid", name: "Server rejects the username",               delay_ms: 600,  signup: "username-invalid" },
    { slug: "password-invalid", name: "Server rejects the password",               delay_ms: 600,  signup: "password-invalid" },
    { slug: "unreachable",      name: "Server down",                               delay_ms: 300,  signup: "unreachable" },
    { slug: "timeout",          name: "No answer",                                 delay_ms: 0,    signup: "timeout" },
    { slug: "server-error",     name: "Server error (500)",                        delay_ms: 500,  signup: "server-error" },
    { slug: "not-json",         name: "Proxy HTML page",                           delay_ms: 500,  signup: "not-json" },
    { slug: "offline",          name: "Device offline",                            delay_ms: 0,    signup: "check", online: false },
    { slug: "account-fails",    name: "Signup OK, profile request fails",          delay_ms: 600,  signup: "check", account: "unreachable" },
]



/**
 *  Scenario client for the `/signup` page.
 */
export class FakeSignupClient implements HttpClient
{
    private readonly scenario: SignupScenario

    private created_username: string = "new-reader"



    /**
     * FakeSignupClient
     */
    public constructor(scenario: SignupScenario)
    {
        this.scenario = scenario
    }


    /**
     *  Fake implementation.
     */
    public async json<type_T>(_base_url: string, path: string, guard: Guard<type_T>, options: RequestOptions = {}): Promise<type_T>
    {
        if (this.scenario.signup === "timeout")
        {
            await Fake.wait(options.timeout_ms ?? 10_000)
            throw new TimeoutError(`No response from ${path}`)
        }

        await Fake.wait(this.scenario.delay_ms)

        switch (path)
        {
            case "/auth/signup":  return Fake.checkGuard(path, guard, this.signup(options.body))
            case "/accounts/me":  return Fake.checkGuard(path, guard, this.account())
            default:              throw new UnexpectedResponseError(`The fake has no route for ${path}`)
        }
    }


    /**
     *  Not implementation.
     */
    public blob(): Promise<Blob>
    {
        throw new Error("not used by the signup flow")
    }


    /**
     *  Not implementation.
     */
    public none(): Promise<void>
    {
        throw new Error("not used by the signup flow")
    }


    /**
     *  Return a signup response based on the chosen scenario.
     */
    private signup(body: unknown): SignupResponse
    {
        if (!Fake.isRecord(body)
            || typeof body["invite_code"] !== "string"
            || typeof body["username"]    !== "string"
            || typeof body["password"]    !== "string")
        {
            throw new ApiError("REQUEST_MALFORMED", 400, "Expected invite_code, username and password as strings")
        }

        const invite   = body["invite_code"]
        const username = body["username"]

        switch (this.scenario.signup)
        {
            case "check":
                if (invite !== FAKE_INVITE)
                {
                    throw new ApiError("INVITE_INVALID", 400, "Invite does not exist, is expired or has been used")
                }

                if (FAKE_TAKEN_USERNAMES.includes(username.toLowerCase()))
                {
                    throw new ApiError("USERNAME_TAKEN", 409, "Username is already taken")
                }

                this.created_username = username
                return { token: "fake-token" }

            case "invite-invalid":   throw new ApiError("INVITE_INVALID",   400, "Invite does not exist, is expired or has been used")
            case "username-taken":   throw new ApiError("USERNAME_TAKEN",   409, "Username is already taken")
            case "username-invalid": throw new ApiError("USERNAME_INVALID", 400, "Username is not valid")
            case "password-invalid": throw new ApiError("PASSWORD_INVALID", 400, "Password is not valid")
            case "unreachable":      throw new NetworkError("Could not reach the server")
            case "server-error":     throw new ApiError("INTERNAL", 500, "Internal server error")
            case "not-json":         throw new UnexpectedResponseError("Expected JSON from /auth/signup, got 'text/html'")
            case "timeout":          throw new TimeoutError("No response from /auth/signup")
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
                    id:         "00000000-0000-0000-0000-000000000002",
                    username:   this.created_username,
                    role:       "USER",
                    created_at: new Date().toISOString(),
                }

            case "unauthorized": throw new ApiError("UNAUTHORIZED", 401, "Token is invalid")
            case "unreachable":  throw new NetworkError("Could not reach the server")
        }
    }
}
