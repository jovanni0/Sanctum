import type { PageLoad } from "./$types"



export const load: PageLoad = ({ params }) =>
{
    return {
        user_id: params.id
    }
}
