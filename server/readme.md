# Sanctum server

The Sanctum API: Kotlin, Ktor, Exposed and PostgreSQL. Every account gets its own database schema (`tenant_<id>`)
next to the shared `public` one. The routes, request and response bodies and error codes are in [API.md](API.md).


## Requirements

- JDK 25
- Docker with Compose, for the database and for the tests


## Configuration: `.env`

All configuration comes from environment variables. Copy the example and fill in the empty values:

```sh
cp .env.example .env
```

| Variable                                  | What it is                                                                                   |
|-------------------------------------------|----------------------------------------------------------------------------------------------|
| `PORT`                                    | port of the HTTP API                                                                         |
| `DISCOVERY_PORT`                          | UDP port the app's server discovery listens on; must differ from `PORT`                      |
| `SERVER_NAME`                             | the name the app shows for this server                                                       |
| `SERVER_HTTPS`                            | `true` only when a reverse proxy serves the API over HTTPS                                   |
| `SEED_ADMIN_PASSWORD`                     | password of the `admin` account created when the server has no admin (at least 8 characters) |
| `STORAGE_DIR`                             | where files are stored; `/app/files` inside the container                                    |
| `DB_URL`                                  | JDBC URL of the database, see below                                                          |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`       | the database's name and credentials; Compose creates the database with them                  |
| `JWT_SECRET`                              | at least 32 characters; generate one with `openssl rand -base64 48`                          |
| `JWT_ISSUER`, `JWT_AUDIENCE`, `JWT_REALM` | token settings; the defaults are fine                                                        |

`DB_URL` depends on where the server runs:
- server in Docker, next to the database: `jdbc:postgresql://db:5432/sanctum`
- server on your machine (IntelliJ or Gradle), database in Docker: `jdbc:postgresql://localhost:5432/sanctum`

The server refuses to start if a variable is missing or invalid, and the error names it.


## Running

### Everything in Docker

```sh
docker compose up -d --build # build the image and start the database and the server
docker compose logs -f app   # follow the server's log
docker compose down          # stop; the database and files are kept in volumes
docker compose down -v       # stop and delete the database and files
```

### Development: database in Docker, server from the IDE

1. Publish the database port with a `docker-compose.override.yaml` next to `docker-compose.yaml`.
   ```yaml
   services:
       db:
           ports:
               - "5432:5432"
   ```
2. Start only the database:
   ```sh
   docker compose up -d db
   ```
3. Set `DB_URL` in `.env` to `jdbc:postgresql://localhost:5432/sanctum`.
4. Run the server:
   - IntelliJ: `Run > Edit Configurations`, select the `MainKt` configuration and add the `.env` file in the
     `Environment variables` field.
   - or from a terminal:
     ```sh
     set -a; source .env; set +a
     ./gradlew run
     ```

On every start the server migrates the `public` schema and every account's schema to the latest version. On the
first start it also creates the `admin` account with `SEED_ADMIN_PASSWORD`.

To look at the database (DBeaver or similar), connect to `localhost:5432` with `DB_NAME`, `DB_USER` and
`DB_PASSWORD`. Each account's data is in its `tenant_<id without hyphens>` schema. DBeaver caches the schema list:
if a schema that was dropped still shows, refresh the connection.

### Trying the API by hand

`http-requests/` holds requests for IntelliJ's HTTP client. Pick the `local` environment and run the login request in
`authentication.http` first: it stores the token the other requests use.


## Building

```sh
./gradlew buildFatJar                   # build/libs/sanctum-server.jar
java -jar build/libs/sanctum-server.jar # needs the variables from .env in the environment
```

The `Dockerfile` does the same in two stages, so building the image doesn't need a local JDK.


## Tests

The tests need Docker running: Testcontainers starts its own PostgreSQL container, so the Compose database doesn't
need to be up. Each test class that uses the database gets a database of its own.

```sh
./gradlew test                                    # every test
./gradlew test --tests "*AdminAccountRoutesTests" # one class
./gradlew test --tests "*Invite*"                 # every class matching a pattern
```

The report is in `build/reports/tests/test/index.html`.

How the tests are split:
- **route tests** (`*RoutesTests`) go through HTTP with the real route tree (`TestApi`) and check the contract in
  `API.md`: status, error code, response body, and what the call changed or, when refused, didn't change
- **service tests** (`*ServiceTests`) cover what HTTP can't reach, like the last-admin rules or a caller that loses its
  role in the middle of a request
- the other classes are unit tests of single pieces (`Username`, `PasswordHasher`, the plugins, etc)


## Coverage: Kover

```sh
./gradlew koverHtmlReport # build/reports/kover/html/index.html
./gradlew koverXmlReport  # build/reports/kover/report.xml
./gradlew koverLog        # totals in the terminal
```

Each task runs the tests first. Use it to find code no test runs, not as a goal in itself: a line that runs isn't
necessarily checked. DTOs, `Main` and `ServerConfig` are left out of the report (`kover { }` in `build.gradle.kts`).


## Mutation testing: PIT

```sh
./gradlew pitest  # build/reports/pitest/index.html and mutations.xml
```

PIT makes small changes to the compiled code (flips a condition, removes a call, changes a return value) and reruns
the tests for each one. A change no test notices ("survived") is behaviour the tests don't check. A full run takes
several minutes, since many tests use the database.

The configuration is in `pitest { }` in `build.gradle.kts`: which packages are mutated, which tests run, and the
generated code that is left out.

Reading the report:
- **test strength** (killed / mutants some test reaches) is the number to watch; keep it above 90% and every
  survivor explained
- survivors and "no coverage" entries described as *removed call to `kotlin/ResultKt::throwOnFailure`* or *replaced
  return value with null for `…invokeSuspend`* are the coroutine code Kotlin generates for `suspend` functions, not
  gaps in the tests; ignore them
- the remaining "no coverage" lines are paths that need two requests to race (a username taken between the check and
  the write, an account deleted during a request)
