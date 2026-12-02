import { Guard } from "#lib/core/guards.ts"



export interface PingResponse
{
    type:        string
    name:        string
    api_version: number
}

export const PingResponse =
{
    is: Guard.object<PingResponse>({
        type:        Guard.string,
        name:        Guard.string,
        api_version: Guard.number,
    })
}
