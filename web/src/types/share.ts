/**
 * Shared types for the Summa Ledger peer sharing feature (Wave 11D).
 *
 * SECURITY NOTE: ShareSnapshot is encrypted client-side (AES-256-GCM) before
 * being sent to the server. The decryption key NEVER reaches the server — it
 * travels only in the URL fragment (#k=...) which browsers do not include in
 * HTTP requests. The server is therefore zero-knowledge with respect to the
 * expense data it stores.
 */

/** Version 1 of the share snapshot format. */
export interface ShareSnapshot {
  version: 1;

  /** ISO 8601 timestamp when the snapshot was generated on the iOS device. */
  generatedAt: string;

  /** Inclusive date range covered by this snapshot (YYYY-MM-DD). */
  dateRange: {
    from: string;
    to: string;
  };

  /**
   * Optional display name for the report owner.
   * User explicitly opts in to include this — default is omitted.
   */
  ownerName?: string;

  /** ISO 4217 currency code, e.g. "USD". */
  currency: string;

  /** Flat list of all expense entries in the date range. */
  expenses: ShareExpense[];

  /** Mileage log entries in the date range. */
  mileage: ShareMileageEntry[];

  /** Pre-computed per-category summaries (derived from expenses). */
  categoryTotals: CategoryTotal[];

  /** Pre-computed grand totals for the snapshot. */
  totals: SnapshotTotals;
}

/** A single expense entry as included in a share snapshot. */
export interface ShareExpense {
  /** Local SQLite row ID (used as stable key for receipt URL map). */
  id: number;

  /** ISO date (YYYY-MM-DD). */
  date: string;

  /** Merchant / payee name. Null if not recorded. */
  merchant: string | null;

  /** Category name (string label, not ID). */
  category: string;

  /** Positive monetary amount in the snapshot's currency. */
  amount: number;

  /** Optional user-entered note / description. */
  description?: string;

  /** Payment method label, e.g. "Credit Card". Null if not recorded. */
  paymentMethod: string | null;

  /** Whether the expense was marked as tax-deductible. */
  isDeductible: boolean;

  /** Project or client label. Null if not recorded. */
  projectClient: string | null;

  /**
   * URL to a receipt image in Vercel Blob storage.
   * Present only when the user opted to include receipts in the share.
   */
  receiptUrl?: string;
}

/** A single mileage log entry included in a share snapshot. */
export interface ShareMileageEntry {
  /** ISO date (YYYY-MM-DD). */
  date: string;

  /** Distance driven in miles. */
  miles: number;

  /** IRS (or user-configured) reimbursement rate per mile. */
  rate: number;

  /** Computed deduction amount (miles * rate). */
  amount: number;

  /** Business purpose of the trip. */
  purpose: string;

  /** Starting address or location label. Null if not recorded. */
  startLocation: string | null;

  /** Ending address or location label. Null if not recorded. */
  endLocation: string | null;
}

/** Aggregated total for a single category within the snapshot. */
export interface CategoryTotal {
  category: string;
  expenseCount: number;
  totalAmount: number;
}

/** High-level totals for the entire snapshot. */
export interface SnapshotTotals {
  totalExpenses: number;
  totalMileage: number;
  totalDeductible: number;
  expenseCount: number;
  mileageCount: number;
}

// ---------------------------------------------------------------------------
// API request / response shapes
// ---------------------------------------------------------------------------

/**
 * Request body for POST /api/shares.
 *
 * The iOS app encrypts the ShareSnapshot with AES-256-GCM before sending.
 * Only the encrypted ciphertext and the IV are transmitted to the server.
 * The decryption key is embedded in the URL fragment by the iOS app and is
 * never sent to the server.
 */
export interface CreateShareRequest {
  /**
   * Base64-encoded AES-256-GCM ciphertext of the JSON-serialized ShareSnapshot.
   */
  encryptedSnapshot: string;

  /** Base64-encoded 12-byte GCM initialization vector. */
  iv: string;

  /**
   * Optional map of expense ID -> Vercel Blob URL for receipt images.
   * Populated when the user opted to include receipts.
   */
  receiptUrls?: Record<string, string>;

  /** How long until the share link expires. */
  expiresIn: '48h' | '7d' | '30d';

  /**
   * Optional human-readable label for the share, e.g. "Q1 2025 for Jane CPA".
   * Displayed in the share viewer header and in the iOS active-shares list.
   */
  label?: string;
}

/** Response body for POST /api/shares on success. */
export interface CreateShareResponse {
  /** The nanoid(12) share identifier, used in the URL path /s/{shareId}. */
  shareId: string;

  /** ISO 8601 timestamp when the share expires. */
  expiresAt: string;
}

/**
 * Response body for GET /api/shares/[id].
 *
 * The browser uses `encryptedSnapshot` + `iv` together with the key from the
 * URL fragment to decrypt the expense data via the Web Crypto API.
 */
export interface GetShareResponse {
  encryptedSnapshot: string;
  iv: string;
  receiptUrls: Record<string, string> | null;
  expiresAt: string;
  label: string | null;
  viewCount: number;
}

/** Request body for DELETE /api/shares/[id]. */
export interface RevokeShareRequest {
  /**
   * HMAC-SHA256 token generated by the iOS app at share-creation time.
   * Stored locally on the device (Keychain). Never sent to the server until
   * the user revokes. This prevents unauthorized revocation by a third party
   * who only has the share URL.
   */
  revokeToken: string;
}
