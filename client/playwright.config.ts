import { defineConfig } from "@playwright/test"
import { devices }      from "@playwright/test"



export default defineConfig({
    testDir: "tests/e2e",
    use:
    {
        ...devices["Pixel 7"],
        baseURL: "http://localhost:5174",
        trace:   "retain-on-failure",
        launchOptions:
        {
            slowMo: Number(process.env["SLOMO"] ?? 0)
        }
    },
    webServer:
    {
        command:             "pnpm vite dev --port 5174",
        url:                 "http://localhost:5174",
        reuseExistingServer: true,
    },
})
