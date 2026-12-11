import type { HttpClient }      from "#lib/core/http/http-client.ts"
import      { AccountResponse } from "#lib/features/account/account-dtos.ts"
import      { LoginResponse }   from "#lib/features/authentication/authentication-dtos.ts"
import      { SignupResponse }  from "#lib/features/authentication/authentication-dtos.ts"
import      { ApiError }        from "#lib/core/http/api-error.ts"
import      { NetworkError }    from "#lib/core/http/api-error.ts"
import      { TimeoutError }    from "#lib/core/http/api-error.ts"
import      { Username }        from "#lib/features/authentication/username.ts"
import      { DisplayName }     from "#lib/features/authentication/display-name.ts"
import      { InviteCode }      from "#lib/features/authentication/invite-code.ts"
import      { NewPassword }     from "#lib/features/authentication/new-password.ts"



export type LoginOutcome =
    | { kind: "success", token: string }
    | { kind: "invalid-credentials" }
    | { kind: "account-suspended" }
    | { kind: "temporary-password-expired" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }


export type SignupOutcome =
    | { kind: "success", token: string }
    | { kind: "invite-invalid" }
    | { kind: "username-invalid" }
    | { kind: "display-name-invalid" }
    | { kind: "password-invalid" }
    | { kind: "username-taken" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }


export type AccountOutcome =
    | { kind: "success", account: AccountResponse }
    | { kind: "account-suspended" }
    | { kind: "unreachable" }
    | { kind: "timeout" }
    | { kind: "error" }



/**
 *  Authentication requests against one server. Turns HTTP errors into outcomes the UI can switch on.
 */
export class AuthenticationApi
{
    private readonly http_client: HttpClient
    private readonly base_url:    string

    public readonly TIMEOUT = 10_000



    /**
     *  AuthenticationApi
     */
    public constructor(http_client: HttpClient, base_url: string)
    {
        this.http_client = http_client
        this.base_url    = base_url
    }


    /**
     *  Sends a `POST /auth/login` request to the server with a timeout of `TIMEOUT`.
     */
    public async login(username: string, password: string): Promise<LoginOutcome>
    {
        try
        {
            const response = await this.http_client.json<LoginResponse>(
                this.base_url,
                "/auth/login",
                LoginResponse.is,
                {
                    method:     "POST",
                    body:       { username, password },
                    timeout_ms: this.TIMEOUT,
                }
            )

            return { kind: "success", token: response.token }
        }
        catch (error)
        {
            if (error instanceof ApiError)
            {
                if (error.code === "CREDENTIALS_INVALID")        return { kind: "invalid-credentials" }
                if (error.code === "SUSPENDED")                  return { kind: "account-suspended" }
                if (error.code === "TEMPORARY_PASSWORD_EXPIRED") return { kind: "temporary-password-expired" }
            }

            return this.transportOutcome(error, "login failed")
        }
    }


    /**
     *  Sends a `POST /auth/signup` request to the server with a timeout of `TIMEOUT`.
     */
    public async signup(
        invite_code:  InviteCode.Valid,
        username:     Username.Valid,
        display_name: DisplayName.Valid,
        password:     NewPassword.Valid
    ): Promise<SignupOutcome>
    {
        try
        {
            const response = await this.http_client.json<SignupResponse>(
                this.base_url,
                "/auth/signup",
                SignupResponse.is,
                {
                    method:     "POST",
                    body:       {
                        invite_code:  invite_code.value,
                        username:     username.value,
                        display_name: display_name.value,
                        password:     password.value,
                    },
                    timeout_ms: this.TIMEOUT,
                }
            )

            return { kind: "success", token: response.token }
        }
        catch (error)
        {
            if (error instanceof ApiError)
            {
                if (error.code === "INVITE_INVALID")   return { kind: "invite-invalid" }
                if (error.code === "USERNAME_INVALID")     return { kind: "username-invalid" }
                if (error.code === "DISPLAY_NAME_INVALID") return { kind: "display-name-invalid" }
                if (error.code === "PASSWORD_INVALID") return { kind: "password-invalid" }
                if (error.code === "USERNAME_TAKEN")   return { kind: "username-taken" }
            }

            return this.transportOutcome(error, "signup failed")
        }
    }


    /**
     *  Fetches the account the token belongs to. Takes the token explicitly: it isn't in the session yet.
     */
    public async account(token: string): Promise<AccountOutcome>
    {
        try
        {
            const account = await this.http_client.json<AccountResponse>(
                this.base_url,
                "/accounts/me",
                AccountResponse.is,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            )

            return { kind: "success", account }
        }
        catch (error)
        {
            if (error instanceof ApiError && error.code === "SUSPENDED")
            {
                return { kind: "account-suspended" }
            }

            return this.transportOutcome(error, "account fetch failed")
        }
    }


    /**
     *  The failures every request shares: the server couldn't be reached, didn't answer, or something unexpected.
     */
    private transportOutcome(error: unknown, context: string): { kind: "unreachable" } | { kind: "timeout" } | { kind: "error" }
    {
        if (error instanceof NetworkError) return { kind: "unreachable" }
        if (error instanceof TimeoutError) return { kind: "timeout" }

        console.error(context, error)
        return { kind: "error" }
    }
}
