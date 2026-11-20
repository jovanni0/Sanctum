## Dev work

When developing the server, add a file in the project root `docker-compose.override.yaml` with:
```yaml
services:
    db:
        ports:
            - "5432:5432"
```
and run the database with `docker compose up db`.

To run the server proper, copy `.env.example` to `.env` and go to `Run > Edit Configurations` and select `MainKt` configuration and add the `.env` file in `Environment variables` field.
