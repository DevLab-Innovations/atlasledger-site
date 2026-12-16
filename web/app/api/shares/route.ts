/**
 * POST /api/shares — Create a new accountant share link.
 *
 * Called by the iOS app when the user taps "Generate Link" on the Share
 * screen. No authentication is required; the iOS app is the trusted client.
 * Rate limiting is handled by Vercel's built-in edge rate limiter.
 *
 * Security notes:
 *   - The server never receives the encryption key — it is embedded in the
 *     URL fragment by the iOS app after this endpoint returns.
 *   - We store only the SHA-256 hash of the revoke token, never the raw token.
 *   - The `snapshot` field is an opaque encrypted blob to this server.
 */

import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { db } from '@/src/lib/db';
import { shareLinks } from '@/src/lib/schema';
import { hashRevokeToken, computeExpiresAt } from '@/src/lib/crypto';
import type { CreateShareRequest, CreateShareResponse } from '@/src/types/share';

// Maximum base64-encoded snapshot size we accept.
// Vercel serverless functions enforce a 4.5 MB request body limit by default
// (configurable to 50 MB on Vercel Pro via dashboard). Power users with ~5000
// expenses/year generate ~4 MB encoded, well within the default limit.
const MAX_SNAPSHOT_BYTES = 4 * 1024 * 1024; // 4 MB (safe under Vercel default)

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  // ---------------------------------------------------------------------------
  // Validate request body
  // ---------------------------------------------------------------------------

  const parsed = validateCreateShareRequest(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { encryptedSnapshot, iv, receiptUrls, expiresIn, label } = parsed.data;

  // Guard against oversized payloads that slipped through body-size limits.
  if (encryptedSnapshot.length > MAX_SNAPSHOT_BYTES) {
    return NextResponse.json(
      {
        error: `Snapshot exceeds maximum size of ${MAX_SNAPSHOT_BYTES / 1024 / 1024} MB.`,
      },
      { status: 413 }
    );
  }

  // Basic base64 sanity check — we do not decrypt, but malformed data would
  // fail to decrypt in the browser, so fail fast here.
  if (!isBase64(encryptedSnapshot) || !isBase64(iv)) {
    return NextResponse.json(
      { error: 'encryptedSnapshot and iv must be valid base64 strings.' },
      { status: 400 }
    );
  }

  // ---------------------------------------------------------------------------
  // Generate IDs and expiry
  // ---------------------------------------------------------------------------

  const shareId = nanoid(12);
  const expiresAt = computeExpiresAt(expiresIn);

  // Generate a revoke token on the server side and return it to the iOS app.
  // The app stores it in the Keychain and sends it back on DELETE.
  // We store only the hash.
  const rawRevokeToken = nanoid(32);
  const revokeTokenHash = hashRevokeToken(rawRevokeToken);

  // ---------------------------------------------------------------------------
  // Persist to database
  // ---------------------------------------------------------------------------

  try {
    await db.insert(shareLinks).values({
      id: shareId,
      snapshot: encryptedSnapshot,
      iv,
      receiptUrls: receiptUrls ?? null,
      expiresAt,
      label: label ?? null,
      revokeTokenHash,
      revoked: false,
      viewCount: 0,
    });
  } catch (err) {
    console.error('[POST /api/shares] Database insert failed:', err);
    return NextResponse.json(
      { error: 'Failed to create share link. Please try again.' },
      { status: 500 }
    );
  }

  const response: CreateShareResponse & { revokeToken: string } = {
    shareId,
    expiresAt: expiresAt.toISOString(),
    // The raw revoke token is returned ONCE here for the iOS app to store.
    // It is never stored or logged on the server again.
    revokeToken: rawRevokeToken,
  };

  return NextResponse.json(response, { status: 201 });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type ParseResult<T> = { ok: true; data: T } | { ok: false; error: string };

function validateCreateShareRequest(body: unknown): ParseResult<CreateShareRequest> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const b = body as Record<string, unknown>;

  if (typeof b.encryptedSnapshot !== 'string' || b.encryptedSnapshot.length === 0) {
    return { ok: false, error: 'encryptedSnapshot is required and must be a non-empty string.' };
  }

  if (typeof b.iv !== 'string' || b.iv.length === 0) {
    return { ok: false, error: 'iv is required and must be a non-empty string.' };
  }

  const validExpiry = ['48h', '7d', '30d'] as const;
  if (!validExpiry.includes(b.expiresIn as (typeof validExpiry)[number])) {
    return { ok: false, error: 'expiresIn must be one of: 48h, 7d, 30d.' };
  }

  if (b.receiptUrls !== undefined && b.receiptUrls !== null) {
    if (typeof b.receiptUrls !== 'object' || Array.isArray(b.receiptUrls)) {
      return { ok: false, error: 'receiptUrls must be a JSON object mapping expense IDs to URLs.' };
    }
    // Validate each value is a string URL.
    for (const [key, val] of Object.entries(b.receiptUrls as Record<string, unknown>)) {
      if (typeof val !== 'string') {
        return { ok: false, error: `receiptUrls[${key}] must be a string URL.` };
      }
    }
  }

  if (b.label !== undefined && b.label !== null) {
    if (typeof b.label !== 'string') {
      return { ok: false, error: 'label must be a string if provided.' };
    }
    if (b.label.length > 200) {
      return { ok: false, error: 'label must be 200 characters or fewer.' };
    }
  }

  return {
    ok: true,
    data: {
      encryptedSnapshot: b.encryptedSnapshot as string,
      iv: b.iv as string,
      receiptUrls: b.receiptUrls as Record<string, string> | undefined,
      expiresIn: b.expiresIn as '48h' | '7d' | '30d',
      label: b.label as string | undefined,
    },
  };
}

/** Loose base64 check — allows standard and URL-safe alphabets plus padding. */
function isBase64(str: string): boolean {
  return /^[A-Za-z0-9+/\-_]+=*$/.test(str);
}
