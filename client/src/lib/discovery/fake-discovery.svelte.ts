import type {DiscoveredServer, DiscoveryStatus, ServerDiscovery} from "#lib/discovery/server-discovery.ts";


export interface FakeStep
{
    at_ms: number
    run:   (discovery: FakeDiscovery) => void
}

export interface FakeScenario
{
    name:  string
    slug:  string
    steps: FakeStep[]
}


const SCAN_WINDOW_MS = 7_000
const NAMES = [
    "John's dev server",
    "Living room NAS",
    "Library",
    "Office",
    "Raspberry Pi"
]


export const SCENARIOS: FakeScenario[] = [
    {
        name:  "one server",
        slug:  "one-server",
        steps: [
            { at_ms: 1500,           run: d => d.addServer() },
            { at_ms: SCAN_WINDOW_MS, run: d => d.finish() },
        ],
    },
    {
        name:  "three, staggered",
        slug:  "three-staggered",
        steps: [
            { at_ms: 1200,           run: d => d.addServer() },
            { at_ms: 2600,           run: d => d.addServer() },
            { at_ms: 5800,           run: d => d.addServer() },
            { at_ms: SCAN_WINDOW_MS, run: d => d.finish() },
        ],
    },
    {
        name:  "one appears, then disappears",
        slug:  "one-appear-dissapear",
        steps: [
            { at_ms: 1000,           run: d => d.addServer() },
            { at_ms: 2500,           run: d => d.removeServer() },
            { at_ms: 4000,           run: d => d.addServer() },
            { at_ms: 6000,           run: d => d.removeServer() },
            { at_ms: SCAN_WINDOW_MS, run: d => d.finish() },
        ],
    },
    {
        name:  "many (scrolling)",
        slug:  "many",
        steps: Array.from({ length: 12 }, (_, i) => ({ at_ms: 500 + i * 300, run: (d: FakeDiscovery) => d.addServer() })),
    },
    {
        name: "nothing found",
        slug: "none-found",
        steps: [{ at_ms: SCAN_WINDOW_MS, run: d => d.finish() }]
    },
    {
        name: "no wifi",
        slug: "no-wifi",
        steps: [{ at_ms: 0, run: d => d.fail("no-wifi") }]
    },
    {
        name: "permission denied",
        slug: "permission-denied",
        steps: [{ at_ms: 0, run: d => d.fail("permission-denied") }]
    },
]


export class FakeDiscovery implements ServerDiscovery
{
    public servers:  DiscoveredServer[] = $state([])
    public status:   DiscoveryStatus    = $state("idle")
    public scenario: FakeScenario       = $state(SCENARIOS[1]!)

    private timers:  ReturnType<typeof setTimeout>[] = []
    private next_id: number                          = 1


    public start(): void
    {
        this.stop()

        this.servers = []
        this.status  = "scanning"

        for (const step of this.scenario.steps)
        {
            const timeout = setTimeout(() => { step.run(this) }, step.at_ms)
            this.timers.push(timeout)
        }
    }


    public stop(): void
    {
        this.timers.forEach(clearTimeout)
        this.timers = []
    }


    public play(scenario: FakeScenario): void
    {
        this.scenario = scenario
        this.start()
    }


    public addServer(): void
    {
        const id = this.next_id++
        const name = NAMES[(id - 1) % NAMES.length]!

        this.servers = [...this.servers, {
            id:      `fake-${id.toString()}`,
            name:    name,
            address: `192.168.1.${(100 + id).toString()}:7490`,
        }]
    }


    public removeServer(id?: string): void
    {
        const target = id ?? this.servers.at(-1)?.id

        this.servers = this.servers.filter(server => server.id !== target)
    }


    public finish(): void
    {
        this.stop()

        this.status = "finished"
    }


    public fail(status: "no-wifi" | "permission-denied"): void
    {
        this.stop()

        this.servers = []
        this.status  = status
    }
}
