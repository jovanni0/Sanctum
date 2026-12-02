import type { Discovery }             from "#lib/features/discovery/discovery.ts"
import type { PluginListenerHandle }  from "@capacitor/core"
import type { NativeDiscovery }       from "#lib/features/discovery/native-discovery-plugin.ts"
import      { Optional }              from "#lib/optional.ts"



export interface NetworkDiscoveryConfig
{
    broadcast_interval_ms: number
    broadcast_count:       number
}



/**
 *  Provides network discovery for Android devices.
 */
export class NetworkDiscovery implements Discovery
{
    private discovery_plugin: NativeDiscovery.Plugin
    private config:           NetworkDiscoveryConfig

    private listener_handle: PluginListenerHandle | null     = null
    private timers:          ReturnType<typeof setTimeout>[] = []
    private run:             number                          = 1

    public servers: Discovery.Server[] = $state([])
    public status:  Discovery.Status   = $state("idle")



    /**
     *  NetworkDiscovery
     */
    public constructor(
        plugin: NativeDiscovery.Plugin,
        config: NetworkDiscoveryConfig
    )
    {
        this.discovery_plugin = plugin
        this.config           = config
    }


    /**
     *  Starts the broadcast.
     */
    public async start(): Promise<void>
    {
        this.run++

        if (await this.setup(this.run))
        {
            this.servers = []
            this.status  = "scanning"
        }
    }


    /**
     *  Stops the broadcast.
     */
    public async stop(): Promise<void>
    {
        this.run++
        this.status = "idle"

        await this.teardown()
    }


    /**
     *  Marks the broadcast as finished.
     */
    private finish(): void
    {
        void this.teardown()

        this.status = "finished"
    }


    /**
     *  Set up for broadcasting on LAN.
     */
    private async setup(setup_run: number): Promise<boolean>
    {
        await this.teardown()

        if (setup_run !== this.run)
        {
            return false
        }

        try
        {
            await this.discovery_plugin.open()
        }
        catch (error)
        {
            if (setup_run === this.run)
            {
                this.status = this.parseError(error).valueEquals("NO_WIFI") ? "no-wifi" : "error"
            }

            return false
        }

        if (setup_run !== this.run)
        {
            return false
        }

        const handle = await this.discovery_plugin.addListener(
            "serverFound",
            (server: NativeDiscovery.Server) => this.onServerFound(server, setup_run)
        )

        if (setup_run !== this.run)
        {
            await handle.remove()
            return false
        }

        this.listener_handle = handle

        let timer_delay = 0
        for (let count = 0; count < this.config.broadcast_count; count++)
        {
            const timer = setTimeout(
                () => { void this.broadcast() },
                timer_delay
            )
            timer_delay += this.config.broadcast_interval_ms

            this.timers.push(timer)
        }

        this.timers.push(setTimeout(
            () => this.finish(),
            timer_delay
        ))

        return true
    }


    /**
     *  Calls `broadcast` on the plugin and catches the errors it might throw.
     */
    private async broadcast(): Promise<void>
    {
        try
        {
            await this.discovery_plugin.broadcast()
        }
        catch
        {
            // one lost packet is fine; the next one tries again
        }
    }


    /**
     *   Undo all setup created by starting a search.
     */
    private async teardown(): Promise<void>
    {
        this.timers.forEach(clearInterval)
        this.timers = []

        const handle = this.listener_handle
        this.listener_handle = null

        await handle?.remove()
        await this.discovery_plugin.close()
    }


    /**
     *  Handles the responses from the plugin.
     */
    private onServerFound(server: NativeDiscovery.Server, setup_run: number): void
    {
        if (setup_run !== this.run)
        {
            return
        }

        const protocol  = server.https ? "https://" : "http://"
        const server_id = `${protocol}${server.host}:${server.port}`

        if (this.servers.some(server => server.id === server_id))
        {
            return
        }

        const new_server: Discovery.Server = {
            id:      server_id,
            name:    server.name,
            address: server_id
        }

        this.servers = [...this.servers, new_server]
    }


    /**
     *  Parses the error the plugin throws if issues are found.
     */
    private parseError(error: unknown): Optional<string>
    {
        return typeof error === "object" && error !== null && "code" in error
            ? Optional.from(String(error.code))
            : Optional.none()
    }
}
