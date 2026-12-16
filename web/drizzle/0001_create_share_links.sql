-- Migration: 0001_create_share_links
-- Wave 11D: Accountant Sharing — initial schema
--
-- Stores AES-256-GCM encrypted expense snapshots.
-- The server is zero-knowledge: it cannot decrypt the data in `snapshot`.

CREATE TABLE IF NOT EXISTS share_links (
  -- nanoid(12) identifier, used in URL path /s/{id}
  id                TEXT        PRIMARY KEY,

  -- AES-256-GCM encrypted JSON blob (base64-encoded ShareSnapshot)
  snapshot          TEXT        NOT NULL,

  -- Base64-encoded 12-byte GCM initialization vector
  iv                TEXT        NOT NULL,

  -- Optional { expenseId: vercelBlobUrl } receipt image map (JSONB)
  receipt_urls      JSONB,

  -- Expiry timestamp — server returns 404 after this
  expires_at        TIMESTAMPTZ NOT NULL,

  -- Row creation timestamp
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Human-readable label, e.g. "Q1 2025 for Jane CPA"
  label             TEXT,

  -- Number of times the share has been fetched by a viewer
  view_count        INTEGER     NOT NULL DEFAULT 0,

  -- SHA-256 hex digest of the HMAC revoke token (never the raw token)
  revoke_token_hash TEXT        NOT NULL,

  -- True once the owner has revoked this share
  revoked           BOOLEAN     NOT NULL DEFAULT FALSE
);

-- Speed up cleanup cron: find expired, non-revoked shares
CREATE INDEX IF NOT EXISTS idx_share_links_expires
  ON share_links (expires_at)
  WHERE NOT revoked;

-- Useful for future user-scoped queries (Wave 11A: "list my active shares")
-- No user_apple_id in 11D because POST /api/shares is unauthenticated.
-- Add it in the 11A migration.
