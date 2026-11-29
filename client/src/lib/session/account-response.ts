


export type AccountRole = "USER" | "ADMIN"


export type AccountResponse = {
    id:         string,
    username:   string,
    role:       AccountRole,
    created_at: string
}
