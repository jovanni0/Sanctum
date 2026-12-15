```
/
|- GET ping
|- auth/
    |- POST login
    |- POST signup
|- accounts/
    |- GET (AS)
    |- me/
        |- GET           (ST)
        |- DELETE        (S)
        |- PATCH display-name (S)
        |- PUT username  (S)
        |- PUT password  (S)
        |- POST password/complete-reset (ST)
        |- POST demote   (AS)
    |- {id}/
        |- GET           (AS)
        |- DELETE        (AS)
        |- PUT role      (AS)
        |- PUT status    (AS)
        |- POST reset-password (AS)
        |- POST sign-out (AS)
|- invites/
    |- GET  (AS)
    |- POST (AS)
    |- {code}/
        |- POST revoke   (AS)
        |- DELETE revoke (AS)
```

legend:
- S = secured, requires bearer token
- A = admin only
- T = also allowed while the account has a temporary password

All timestamps are ISO-8601 strings in UTC, like `2026-12-15T15:24:00Z`.
Errors are returned as `{ error: ErrorCode, message: string }`; only `error` is meant for the client to check.

## Errors on every route

These are not repeated under each route:
- 500 `INTERNAL`            a bug on the server
- 400 `REQUEST_MALFORMED`   routes with a body: invalid JSON, missing or unknown fields

(S) routes:
- 401 `UNAUTHORIZED`             token missing, invalid, signed out or the account was deleted: the session is over
- 403 `SUSPENDED`                the account is suspended
- 403 `PASSWORD_CHANGE_REQUIRED` the account has a temporary password; not returned by (T) routes

(A) routes:
- 403 `FORBIDDEN` the account is not an admin

routes with `{id}` or `{code}`:
- 400 `PARAMETER_MALFORMED` the parameter is not a UUID / not an invite code

## discovery/

DISCOVERY:
- request:  `DISCOVER_SANCTUM`
- response: `{ type: string, name: string, port: number, https: boolean }`

## status/

GET /ping:
- request:  none
- response: `{ type: string, name: string, api_version: number }`
- errors:   none

## authentication/

POST /auth/login:
- request:  `{ username: string, password: string }` // the username is matched ignoring case
- response: `{ token: string }`
- errors:
    - 401 `CREDENTIALS_INVALID`        unknown username or wrong password
    - 403 `SUSPENDED`
    - 401 `TEMPORARY_PASSWORD_EXPIRED` the temporary password from an admin reset is older than 48h
    - 429 `TOO_MANY_REQUESTS`          // note: when rate limiting is added

POST /auth/signup:
- request:  `{ invite_code: string, username: string, display_name: string, password: string }`
- response: 201 `{ token: string }`
- errors:
    - 400 `INVITE_INVALID`       the invite does not exist, is expired, revoked or has been used
    - 400 `USERNAME_INVALID`     is not between 3-32 characters of `[a-z][0-9]_`
    - 400 `DISPLAY_NAME_INVALID` is empty, longer than 32 characters or contains control characters
    - 400 `PASSWORD_INVALID`     is not between 8-128 characters
    - 409 `USERNAME_TAKEN`       user with that name already exists

## account/

AccountResponse =
```
{
    id:                   string
    username:             string
    password_changed_at:  string
    must_change_password: boolean
    display_name:         string
    created_at:           string
    role:                 USER | ADMIN
    status:               ACTIVE | SUSPENDED
}
```

PasswordUpdateResponse =
```
{
    token:   string,
    account: AccountResponse
}
```
> [!NOTE]
> changing the password signs out every device, `token` keeps the caller signed in.

(ST) GET /accounts/me:
- request:  none
- response: AccountResponse
- errors:   none

(S) DELETE /accounts/me
- request:  `{ password: string }`
- response: 204 none
- errors:
    - 403 `PASSWORD_INCORRECT`
    - 409 `LAST_ADMIN`

(S) PATCH /accounts/me/display-name
- request:  `{ display_name: string }`
- response: AccountResponse
- errors:
    - 400 `DISPLAY_NAME_INVALID`

