# Summa Ledger website

Source for [summaledgerapp.com](https://summaledgerapp.com), deployed on Vercel.

The site is the Next.js app in `web/`:

- `/` landing page
- `/privacy`, `/terms`, `/support` (static pages in `web/public/`)
- `/s/[id]` read-only shared expense reports, backed by `/api/shares`

## Develop

```bash
cd web
cp .env.example .env.local   # fill in DATABASE_URL
npm install
npm run dev
```

## Deploy

Vercel project root directory: `web`. Production branch: `main`.
Required env vars: `DATABASE_URL`, `NEXT_PUBLIC_BASE_URL=https://summaledgerapp.com`.
