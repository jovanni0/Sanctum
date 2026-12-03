<script lang="ts">
    import type { SignupScenario }        from "#lib/dev/fake-signup-client.ts"
    import      { SIGNUP_DEFAULT_INPUTS } from "#lib/dev/fake-signup-client.ts"
    import      { SIGNUP_SCENARIOS }      from "#lib/dev/fake-signup-client.ts"
    import      { SvelteURLSearchParams } from "svelte/reactivity"



    let run   = $state(0)
    let theme = $state<"light" | "dark">("light")


    /**
     *  The frame URL: the scenario's inputs (valid defaults otherwise), submitted unless the scenario says not to.
     */
    function frameUrl(scenario: SignupScenario): string
    {
        const inputs = { ...SIGNUP_DEFAULT_INPUTS, ...scenario.inputs }
        const params = new SvelteURLSearchParams({ scenario: scenario.slug, ...inputs, theme })

        if (scenario.submit !== false)
        {
            params.set("submit", "")
        }

        return `/signup?${params.toString()}`
    }
</script>



<page-wrapper>
    <gallery-toolbar>
        <button onclick = { () => { run++ } }>Replay all</button>
        <button onclick = { () => { theme = theme === "light" ? "dark" : "light" } }>Theme: { theme }</button>
    </gallery-toolbar>

    <gallery-grid>
        {#each SIGNUP_SCENARIOS as scenario (scenario.slug)}
            <figure>
                <figcaption>{ scenario.name }</figcaption>

                {#key run}
                    <iframe
                        title  = { scenario.name }
                        src    = { frameUrl(scenario) }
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
