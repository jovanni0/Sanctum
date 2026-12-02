<script lang="ts">
    import { LOGIN_SCENARIOS } from "#lib/dev/fake-login-client.ts";

    let run   = $state(0)
    let theme = $state<"light" | "dark">("light")
</script>



<page-wrapper>
    <gallery-toolbar>
        <button onclick = { () => { run++ } }>Replay all</button>
        <button onclick = { () => { theme = theme === "light" ? "dark" : "light" } }>Theme: { theme }</button>
    </gallery-toolbar>

    <gallery-grid>
        {#each LOGIN_SCENARIOS as scenario (scenario.slug)}
            <figure>
                <figcaption>{ scenario.name }</figcaption>

                {#key run}
                    <iframe
                        title  = { scenario.name }
                        src    = "/login?scenario={ scenario.slug }&username=reader&password=password123{ scenario.submit === false ? "" : "&submit" }&theme={ theme }"
                        width  = "400"
                        height = "880"
                    ></iframe>
                {/key}
            </figure>
        {/each}
    </gallery-grid>
</page-wrapper>



<style>
    page-wrapper
    {
        display: flex;
        flex-direction: column;
        overflow: auto;
        height: 100vh;
    }

    gallery-toolbar
    {
        display: flex;
        gap:     8px;
        padding: 16px;
    }

    gallery-grid
    {
        display:   flex;
        flex-wrap: wrap;
        gap:       24px;
        padding:   0 16px 16px;
    }

    figure
    {
        margin: 0;
    }

    iframe
    {
        display:       block;
        border:        1px solid #8884;
        border-radius: 24px;
    }
</style>
