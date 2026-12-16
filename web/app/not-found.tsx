/**
 * Custom 404 page.
 * Shown when a share link does not exist, has expired, or has been revoked.
 */

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <h1 className="text-xl font-semibold text-gray-900 mb-2">
          Page not found
        </h1>
        <p className="text-gray-500 text-sm">
          This share link does not exist, has expired, or has been revoked by
          the sender. If you believe this is an error, ask the sender to
          generate a new link.
        </p>
        <p className="mt-6 text-xs text-gray-400">
          Shared via{" "}
          <a
            href={process.env.NEXT_PUBLIC_BASE_URL ?? "https://summaledgerapp.com"}
            className="text-primary-500 hover:underline"
          >
            Summa Ledger
          </a>
        </p>
      </div>
    </main>
  );
}
