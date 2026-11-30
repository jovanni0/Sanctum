





export type NewPasswordError =
    | "TOO_LONG"
    | "TOO_SHORT"



export interface ValidNewPassword
{
    kind:  "valid"
    value: string
}


export interface InvalidNewPassword
{
    kind:   "invalid"
    reason: NewPasswordError
}

export type NewPassword = InvalidNewPassword | ValidNewPassword


const MIN_LENGTH = 8
const MAX_LENGTH = 128


export const NewPassword = {
    check(raw: string): NewPassword
    {
        if (raw.length < MIN_LENGTH) return { kind: "invalid", reason: "TOO_SHORT" }
        if (raw.length > MAX_LENGTH) return { kind: "invalid", reason: "TOO_LONG" }

        return { kind: "valid", value: raw }
    }
}


