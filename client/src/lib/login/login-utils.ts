import type {CredentialsCheck} from "#lib/login/credentials-checker.svelte.ts";


export class LoginUtils
{
    public static statusToFieldError(status: CredentialsCheck): string
    {
        switch (status.kind)
        {
            case "idle":
            case "checking":
            case "no-internet":
            case "unreachable":
            case "success":     return ""

            case "invalid-credentials": return "Wrong username or password."
            case "timeout":             return "No response. Check your internet connection."
            case "error":               return "Something went wrong. Try again."
        }
    }
}
