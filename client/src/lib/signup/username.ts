//
//
//
// const REGEX      = /^[a-zA-Z0-9_+'.-]+$/
// const MIN_LENGTH = 3
// const MAX_LENGTH = 32
//
//
//
// export type UsernameError =
//     | "ILLEGAL_CHARACTER"
//     | "TOO_LONG"
//     | "TOO_SHORT"
//
//
//
// export interface UsernameValid
// {
//     kind: "valid"
//     value: string
// }
//
//
// export interface UsernameInvalid
// {
//     kind: "invalid"
//     error: UsernameError
// }
//
//
// export const Username = {
//     check(raw: string): Username
//     {
//         if (!REGEX.test(raw))
//         {
//             return { kind: "invalid", error: "ILLEGAL_CHARACTER" }
//         }
//     }
// }
//
//
// export type Username = UsernameInvalid | UsernameValid
