import { sveltekit }    from "@sveltejs/kit/vite"
import { defineConfig } from "vitest/config"
import adapter          from "@sveltejs/adapter-static"



export default defineConfig({
    plugins: [
        sveltekit({
            compilerOptions: {
                // force runes mode, except for libraries in node_modules; can be removed in Svelte 6
                runes: ({ filename }) =>
                    filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
            },

            // single-page app: Capacitor serves index.html for every route
            adapter: adapter({ fallback: "index.html" }),
        }),
    ],
    server: {
        fs: {
            allow: ["../packages"],
        },
    },

    test: {
        include: ["tests/vitest/**/*.test.ts"],
    },
})
