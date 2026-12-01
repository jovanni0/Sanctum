import type { PluginListenerHandle } from "@capacitor/core"
import      { registerPlugin }       from "@capacitor/core"



export declare namespace NativeDiscovery
{
    interface Server
    {
        host:  string
        port:  number
        name:  string
        https: boolean
    }

    interface Plugin
    {
        open():      Promise<void>
        broadcast(): Promise<void>
        close():     Promise<void>

        addListener(event: "serverFound", handler: (server: NativeDiscovery.Server) => void): Promise<PluginListenerHandle>
    }
}



/**
 *  Register the plugin running natively on the device.
 */
export const NativeServerDiscovery = registerPlugin<NativeDiscovery.Plugin>("ServerDiscovery")
