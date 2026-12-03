import { dev }   from "$app/env"
import { error } from "@sveltejs/kit"



export function load(): void
{
    if (!dev)
    {
        error(400)
    }
}
