package dev.jovanni0.sanctum.server.account.self

import dev.jovanni0.sanctum.server.account.AccountRow
import dev.jovanni0.sanctum.server.account.toAccountResponse



data class PasswordChangedResult(
    val token:   String,
    val account: AccountRow
)
{
    fun toPasswordUpdateResponse(): PasswordUpdatedResponse
    {
        return PasswordUpdatedResponse(
            token = this.token,
            account = this.account.toAccountResponse()
        )
    }
}
