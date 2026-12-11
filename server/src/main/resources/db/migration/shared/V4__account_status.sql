ALTER TABLE account
    ADD COLUMN status TEXT NOT NULL DEFAULT 'ACTIVE',
    ADD CONSTRAINT account_status_valid CHECK (status IN ('ACTIVE', 'SUSPENDED'));
