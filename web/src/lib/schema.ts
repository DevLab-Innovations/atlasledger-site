/**
 * Drizzle ORM schema for Summa Ledger web server.
 *
 * Wave 11D scope: share_links table only.
 * Stubs for user_snapshots and share_access_log are included as comments so
 * that Wave 11A/11B implementation can add them without reworking migrations.
 *
 * IMPORTANT: This schema stores only encrypted blobs. The server is
 * zero-knowledge with respect to expense content — it cannot read the data
 * stored in the `snapshot` column.
 */

import { pgTable, text, integer, boolean, timestamp, jsonb } from 'drizzle-orm/pg-core';

// ---------------------------------------------------------------------------
// share_links — encrypted expense snapshots for peer sharing (11D)
// ---------------------------------------------------------------------------

export const shareLinks = pgTable('share_links', {
  /**
   * nanoid(12) share identifier. Appears in the public URL path /s/{id}.
   * 12 base62 chars = ~71 bits of entropy — adequate for a URL identifier
   * when combined with rate limiting.
   */
  id: text('id').primaryKey(),

  /**
   * AES-256-GCM encrypted JSON blob, base64-encoded.
   * Content is a serialized ShareSnapshot (see src/types/share.ts).
   * The server never has the decryption key.
   */
  snapshot: text('snapshot').notNull(),

  /**
   * Base64-encoded 12-byte GCM initialization vector.
   * Required for decryption; not sensitive on its own.
   */
  iv: text('iv').notNull(),

  /**
   * Optional map of { expenseId: vercelBlobUrl } for receipt images.
   * Stored as JSONB so it can be queried or iterated if needed for cleanup.
   * Null when the user did not include receipts.
   */
  receiptUrls: jsonb('receipt_urls').$type<Record<string, string>>(),

  /** When this share expires. Server returns 404 after this time. */
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),

  /** When this row was created. */
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),

  /** Human-readable label, e.g. "Q1 2025 for Jane CPA". Optional. */
  label: text('label'),

  /** Number of times this share has been viewed (fetched via GET /api/shares/[id]). */
  viewCount: integer('view_count').notNull().default(0),

  /**
   * HMAC-SHA256 hex token for revocation.
   * The iOS device generates this at share-creation time, stores it in the
   * Keychain, and sends it only when the user revokes the share. This ensures
   * only the original sharer can revoke.
   */
  revokeTokenHash: text('revoke_token_hash').notNull(),

  /**
   * True if the share has been explicitly revoked by the owner.
   * Revoked shares return 404; the row is retained for audit purposes until
   * the cleanup cron runs.
   */
  revoked: boolean('revoked').notNull().default(false),
});

export type ShareLink = typeof shareLinks.$inferSelect;
export type NewShareLink = typeof shareLinks.$inferInsert;

// ---------------------------------------------------------------------------
// user_snapshots — full encrypted snapshots for web dashboard (Wave 11A/11B)
// (schema stub — table is created in a later migration)
// ---------------------------------------------------------------------------

// export const userSnapshots = pgTable("user_snapshots", { ... });

// ---------------------------------------------------------------------------
// share_access_log — per-view access audit log (Wave 11D optional)
// ---------------------------------------------------------------------------

// export const shareAccessLog = pgTable("share_access_log", { ... });
