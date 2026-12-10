import { Guard } from "#lib/core/guards.ts"



export type InviteDetailsResponse =
    | InviteDetailsResponse.Pending
    | InviteDetailsResponse.Expired
    | InviteDetailsResponse.Used
    | InviteDetailsResponse.Revoked

export declare namespace InviteDetailsResponse
{
    interface Pending
    {
        status:     "PENDING"
        code:       string
        expires_at: string
    }

    interface Expired
    {
        status:     "EXPIRED"
        code:       string
        expires_at: string
    }

    interface Used
    {
        status:  "USED"
        code:    string
        used_at: string
        used_by: { username: string }
    }

    interface Revoked
    {
        status:     "REVOKED"
        code:       string
        revoked_at: string
    }
}



export const InviteDetailsResponse =
{
    /**
     *  Checks if the provided object is structurally a valid `InviteDetailsResponse.Pending` object.
     */
    isPending: Guard.object<InviteDetailsResponse.Pending>({
        status:     Guard.literal("PENDING"),
        code:       Guard.string,
        expires_at: Guard.string,
    }),


    /**
     *  Checks if the provided object is structurally a valid `InviteDetailsResponse.Expired` object.
     */
    isExpired: Guard.object<InviteDetailsResponse.Expired>({
        status:     Guard.literal("EXPIRED"),
        code:       Guard.string,
        expires_at: Guard.string,
    }),


    /**
     *  Checks if the provided object is structurally a valid `InviteDetailsResponse.Used` object.
     */
    isUsed: Guard.object<InviteDetailsResponse.Used>({
        status:  Guard.literal("USED"),
        code:    Guard.string,
        used_at: Guard.string,
        used_by: Guard.object({ username: Guard.string }),
    }),


    /**
     *  Checks if the provided object is structurally a valid `InviteDetailsResponse.Revoked` object.
     */
    isRevoked: Guard.object<InviteDetailsResponse.Revoked>({
        status:     Guard.literal("REVOKED"),
        code:       Guard.string,
        revoked_at: Guard.string,
    }),


    /**
     *  Checks if the provided object is structurally a valid `InviteDetailsResponse` object.
     */
    is: (value: unknown): value is InviteDetailsResponse =>
        Guard.oneOf(InviteDetailsResponse.isPending, InviteDetailsResponse.isExpired, InviteDetailsResponse.isUsed, InviteDetailsResponse.isRevoked)(value),


    /**
     *  Checks if the provided object is structurally a valid `InviteDetailsResponse[]` object.
     */
    isList: (value: unknown): value is InviteDetailsResponse[] =>
        Guard.arrayOf(InviteDetailsResponse.is)(value),
}



export interface InviteResponse
{
    code:       string
    expires_at: string
}


export const InviteResponse =
{
    /**
     *  Checks if the provided object is structurally a valid `InviteResponse` object.
     */
    is: Guard.object<InviteResponse>({
        code:       Guard.string,
        expires_at: Guard.string
    })
}
