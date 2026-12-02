import { Guard } from "#lib/core/guards.ts"



export interface LoginResponse
{
    token: string
}


export const LoginResponse =
{
    is: Guard.object<LoginResponse>({ token: Guard.string })
}



export interface SignupResponse
{
    token: string
}


export const SignupResponse =
{
    is: Guard.object<SignupResponse>({ token: Guard.string })
}
