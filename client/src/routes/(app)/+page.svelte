<script lang="ts">
    import {session_manager} from "#lib/composition-root.ts"
    import Button from "@sanctum/ui/components/button.svelte"



    const username = $derived(session_manager.current.kind === "authenticated" ? session_manager.current.user.username : "")

    function signOut(): void
    {
        void session_manager.signOut()
    }
</script>



<h1>You are logged in as {username}</h1>
<Button onclick = { signOut }>Sign out</Button>
