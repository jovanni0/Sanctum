import type {AccountResponse} from "#lib/session/account-response.ts";


export interface NotLoggedIn
{
    kind: "no-login"
}


export interface LoggedIn
{
    kind: "logged-in"
    token: string
    account: AccountResponse
}



export const LoginStatus = {
    notLoggedIn(): NotLoggedIn
    {
        return { kind: "no-login" }
    },

    loggedIn(token: string, account: AccountResponse): LoggedIn
    {
        return { kind: "logged-in", token: token, account: account }
    }
}


export type LoginStatus = NotLoggedIn | LoggedIn
