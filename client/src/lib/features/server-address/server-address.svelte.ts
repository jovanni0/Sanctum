import type { Session }    from "#lib/core/session/session.ts"
import type { StatusApi }  from "#lib/features/server-address/status-api.ts"
import      { Address }    from "#lib/features/server-address/address.ts"



export type AddressStatus =
    | { kind: "idle" }
    | { kind: "checking" }
    | { kind: "success", server: Session.ServerInfo }
    | { kind: "public-http", server: Session.ServerInfo }  // address is public and the protocol is `http`
    | { kind: "offline" }             // device is offline
    | { kind: "invalid" }             // URL/IP is not valid
    | { kind: "not-sanctum" }         // the server that responded is not Sanctum
    | { kind: "server-outdated" }     // server version does not match app version
    | { kind: "app-outdated" }
    | { kind: "http-mismatch" }       // HTTP site and HTTPS server
    | { kind: "timeout" }             // the address did not response in time
    | { kind: "error" }               // any other error
    | { kind: "unreachable" }



export class ServerAddress
{
    private readonly status_api: StatusApi
    private readonly isOnline:   () => boolean

    private run = 1

    public status: AddressStatus = $state({ kind: "idle" })



    /**
     *  ServerChecker
     */
    public constructor(status_api: StatusApi, isOnline: () => boolean)
    {
        this.status_api = status_api
        this.isOnline   = isOnline
    }


    /**
     *  Check the address is correct and there is a Sanctum server at the other end.
     */
    public async check(input: string): Promise<void>
    {
        const run = ++this.run
        const url = Address.parse(input)

        if (url.isNone())
        {
            this.finish(run, { kind: "invalid" })
            return
        }

        if (!this.isOnline())
        {
            this.finish(run, { kind: "offline" })
            return
        }

        this.status = { kind: "checking" }

        const ping_outcome = await this.status_api.ping(url.value.origin)

        if (ping_outcome.kind === "sanctum")
        {
            if (url.value.protocol === "http:" && !Address.isLocal(url.value))
            {
                this.finish(run, {
                    kind: "public-http",
                    server: { base_url: url.value.origin, name: ping_outcome.name}
                })
                return
            }

            this.finish(run, {
                kind: "success",
                server: { base_url: url.value.origin, name: ping_outcome.name }
            })
            return
        }

        this.finish(run, ping_outcome)
    }


    /**
     *  Publishes the result, unless a newer check has started since.
     */
    private finish(run: number, result: AddressStatus): void
    {
        if (run === this.run)
        {
            this.status = result
        }
    }
}
