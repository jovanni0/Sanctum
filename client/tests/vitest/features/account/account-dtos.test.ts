import      { describe }        from "vitest"
import      { expect }          from "vitest"
import      { it }              from "vitest"
import      { AccountResponse } from "#lib/features/account/account-dtos.ts"
import      { AccountRole }     from "#lib/features/account/account-dtos.ts"



const ACCOUNT: AccountResponse = {
    id:                   "00000000-0000-0000-0000-000000000001",
    username:             "reader",
    display_name:         "Reader",
    role:                 "USER",
    password_changed_at:  "2026-01-01T00:00:00Z",
    created_at:           "2026-01-01T00:00:00Z",
    status:               "ACTIVE",
    must_change_password: false,
}



describe("AccountRole.is", () =>
{
    it.each(["USER", "ADMIN"])("accepts %s", (role) =>
    {
        expect(AccountRole.is(role)).toBe(true)
    })


    it.each([
        ["a lowercase role", "user"],
        ["an unknown role",  "OWNER"],
        ["an empty string",  ""],
        ["a non-string",     1],
        ["null",             null],
    ])("rejects %s", (_name, value) =>
    {
        expect(AccountRole.is(value)).toBe(false)
    })
})



describe("AccountResponse.is", () =>
{
    it("accepts a complete account", () =>
    {
        expect(AccountResponse.is(ACCOUNT)).toBe(true)
    })


    it.each([
        "id",
        "username",
        "display_name",
        "role",
        "password_changed_at",
        "created_at",
        "status",
        "must_change_password"
    ])("rejects an account without %s", (field) =>    {
        const without_field = Object.fromEntries(Object.entries(ACCOUNT).filter(([key]) => key !== field))

        expect(AccountResponse.is(without_field)).toBe(false)
    })


    it("rejects an account with an invalid role", () =>
    {
        expect(AccountResponse.is({ ...ACCOUNT, role: "OWNER" })).toBe(false)
    })


    it("rejects an account with a non-string id", () =>
    {
        expect(AccountResponse.is({ ...ACCOUNT, id: 1 })).toBe(false)
    })


    it.each([
        ["a string",  "false"],
        ["a number",  0],
        ["null",      null],
    ])("rejects an account whose must_change_password is %s", (_name, value) =>
    {
        expect(AccountResponse.is({ ...ACCOUNT, must_change_password: value })).toBe(false)
    })
})
