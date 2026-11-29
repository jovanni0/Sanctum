import type { HttpClient }      from "#lib/http/http-client.ts"
import type { LoginResponse }   from "#lib/login/login-response.ts"
import type { AccountResponse } from "#lib/session/account-response.ts"
import      { ApiError,
    NetworkError,
    TimeoutError }    from "#lib/http/api-error.ts"



export type LoginOutcome =
    | { kind: "success", token: string }
    | { kind: "invalid-credentials" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }


export type AccountOutcome =
    | { kind: "success", account: AccountResponse }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



/**
 *  Authentication requests against one server. Turns HTTP errors into outcomes the UI can switch on.
 */
export class AuthApi
{
    private readonly http_client: HttpClient
    private readonly base_url:    string



    public constructor(http_client: HttpClient, base_url: string)
    {
        this.http_client = http_client
        this.base_url    = base_url
    }


    public async login(username: string, password: string): Promise<LoginOutcome>
    {
        try
        {
            const response = await this.http_client.json<LoginResponse>(this.base_url, "/auth/login", {
                method:     "POST",
                body:       { username, password },
                timeout_ms: 10_000,
            })

            return { kind: "success", token: response.token }
        }
        catch (error)
        {
            if (error instanceof ApiError && error.code === "CREDENTIALS_INVALID")
            {
                return { kind: "invalid-credentials" }
            }

            return this.transportOutcome(error, "login failed")
        }
    }


    /**
     *  Fetches the account the token belongs to. Takes the token explicitly: it isn't in the session yet.
     */
    public async account(token: string): Promise<AccountOutcome>
    {
        try
        {
            const account = await this.http_client.json<AccountResponse>(this.base_url, "/accounts/me", {
                headers: { Authorization: `Bearer ${token}` },
            })

            return { kind: "success", account }
        }
        catch (error)
        {
            return this.transportOutcome(error, "account fetch failed")
        }
    }


    /**
     *  The failures every request shares: the server couldn't be reached, didn't answer, or something unexpected.
     */
    private transportOutcome(error: unknown, context: string): { kind: "unreachable" } | { kind: "timeout" } | { kind: "error" }
    {
        if (error instanceof NetworkError)
        {
            return { kind: "unreachable" }
        }

        if (error instanceof TimeoutError)
        {
            return { kind: "timeout" }
        }

        console.error(context, error)
        return { kind: "error" }
    }
}
