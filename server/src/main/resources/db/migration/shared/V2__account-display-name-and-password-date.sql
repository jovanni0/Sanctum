--
-- Account display name and password change date; usernames restricted to lowercase letters, digits and `_`.
--


-- existing accounts start with their username as display name
ALTER TABLE account ADD COLUMN display_name TEXT;
UPDATE account SET display_name = username;
ALTER TABLE account
    ALTER COLUMN display_name SET NOT NULL,
    ADD CONSTRAINT account_display_name_not_blank CHECK ( btrim(display_name) <> '' );


-- existing accounts count their password as set when the account was created
ALTER TABLE account ADD COLUMN password_changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
UPDATE account SET password_changed_at = created_at;


-- the unique index is on lower(username), so lowercasing cannot create duplicates; the constraint fails the
-- migration if an existing username has characters the new rule forbids, so those have to be renamed by hand first
UPDATE account SET username = lower(username);
ALTER TABLE account ADD CONSTRAINT account_username_format CHECK ( username ~ '^[a-z0-9_]{3,32}$' );
