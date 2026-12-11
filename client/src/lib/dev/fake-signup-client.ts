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
        | "display-name-invalid"
        | "password-invalid"
        | "unreachable"
        | "timeout"
        | "server-error"
        | "not-json"
    account?: "ok" | "unauthorized" | "unreachable"     // GET /accounts/me after a successful signup
    inputs?:  { invite?: string, display_name?: string, username?: string, password?: string }  // what the gallery types; see SIGNUP_DEFAULT_INPUTS
    submit?:  boolean                                   // whether the gallery submits the form; defaults to true
}



export const FAKE_INVITE          = "7K3M9QXZ"
export const FAKE_TAKEN_USERNAMES = ["reader", "admin"]

/**
 *  What the gallery types into the form, unless a scenario overrides it. Valid, and not a taken username.
 */
export const SIGNUP_DEFAULT_INPUTS = { invite: "7K3M-9QXZ", display_name: "New Reader", username: "new_reader", password: "password123" }

export const SIGNUP_SCENARIOS: SignupScenario[] = [
    { slug: "idle",                   name: "idle: nothing submitted",                        delay_ms: 0,    signup: "check", submit: false },
    { slug: "check",                  name: `success: valid with invite ${FAKE_INVITE}`,      delay_ms: 700,  signup: "check" },
    { slug: "slow",                   name: "checking: slow server (4 s)",                    delay_ms: 4000, signup: "check" },

    // local validation: invalid-credentials, one scenario per reason
    { slug: "invite-too-short",       name: "invite: too-short",                              delay_ms: 0, signup: "check", inputs: { invite: "7K3M" } },
    { slug: "invite-too-long",        name: "invite: too-long",                               delay_ms: 0, signup: "check", inputs: { invite: "7K3M9QXZA" } },
    { slug: "invite-bad-character",   name: "invite: invalid-character",                      delay_ms: 0, signup: "check", inputs: { invite: "7K3M9QXI" } },
    { slug: "username-too-short",     name: "username: too-short",                            delay_ms: 0, signup: "check", inputs: { username: "ab" } },
    { slug: "username-too-long",      name: "username: too-long",                             delay_ms: 0, signup: "check", inputs: { username: "a".repeat(33) } },
    { slug: "username-bad-character", name: "username: illegal-character",                    delay_ms: 0, signup: "check", inputs: { username: "re@der" } },
    { slug: "display-name-empty",     name: "display name: empty",                            delay_ms: 0, signup: "check", inputs: { display_name: "   " } },
    { slug: "display-name-too-long",  name: "display name: too-long",                         delay_ms: 0, signup: "check", inputs: { display_name: "n".repeat(33) } },
    { slug: "display-name-control",   name: "display name: illegal-character",                delay_ms: 0, signup: "check", inputs: { display_name: "New\u0007Reader" } },
    { slug: "password-too-short",     name: "password: too-short",                            delay_ms: 0, signup: "check", inputs: { password: "short" } },
    { slug: "password-too-long",      name: "password: too-long",                             delay_ms: 0, signup: "check", inputs: { password: "p".repeat(129) } },
    { slug: "all-fields-invalid",     name: "all four fields invalid at once",                delay_ms: 0, signup: "check", inputs: { invite: "7K3M", display_name: "", username: "re@der", password: "short" } },

    // server answers
    { slug: "invite-invalid",         name: "invite-invalid: rejected by the server",         delay_ms: 600,  signup: "invite-invalid" },
    { slug: "username-taken",         name: "username-taken: already exists",                 delay_ms: 600,  signup: "check", inputs: { username: "reader" } },
    { slug: "username-invalid",       name: "username-invalid: server rejects it",            delay_ms: 600,  signup: "username-invalid" },
    { slug: "display-name-invalid",   name: "display-name-invalid: server rejects it",        delay_ms: 600,  signup: "display-name-invalid" },
    { slug: "password-invalid",       name: "password-invalid: server rejects it",            delay_ms: 600,  signup: "password-invalid" },
    { slug: "unreachable",            name: "unreachable: server down",                       delay_ms: 300,  signup: "unreachable" },
    { slug: "timeout",                name: "timeout: no answer",                             delay_ms: 0,    signup: "timeout" },
    { slug: "server-error",           name: "error: server error (500)",                      delay_ms: 500,  signup: "server-error" },
    { slug: "not-json",               name: "error: proxy HTML page",                         delay_ms: 500,  signup: "not-json" },
    { slug: "offline",                name: "no-internet: device offline",                    delay_ms: 0,    signup: "check", online: false },
    { slug: "account-fails",          name: "unreachable: signup OK, profile request fails",  delay_ms: 600,  signup: "check", account: "unreachable" },
]



/**
 *  Scenario client for the `/signup` page.
 */
export class FakeSignupClient implements HttpClient
{
    private readonly scenario: SignupScenario

    private created_username     = "new_reader"
    private created_display_name = "New Reader"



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
            || typeof body["username"]     !== "string"
            || typeof body["display_name"] !== "string"
            || typeof body["password"]     !== "string")
        {
            throw new ApiError("REQUEST_MALFORMED", 400, "Expected invite_code, username, display_name and password as strings")
        }

        const invite       = body["invite_code"]
        const username     = body["username"]
        const display_name = body["display_name"]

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

                this.created_username     = username
                this.created_display_name = display_name
                return { token: "fake-token" }

            case "invite-invalid":   throw new ApiError("INVITE_INVALID",   400, "Invite does not exist, is expired or has been used")
            case "username-taken":   throw new ApiError("USERNAME_TAKEN",   409, "Username is already taken")
            case "username-invalid":     throw new ApiError("USERNAME_INVALID",     400, "Username is not valid")
            case "display-name-invalid": throw new ApiError("DISPLAY_NAME_INVALID", 400, "Display name is not valid")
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
                    id:                   "00000000-0000-0000-0000-000000000002",
                    username:             this.created_username,
                    display_name:         this.created_display_name,
                    role:                 "USER",
                    password_changed_at:  new Date().toISOString(),
                    created_at:           new Date().toISOString(),
                    status:               "ACTIVE",
                    must_change_password: false,
                }

            case "unauthorized": throw new ApiError("UNAUTHORIZED", 401, "Token is invalid")
            case "unreachable":  throw new NetworkError("Could not reach the server")
        }
    }
}
