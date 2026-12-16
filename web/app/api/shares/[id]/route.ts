/**
 * GET  /api/shares/[id] — Fetch an encrypted share snapshot.
 * DELETE /api/shares/[id] — Revoke a share link.
 *
 * GET is called by the browser share viewer (/s/[id]) after extracting the
 * share ID from the URL path. The server returns the encrypted blob; the
 * browser decrypts it using the key from the URL fragment (#k=...).
 *
 * DELETE is called by the iOS app when the user revokes a share. The caller
 * must supply the raw revoke token that was returned at creation time and
 * stored in the iOS Keychain. The server validates it against the stored hash.
 */

import { NextRequest, NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/src/lib/db';
import { shareLinks } from '@/src/lib/schema';
import { verifyRevokeToken } from '@/src/lib/crypto';
import type { GetShareResponse, RevokeShareRequest } from '@/src/types/share';

type RouteContext = { params: { id: string } };

// ---------------------------------------------------------------------------
// GET /api/shares/[id]
// ---------------------------------------------------------------------------

export async function GET(_request: NextRequest, { params }: RouteContext): Promise<NextResponse> {
  const { id } = params;

  if (!isValidShareId(id)) {
    return NextResponse.json({ error: 'Invalid share ID.' }, { status: 400 });
  }

  let row;
  try {
    const rows = await db.select().from(shareLinks).where(eq(shareLinks.id, id)).limit(1);
    row = rows[0];
  } catch (err) {
    console.error(`[GET /api/shares/${id}] Database query failed:`, err);
    return NextResponse.json(
      { error: 'Failed to retrieve share. Please try again.' },
      { status: 500 }
    );
  }

  // Return 404 for not found, expired, or revoked — indistinguishable to the
  // caller to prevent share-ID enumeration.
  if (!row) {
    return NextResponse.json({ error: 'Share not found or has expired.' }, { status: 404 });
  }

  if (row.revoked) {
    return NextResponse.json({ error: 'Share not found or has expired.' }, { status: 404 });
  }

  if (new Date(row.expiresAt) < new Date()) {
    return NextResponse.json({ error: 'Share not found or has expired.' }, { status: 404 });
  }

  // Increment view count atomically via SQL — fire-and-forget, non-critical.
  incrementViewCount(id).catch((err) => {
    console.warn(`[GET /api/shares/${id}] Failed to increment view_count:`, err);
  });

  const response: GetShareResponse = {
    encryptedSnapshot: row.snapshot,
    iv: row.iv,
    receiptUrls: row.receiptUrls ?? null,
    expiresAt: row.expiresAt.toISOString(),
    label: row.label ?? null,
    viewCount: row.viewCount + 1,
  };

  return NextResponse.json(response, {
    status: 200,
    headers: {
      // Share data should not be cached — it expires and can be revoked.
      'Cache-Control': 'no-store',
    },
  });
}

// ---------------------------------------------------------------------------
// DELETE /api/shares/[id]
// ---------------------------------------------------------------------------

export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
): Promise<NextResponse> {
  const { id } = params;

  if (!isValidShareId(id)) {
    return NextResponse.json({ error: 'Invalid share ID.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    typeof (body as Record<string, unknown>).revokeToken !== 'string' ||
    ((body as Record<string, unknown>).revokeToken as string).length === 0
  ) {
    return NextResponse.json({ error: 'revokeToken is required.' }, { status: 400 });
  }

  const { revokeToken } = body as RevokeShareRequest;

  // Fetch the share to validate the token against the stored hash.
  let row;
  try {
    const rows = await db
      .select({
        id: shareLinks.id,
        revokeTokenHash: shareLinks.revokeTokenHash,
        revoked: shareLinks.revoked,
      })
      .from(shareLinks)
      .where(eq(shareLinks.id, id))
      .limit(1);
    row = rows[0];
  } catch (err) {
    console.error(`[DELETE /api/shares/${id}] Database query failed:`, err);
    return NextResponse.json(
      { error: 'Failed to revoke share. Please try again.' },
      { status: 500 }
    );
  }

  // 404 for both not-found and token-mismatch — prevents oracle attacks.
  if (!row) {
    return NextResponse.json({ error: 'Share not found.' }, { status: 404 });
  }

  if (!verifyRevokeToken(revokeToken, row.revokeTokenHash)) {
    // Log a warning for potential abuse detection; return 404 not 403 to
    // avoid revealing whether the share ID is valid.
    console.warn(`[DELETE /api/shares/${id}] Invalid revoke token presented.`);
    return NextResponse.json({ error: 'Share not found.' }, { status: 404 });
  }

  if (row.revoked) {
    // Idempotent: already revoked, return success.
    return new NextResponse(null, { status: 204 });
  }

  try {
    await db.update(shareLinks).set({ revoked: true }).where(eq(shareLinks.id, id));
  } catch (err) {
    console.error(`[DELETE /api/shares/${id}] Database update failed:`, err);
    return NextResponse.json(
      { error: 'Failed to revoke share. Please try again.' },
      { status: 500 }
    );
  }

  return new NextResponse(null, { status: 204 });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Share IDs are nanoid(12) strings: alphanumeric plus _ and -.
 * Reject anything outside that alphabet to prevent injection and path
 * traversal before the database query.
 */
function isValidShareId(id: string): boolean {
  return /^[A-Za-z0-9_-]{8,32}$/.test(id);
}

async function incrementViewCount(id: string): Promise<void> {
  await db
    .update(shareLinks)
    .set({ viewCount: sql`${shareLinks.viewCount} + 1` })
    .where(eq(shareLinks.id, id));
}
