/**
 * Root page — placeholder landing / redirect.
 *
 * Wave 11D: Redirects to the app store. Full landing page and authenticated
 * dashboard (11A/11B) will be implemented in subsequent waves.
 */

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Summa Ledger — Local-First Expense Tracking",
  description:
    "Track expenses, mileage, and income. Share securely with your accountant. iOS app.",
};

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-lg w-full text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">
          Summa Ledger
        </h1>
        <p className="text-gray-500 text-lg mb-8">
          Local-first expense tracking for iOS. Share securely with your
          accountant.
        </p>
        <a
          href="https://apps.apple.com"
          className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 transition-colors"
        >
          {/* App Store badge placeholder */}
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
          </svg>
          Download on the App Store
        </a>
        <p className="mt-6 text-sm text-gray-400">
          Have a shared expense report?{" "}
          <span className="text-gray-600">
            Your link looks like{" "}
            <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">
              summaledgerapp.com/s/...
            </code>
          </span>
        </p>
      </div>
    </main>
  );
}