(S) PUT /accounts/me/username
- request:  `{ new_username: string, password: string }`
- response: AccountResponse
- errors:
    - 400 `USERNAME_INVALID`
    - 409 `USERNAME_TAKEN`
    - 403 `PASSWORD_INCORRECT` // different from `UNAUTHORIZED` so the user is not disconnected
// note: changing to the current username is not an error, the account is returned unchanged.

(S) PUT /accounts/me/password
- request:  `{ current_password: string, new_password: string }`
- response: PasswordUpdateResponse
- errors:
    - 400 `PASSWORD_INVALID`   is not between 8-128 characters, or is the same as the current one
    - 403 `PASSWORD_INCORRECT`

(ST) POST /accounts/me/password/complete-reset
- request:  `{ new_password: string }`
- response: PasswordUpdateResponse
- errors:
    - 400 `PASSWORD_INVALID`             is not between 8-128 characters, or is the same as the temporary one
    - 409 `PASSWORD_CHANGE_NOT_REQUIRED` the account has no temporary password

(AS) POST /accounts/me/demote
- request:  none
- response: AccountResponse
- errors:   409 `LAST_ADMIN`

---

(AS) GET /accounts
- request:  none
- response: AccountResponse[] // sorted by display name, the caller included
- errors:   none

(AS) GET /accounts/{id}
- request:  none
- response: AccountResponse
- errors:
    - 409 `SELF_ACTION`
    - 404 `ACCOUNT_NOT_FOUND`

(AS) PUT /accounts/{id}/role
- request:  `{ new_role: USER | ADMIN, password?: string }` // the caller's password, required only for promotion
- response: AccountResponse
- errors:
    - 409 `SELF_ACTION`
    - 400 `PASSWORD_REQUIRED`   // when promoting
    - 403 `PASSWORD_INCORRECT`  // when promoting
    - 404 `ACCOUNT_NOT_FOUND`
    - 409 `LAST_ADMIN`          // when demoting; defensive: only if the caller loses its own admin role during the request

(AS) POST /accounts/{id}/reset-password
- request:  none
- response: `{ temporary_password: string, expires_at: string }`
- errors:
    - 409 `SELF_ACTION`
    - 404 `ACCOUNT_NOT_FOUND`
// note: the target is signed out everywhere and has to replace the password before `expires_at` (48h).

(AS) POST /accounts/{id}/sign-out
- request:  none
- response: none
- errors:
    - 409 `SELF_ACTION`
    - 404 `ACCOUNT_NOT_FOUND`

(AS) PUT /accounts/{id}/status
- request:  `{ new_status: ACTIVE | SUSPENDED }`
- response: AccountResponse
- errors:
    - 409 `SELF_ACTION`
    - 404 `ACCOUNT_NOT_FOUND`
    - 409 `LAST_ADMIN`          // defensive: only if the caller loses its own admin role during the request

(AS) DELETE /accounts/{id}
- request:  `{ password: string }` // the caller's password
- response: 204 none
- errors:
    - 409 `SELF_ACTION`
    - 403 `PASSWORD_INCORRECT`
    - 403 `FORBIDDEN`          // also when the caller was demoted in the meantime
    - 404 `ACCOUNT_NOT_FOUND`

## invite/

InviteDetailsResponse =
```
{
    code:       string
    status:     PENDING | USED | EXPIRED | REVOKED
    expires_at: string
    revoked_at: string | null               // set when REVOKED
    used_at:    string | null               // set when USED
    used_by:    { username: string } | null // set when USED
}
```

(AS) GET /invites
- request:  none
- response: InviteDetailsResponse[] // latest expiry first
- errors:   none

(AS) POST /invites:
- request:  none
- response: 201 `{ code: string, expires_at: string }` // valid for 7 days
- errors:   none

(AS) POST /invites/{code}/revoke
- request:  none
- response: InviteDetailsResponse
- errors:
    - 409 `INVITE_NOT_PENDING` // the invite is used or expired; revoking a revoked invite is not an error
    - 404 `INVITE_NOT_FOUND`

(AS) DELETE /invites/{code}/revoke
- request:  none
- response: InviteDetailsResponse
- errors:
    - 409 `INVITE_NOT_PENDING` // the invite is used or expired; restoring a pending invite is not an error
    - 404 `INVITE_NOT_FOUND`
