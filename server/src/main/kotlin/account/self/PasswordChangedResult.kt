package dev.jovanni0.sanctum.server.account.self

import dev.jovanni0.sanctum.server.account.AccountRow
import dev.jovanni0.sanctum.server.account.toAccountResponse



/**
 *  A password change signs out every device, so the caller gets a new token to stay signed in.
 */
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
