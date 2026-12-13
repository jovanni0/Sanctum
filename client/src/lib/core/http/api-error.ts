import { Guard } from "#lib/core/guards.ts"



/**
 *  Mirrors the error code the server sends with each unsuccessful request.
 */
export const ERROR_CODES = [
    "UNAUTHORIZED",
    "SUSPENDED",
    "SELF_ACTION",
    "PASSWORD_CHANGE_REQUIRED",
    "REQUEST_MALFORMED",
    "PARAMETER_MALFORMED",
    "CREDENTIALS_INVALID",
    "FORBIDDEN",
    "INVITE_INVALID",
    "INVITE_NOT_FOUND",
    "INVITE_NOT_PENDING",
    "USERNAME_INVALID",
    "DISPLAY_NAME_INVALID",
    "USERNAME_TAKEN",
    "PASSWORD_INVALID",
    "PASSWORD_INCORRECT",
    "LAST_ADMIN",
    "ACCOUNT_NOT_FOUND",
    "TEMPORARY_PASSWORD_EXPIRED",
    "PASSWORD_CHANGE_NOT_REQUIRED",
    "PASSWORD_REQUIRED",
    "INTERNAL",
] as const

export type ErrorCode = typeof ERROR_CODES[number]

export const ErrorCode =
{
    is: Guard.values(ERROR_CODES)
}



/**
 *  The error JSON the server sends back.
 */
export interface ErrorResponse
{
    error:   ErrorCode
    message: string
}

export const ErrorResponse =
{
    is: Guard.object<ErrorResponse>({
        error:   ErrorCode.is,
        message: Guard.string,
    })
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
