ALTER TABLE invite
    ADD COLUMN revoked_at TIMESTAMPTZ,
    ADD CONSTRAINT invite_used_or_revoked     CHECK ( used_at IS NULL OR revoked_at IS NULL ),
    ADD CONSTRAINT invite_revoked_after_creation CHECK ( revoked_at IS NULL OR revoked_at >= created_at );
