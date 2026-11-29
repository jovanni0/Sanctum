
/**
 *  Mirrors the error code the server sends with each unsuccessful request.
 */
export const ERROR_CODES = [
    "UNAUTHORIZED",
    "REQUEST_MALFORMED",
    "PARAMETER_MALFORMED",
    "CREDENTIALS_INVALID",
    "FORBIDDEN",
    "INVITE_INVALID",
    "USERNAME_INVALID",
    "USERNAME_TAKEN",
    "PASSWORD_INVALID",
    "INTERNAL",
] as const;
export type ErrorCode = typeof ERROR_CODES[number]



/**
 *  Check if the value is a server error code.
 */
export function isErrorCode(value: unknown): value is ErrorCode
{
    return typeof value === "string" && (ERROR_CODES as readonly string[]).includes(value)
}



/**
 *  The error JSON the server sends back.
 */
export interface ErrorResponse
{
    error:   ErrorCode
    message: string
}



/**
 *  Represents any API errors sent back by the server.
 */
export class ApiError extends Error
{
    public readonly code:   ErrorCode
    public readonly status: number



    public constructor(code: ErrorCode, status: number, message: string)
    {
        super(message)

        this.code   = code
        this.status = status
    }
}


/**
 *  The server could not be reach: offline, wrong address, server down.
 */
export class NetworkError extends Error
{ }


/**
 *  The server did not answer in time.
 */
export class TimeoutError extends Error
{ }


/**
 *  Something answered, but not in the format we expected.
 */
export class UnexpectedResponseError extends Error
{ }
