<script lang="ts">
    import Logo          from "@sanctum/ui/brand/logo.svelte"


    let {
        servers,
        is_searching,
        cycle_duration     = 3000,
        class: class_name,
    }: {
        servers:         string[]
        is_searching:    boolean
        cycle_duration?: number
        class?:          string | undefined
    } = $props()


    interface DotInfo
    {
        id:       string
        left:     number
        top:      number
        diameter: number
    }


    const INNER_RING_DIAMETER  = 30
    const MIDDLE_RING_DIAMETER = 60
    const OUTER_RING_DIAMETER  = 90
    const WAVE_START_DIAMETER  = 25
    const MIN_SPAWN_DIAMETER   = 30
    const MAX_SPAWN_DIAMETER   = 85

    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const dot_positions = new Map<string, DotInfo>()

    const dots: DotInfo[] = $derived(servers.map(server => assignDotPosition(server)))


    /**
     *  Assigns a random position for the server dot. If the server already has a dot, return the previous values, else
     *  generate a new position.
     */
    function assignDotPosition(id: string): DotInfo
    {
        const dot_info = dot_positions.get(id)

        if (dot_info !== undefined)
        {
            return dot_info
        }

        const angle    = Math.random() * Math.PI * 2
        const diameter = MIN_SPAWN_DIAMETER + Math.random() * (MAX_SPAWN_DIAMETER - MIN_SPAWN_DIAMETER)
        const left     = 50 + (diameter / 2) * Math.cos(angle)
        const top      = 50 + (diameter / 2) * Math.sin(angle)
        const dot      = { id, left, top, diameter }

        dot_positions.set(id, dot)

        return dot
    }


    /**
     *  Calculates the moment (as a percentage) in the animation the radar wave hits the dot.
     */
    function delayFactor(diameter: number): number
    {
        return (diameter - WAVE_START_DIAMETER) / (100 - WAVE_START_DIAMETER)
    }
</script>



<discovery-radar
    style           = "--cycle-duration: { cycle_duration }ms;"
    class:searching = { is_searching }
    class           = {[ class_name ]}
>
    <radar-ring style = "width: {INNER_RING_DIAMETER}%;  height: {INNER_RING_DIAMETER}%;"></radar-ring>
    <radar-ring style = "width: {MIDDLE_RING_DIAMETER}%; height: {MIDDLE_RING_DIAMETER}%;"></radar-ring>
    <radar-ring style = "width: {OUTER_RING_DIAMETER}%;  height: {OUTER_RING_DIAMETER}%;"></radar-ring>

    <radar-pulse></radar-pulse>

    {#each dots as dot (dot.id)}
        <radar-dot style = "left: {dot.left}%; top: {dot.top}%; --delay-factor: {delayFactor(dot.diameter)};"></radar-dot>
    {/each}

    <Logo class = "logo"></Logo>
</discovery-radar>



<style>
    discovery-radar
    {
        position:     relative;
        width:        250px;
        aspect-ratio: 1;

        transition: width 0.4s ease;
        animation:  radar-sweep var(--cycle-duration) linear infinite;

        &:not(.searching)
        {
            animation: none;

            radar-pulse
            {
                display: none;
            }
        }

        radar-ring,
        radar-pulse,
        :global(svg.logo)
        {
            position:  absolute;
            top:       50%;
            left:      50%;
            transform: translate(-50%, -50%);
        }

        radar-ring,
        radar-pulse,
        radar-dot
        {
            border-radius: 100%;
            aspect-ratio:  1;
        }

        radar-ring
        {
            border: var(--border-width-default) solid var(--border-neutral-subtle);
        }

        radar-pulse
        {
            border:  var(--border-width-focus) solid var(--text-accent-subtle);
            width:   calc(25% + var(--wave-progress) * 75%);
            opacity: calc(1 - var(--wave-progress));
        }

        radar-dot
        {
            --diff:  calc(var(--wave-progress) - var(--delay-factor));
            --flash: max(0, 1 - abs(var(--diff) * 20));

            position:         absolute;
            width:            6px;
            background-color: var(--bg-accent-strong);
            filter:           drop-shadow(0 0 calc(2px * var(--flash)) var(--bg-accent-strong));
            transform:
                translate(-50%, -50%)
                scale(calc(1 + 0.4 * var(--flash)));
        }

        :global(svg.logo)
        {
            color: var(--text-accent-default);
        }
    }

    @property --wave-progress
    {
        syntax:        "<number>";
        inherits:      true;
        initial-value: 0;
    }

    @keyframes radar-sweep
    {
        from
        {
            --wave-progress: 0;
        }

        to
        {
            --wave-progress: 1;
        }
    }
</style>
