import type { Discovery } from "#lib/features/discovery/discovery.ts"



export declare namespace FakeDiscovery
{
    interface Step
    {
        at_ms: number
        run:   (discovery: FakeDiscovery) => void
    }

    interface Scenario
    {
        name:  string
        slug:  string
        steps: FakeDiscovery.Step[]
    }
}



const SCAN_WINDOW_MS = 7_000
const NAMES = [
    "John's dev server",
    "Living room NAS",
    "Library",
    "Office",
    "Raspberry Pi"
]
export const SCENARIOS: FakeDiscovery.Scenario[] = [
    {
        name:  "one server",
        slug:  "one-server",
        steps: [
            { at_ms: 1500,           run: d => { d.addServer() } },
            { at_ms: SCAN_WINDOW_MS, run: d => { void d.finish() } },
        ],
    },
    {
        name:  "three, staggered",
        slug:  "three-staggered",
        steps: [
            { at_ms: 1200,           run: d => { d.addServer() } },
            { at_ms: 2600,           run: d => { d.addServer() } },
            { at_ms: 5800,           run: d => { d.addServer() } },
            { at_ms: SCAN_WINDOW_MS, run: d => { void d.finish() } },
        ],
    },
    {
        name:  "one appears, then disappears",
        slug:  "one-appear-dissapear",
        steps: [
            { at_ms: 1000,           run: d => { d.addServer() } },
            { at_ms: 2500,           run: d => { d.removeServer() } },
            { at_ms: 4000,           run: d => { d.addServer() } },
            { at_ms: 6000,           run: d => { d.removeServer() } },
            { at_ms: SCAN_WINDOW_MS, run: d => { void d.finish() } },
        ],
    },
    {
        name:  "many (scrolling)",
        slug:  "many",
        steps: Array.from({ length: 12 }, (_, i) => ({ at_ms: 500 + i * 300, run: (d: FakeDiscovery) => { d.addServer() } })),
    },
    {
        name: "nothing found",
        slug: "none-found",
        steps: [{ at_ms: SCAN_WINDOW_MS, run: d => { void d.finish() } }]
    },
    {
        name: "no wifi",
        slug: "no-wifi",
        steps: [{ at_ms: 0, run: d => { void d.fail("no-wifi") } }]
    },
    {
        name: "permission denied",
        slug: "permission-denied",
        steps: [{ at_ms: 0, run: d => { void d.fail("permission-denied") } }]
    },
    {
        name: "error: the search fails",
        slug: "error",
        steps: [{ at_ms: 0, run: d => { void d.fail("error") } }]
    },
]



export class FakeDiscovery implements Discovery
{
    public servers:  Discovery.Server[]     = $state([])
    public status:   Discovery.Status       = $state("idle")
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    public scenario: FakeDiscovery.Scenario = $state(SCENARIOS[1]!)

    private timers:  ReturnType<typeof setTimeout>[] = []
    private next_id = 1



    /**
     *  Start registered scenario.
     */
    public async start(): Promise<void>
    {
        await this.stop()

        this.servers = []
        this.status  = "scanning"

        for (const step of this.scenario.steps)
        {
            const timeout = setTimeout(() => { step.run(this) }, step.at_ms)
            this.timers.push(timeout)
        }
    }


    /**
     *  Stop scenario.
     */
    public async stop(): Promise<void>
    {
        this.timers.forEach(clearTimeout)
        this.timers = []

        return Promise.resolve()
    }


    /**
     * Add a new server to the pool.
     */
    public addServer(): void
    {
        const id = this.next_id++
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const name = NAMES[(id - 1) % NAMES.length]!

        this.servers = [...this.servers, {
            id:      `fake-${id.toString()}`,
            name:    name,
            address: `192.168.1.${(100 + id).toString()}:7490`,
        }]
    }


    /**
     *  Remove a server from the pool.
     */
    public removeServer(id?: string): void
    {
        const target = id ?? this.servers.at(-1)?.id

        this.servers = this.servers.filter(server => server.id !== target)
    }


    /**
     *  Successfully stop discovery.
     */
    public async finish(): Promise<void>
    {
        await this.stop()

        this.status = "finished"
    }


    /**
     *  Stop discovery with error.
     */
    public async fail(status: "no-wifi" | "permission-denied" | "error"): Promise<void>
    {
        await this.stop()

        this.servers = []
        this.status  = status
    }
}
