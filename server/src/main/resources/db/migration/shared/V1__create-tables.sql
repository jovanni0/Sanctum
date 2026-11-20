--
-- Initial database setup.
--


CREATE TABLE account
(
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    username      TEXT        NOT NULL CHECK ( btrim(username) <> '' ),
    password_hash TEXT        NOT NULL,
    role          TEXT        NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
    token_version INTEGER     NOT NULL DEFAULT 1,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX account_username_unique ON account(lower(username));


CREATE TABLE invite
(
    code       TEXT        PRIMARY KEY CHECK ( char_length(code) = 8 ),
    created_by UUID,
    used_by    UUID        UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ,

    CONSTRAINT invite_creator FOREIGN KEY (created_by) REFERENCES account(id) ON DELETE SET NULL,
    CONSTRAINT invite_user    FOREIGN KEY (used_by)    REFERENCES account(id) ON DELETE CASCADE,

    CONSTRAINT invite_use_complete          CHECK ( (used_by IS NULL) = (used_at IS NULL) ),
    CONSTRAINT invite_expiry_after_creation CHECK ( expires_at > created_at )
);
