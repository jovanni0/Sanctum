<script lang="ts">
    import Branding          from "@sanctum/ui/brand/branding.svelte"
    import Button            from "@sanctum/ui/components/button.svelte"
    import WelcomeBackground from "#lib/assets/welcome background - arturoaez225.webp"

</script>



<welcome-wrapper>
    <image-wrapper>
        <img
            src = { WelcomeBackground }
            alt = ""
        />
    </image-wrapper>

    <content-wrapper>
        <Branding />
        <Button
            size     = "md"
            emphasis = "filled"
            state    = "default"
            href     = "/auto-discovery"
        >
            Let's begin
        </Button>
    </content-wrapper>
</welcome-wrapper>



<style>
    welcome-wrapper
    {
        display:        flex;
        flex-direction: column;
        position:       relative;
        isolation:      isolate;
        min-height:     100dvh;

        image-wrapper
        {
            position: absolute;
            inset:    0;
            z-index:  0;

            img
            {
                width:      100%;
                height:     100%;
                object-fit: cover;
            }

            &::before
            {
                content:         "";
                position:        absolute;
                inset:           0 0 auto 0;
                height:          42%;
                background:      linear-gradient(to bottom, rgb(0 0 0 / 75%), rgb(0 0 0 / 0%));
                backdrop-filter: blur(2px);
            }

            &::after
            {
                content:         "";
                position:        absolute;
                inset:           auto 0 0 0;
                height:          21%;
                backdrop-filter: blur(2px);
            }
        }
    }

    content-wrapper
    {
        display:         flex;
        flex-direction:  column;
        align-items:     center;
        justify-content: space-between;
        flex:            1;
        position:        relative;
        z-index:         1;
        color:           var(--text-on-strong-default);
        padding:         15dvh var(--space-06);

        :global(a)
        {
            align-self: stretch;
        }
    }
</style>
