import type { Guard } from "#lib/core/guards.ts"



export interface RequestOptions
{
    method?:       "GET" | "POST" | "PATCH" | "PUT" | "DELETE"
    body?:         unknown
    headers?:      Record<string, string>
    signal?:       AbortSignal
    timeout_ms?:   number
}



export interface HttpClient
{
    json<type_T>(base_url: string, path: string, guard: Guard<type_T>, options?: RequestOptions): Promise<type_T>
    blob(base_url: string, path: string, options?: RequestOptions): Promise<Blob>
    none(base_url: string, path: string, options?: RequestOptions): Promise<void>
}
