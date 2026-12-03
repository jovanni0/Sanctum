<script lang="ts">
    import type { PingScenario }          from "#lib/dev/fake-ping-client.ts"
    import      { PING_SCENARIOS }        from "#lib/dev/fake-ping-client.ts"
    import      { SvelteURLSearchParams } from "svelte/reactivity"



    let run   = $state(0)
    let theme = $state<"light" | "dark">("light")


    /**
     *  The frame URL: the scenario's address (a LAN address by default), submitted unless the scenario says not to.
     */
    function frameUrl(scenario: PingScenario): string
    {
        const params = new SvelteURLSearchParams({ scenario: scenario.slug, address: scenario.address ?? "192.168.1.10", theme })

        if (scenario.submit !== false)
        {
            params.set("check", "")
        }

        return `/server-address?${params.toString()}`
    }
</script>



<page-wrapper>
    <gallery-toolbar>
        <button onclick = { () => { run++ } }>Replay all</button>
        <button onclick = { () => { theme = theme === "light" ? "dark" : "light" } }>Theme: { theme }</button>
    </gallery-toolbar>

    <gallery-grid>
        {#each PING_SCENARIOS as scenario (scenario.slug)}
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
