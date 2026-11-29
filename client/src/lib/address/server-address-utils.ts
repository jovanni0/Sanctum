import type {CheckStatus} from "#lib/address/server-checker.svelte.ts";


export class ServerAddressUtils
{
    /**
     *  Converts the `CheckStatus` to an error message to be displayed under the address field.
     */
    public static statusToFieldError(status: CheckStatus): string
    {
        switch (status)
        {
            case "idle":
            case "checking":
            case "success":
            case "offline":  return ""

            case "invalid":          return "Enter an address like 192.168.1.10:7490."
            case "unreachable":      return "Can't connect. Check the server and port."
            case "timeout":          return "No response. Check the address and Wi-Fi."
            case "not-sanctum":      return "Found a server, but it isn't Sanctum."
            case "server-outdated":  return "This server is outdated. Update it to connect."
            case "app-outdated":     return "This app is outdated. Update it to connect."
            case "http-mismatch":    return "The web app can only connect to HTTPS servers."
            case "error":            return "Something went wrong. Try again."
        }
    }
}
