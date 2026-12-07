import type { SessionStorage }  from "#lib/core/session/session-storage.ts"
import type { AccountResponse } from "#lib/features/account/account-dtos.ts"
import type { SessionManager }  from "#lib/core/session/session-manager.ts"
import      { Session }         from "#lib/core/session/session.ts"



export class PersistedSessionManager implements SessionManager
{
    private readonly session_storage: SessionStorage

    public current: Session = $state(Session.none())

    public readonly server = $derived(this.current.kind !== "none" ? this.current.server : null)
    public readonly token = $derived(this.current.kind === "authenticated" ? this.current.token : null)



    /**
     *  SessionManger.
     */
    private constructor(storage: SessionStorage)
    {
        this.session_storage = storage
    }


    /**
     *  Creates a new `SessionManager` instance and loads the last session from the provided `SessionStorage`.
     */
    public static async create(storage: SessionStorage): Promise<PersistedSessionManager>
    {
        const session_manager = new PersistedSessionManager(storage)
        await session_manager.restore()

        return session_manager
    }


    /**
     *  Connect to a new server. Always drops a previous session data.
     */
    public async connect(server: Session.ServerInfo): Promise<void>
    {
        await this.setSession(Session.connected(server))
    }


    /**
     *  Updates the token and user data for the current session. Requires a previous session to be present which contains
     *  server info. If no such session exists, it throws `Error`.
     */
    public async signIn(token: string, user: AccountResponse): Promise<void>
    {
        if (this.current.kind === "none")
        {
            throw new Error("Cannot authenticate without a server.")
        }

        await this.setSession(Session.authenticated(this.current.server, token, user))
    }


    /**
     *  Updates the user data for the current session. Requires the session to be authenticated.
     */
    public async updateUser(user: AccountResponse): Promise<void>
    {
        if (this.current.kind !== "authenticated")
        {
            throw new Error("Cannot update user without being authenticated.")
        }

        await this.setSession(Session.authenticated(this.current.server, this.current.token, user))
    }


    /**
     *  Removes `token` and `user` info from the session if the session is authenticated.
     */
    public async signOut(): Promise<void>
    {
        if (this.current.kind === "authenticated")
        {
            await this.setSession(Session.connected(this.current.server))
        }
    }


    /**
     *  Drops all session info.
     */
    public async disconnect(): Promise<void>
    {
        await this.setSession(Session.none())
    }


    /**
     *  Restore the session from the session storage.
     */
    private async restore(): Promise<void>
    {
        this.current = await this.session_storage.load()
    }


    /**
     *  Decide what to do with the session. If it is `NoSession` clear the session storage, else update it.
     *  Always updates the `current` property.
     */
    private async setSession(next: Session): Promise<void>
    {
        this.current = next

        if (next.kind === "none")
        {
            await this.session_storage.clear()
        }
        else
        {
            await this.session_storage.save(next)
        }
    }
}
