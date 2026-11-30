


const REGEX      = /^[a-zA-Z0-9_+'.-]+$/
const MIN_LENGTH = 3
const MAX_LENGTH = 32



export type UsernameError =
    | "ILLEGAL_CHARACTER"
    | "TOO_LONG"
    | "TOO_SHORT"



export interface ValidUsername
{
    kind:  "valid"
    value: string
}


export interface InvalidUsername
{
    kind:   "invalid"
    reason: UsernameError
}


export const Username = {
    check(raw: string): Username
    {
        if (raw.length < MIN_LENGTH) return { kind: "invalid", reason: "TOO_SHORT" }
        if (raw.length > MAX_LENGTH) return { kind: "invalid", reason: "TOO_LONG" }
        if (!REGEX.test(raw))        return { kind: "invalid", reason: "ILLEGAL_CHARACTER" }

        return { kind: "valid", value: raw }
    }
}


export type Username = InvalidUsername | ValidUsername
