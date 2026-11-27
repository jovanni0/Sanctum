import type { PluginListenerHandle } from "@capacitor/core"
import      { registerPlugin }       from "@capacitor/core"



export interface AnnouncedServer
{
    host:  string
    port:  number
    name:  string
    https: boolean
}



export interface ServerDiscoveryPlugin
{
    open():      Promise<void>
    broadcast(): Promise<void>
    close():     Promise<void>

    addListener(event: "serverFound", handler: (server: AnnouncedServer) => void): Promise<PluginListenerHandle>

}


export const ServerDiscoveryNative = registerPlugin<ServerDiscoveryPlugin>("ServerDiscovery")
