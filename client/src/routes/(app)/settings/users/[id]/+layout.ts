import type { LayoutLoad } from "./$types"
import      { redirect }   from "@sveltejs/kit"
import      { error }      from "@sveltejs/kit"



export const load: LayoutLoad = async ({ params, parent }) =>
{
    const { user_manager } = await parent()

    const user_id     = params.id
    const cached_user = user_manager.users.find(user => user.id === user_id)

    if (cached_user !== undefined)
    {
        return { initial_user: cached_user, user_id }
    }

    const result = await user_manager.refreshOne(params.id)

    switch (result.kind)
    {
        case "success":     return { initial_user: result.user, user_id }
        case "not-found":   redirect(307, "/settings/users")
        case "self-action": redirect(307, "/settings/account")
        case "forbidden":   redirect(307, "/settings")

        default:            error(503, "Can't reach the server to load this user.")
    }
}
