import type { HttpClient }              from "#lib/core/http/http-client.ts"
import type { RequestOptions }          from "#lib/core/http/http-client.ts"
import type { Guard }                   from "#lib/core/guards.ts"
import      { ErrorResponse }           from "#lib/core/http/api-error.ts"
import      { ApiError }                from "#lib/core/http/api-error.ts"
import      { NetworkError }            from "#lib/core/http/api-error.ts"
import      { TimeoutError }            from "#lib/core/http/api-error.ts"
import      { UnexpectedResponseError } from "#lib/core/http/api-error.ts"



export class OpenHttpClient implements HttpClient
{
    /**
     *  How much the client will wait for the response before it throws a `TimeoutError`.
     */
    private readonly TIMEOUT_MS = 3000

    private readonly fetcher: typeof fetch



    /**
     * OpenHttpClient
     */
    public constructor(fetcher?: typeof fetch)
    {
        this.fetcher = fetcher ?? globalThis.fetch.bind(globalThis)
    }


    /**
     *  Sends a request that is expected to return a JSON.
     *  If the return type is not JSON it throws `UnexpectedResponseError`
     */
    public async json<type_T>(base_url: string, path: string, guard: Guard<type_T>, options: RequestOptions = {}): Promise<type_T>
    {
        const response     = await this.send(base_url, path, options)
        const content_type = response.headers.get("Content-Type") ?? ""

        if (!content_type.includes("json"))
        {
            throw new UnexpectedResponseError(`Expected JSON from ${path}, got '${content_type !== "" ? content_type : "nothing"}'`)
        }

        let body: unknown

        try
        {
            body = await response.json()
        }
        catch
        {
            throw new UnexpectedResponseError(`Malformed JSON from ${path}`)
        }

        if (!guard(body))
        {
            throw new UnexpectedResponseError(`The response from ${path} doesn't have the expected shape`)
        }

        return body
    }


    /**
     *  Sends a request that returns a BLOB.
     */
    public async blob(base_url: string, path: string, options: RequestOptions = {}): Promise<Blob>
    {
        const response = await this.send(base_url, path, options)

        return await response.blob()
    }


    /**
     *  Sends a request that returns nothing.
     */
    public async none(base_url: string, path: string, options: RequestOptions = {}): Promise<void>
    {
        await this.send(base_url, path, options)
    }


    /**
     *  Send the request. If the request failed, throws.
     */
    private async send(base_url: string, path: string, options: RequestOptions = {}): Promise<Response>
    {
        const timeout_ms = options.timeout_ms ?? this.TIMEOUT_MS
        const is_form = options.body instanceof FormData
        const headers = {
            ...(options.body !== undefined && !is_form ? { "Content-Type": "application/json" } : {}),
            ...options.headers
        }
        const signal = options.signal !== undefined
            ? AbortSignal.any([options.signal, AbortSignal.timeout(timeout_ms)])
            : AbortSignal.timeout(timeout_ms)

        let response: Response

        try
        {
            response = await this.fetcher(`${base_url}${path}`, {
                method:  options.method ?? "GET",
                headers,
                body: options.body === undefined
                    ? null
                    : is_form ? options.body as FormData : JSON.stringify(options.body),
                signal:  signal,
            })
        }
        catch (error)
        {
            if (error instanceof DOMException && error.name === "TimeoutError")
            {
                throw new TimeoutError(`No response from ${path} after ${timeout_ms.toString()} ms`)
            }

            if (error instanceof DOMException && error.name === "AbortError")
            {
                throw error  // the caller canceled on purpose: not a failure, pass it through
            }

            throw new NetworkError(`Could not reach ${base_url}`)
        }

        if (!response.ok)
        {
            throw await this.toApiError(response)
        }

        return response
    }


    /**
     *  Parses the error response and converts it into an appropriate error type.
     */
    private async toApiError(response: Response): Promise<ApiError | UnexpectedResponseError>
    {
        try
        {
            const body = await response.json() as Partial<ErrorResponse>

            if (ErrorResponse.is(body))
            {
                return new ApiError(body.error, response.status, body.message)
            }
        }
        catch
        {
            // response is not JSON
        }

        return new UnexpectedResponseError(`HTTP ${response.status.toString()} without an error body`)
    }
}
