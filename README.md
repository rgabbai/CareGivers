# CaregiversApp (Next.js + Google Sheets)

CaregiversApp is a minimal Next.js (App Router, TypeScript) MVP that uses Google Sheets as the initial database. It provides CRUD API routes for caregivers, clients, tasks, and notes; server-side Zod validation; a simple React Query UI; Tailwind styling; a seeding script; plus basic in-memory caching and retry backoff for 429/5xx from Google Sheets.

## Features

- Next.js 14 App Router (TypeScript)
- Google Sheets backend (Service Account, `googleapis`)
- CRUD API routes: `/api/{caregivers|clients|tasks|notes}` with Zod validation
- Simple React Query UI for listing and creating records
- Tailwind CSS styling
- Seed script to create sample tabs and data
- In-memory caching + exponential backoff retries for rate limits (429)

## Prerequisites

- Node.js 18+
- A Google Cloud project with Google Sheets API enabled
- One Google Spreadsheet created to act as the database

## Google Service Account Setup

1. Create a service account in Google Cloud Console (IAM & Admin → Service Accounts).
2. Add a JSON key for the service account and note:
   - `client_email`
   - `private_key`
3. Open your Google Spreadsheet and share it with the service account email as Editor.
4. Enable the Google Sheets API for your project (APIs & Services → Library → Google Sheets API → Enable).

## Environment Variables

Copy `.env.example` to `.env.local` and fill in:

- `GOOGLE_CLIENT_EMAIL`: service account email (from the key JSON)
- `GOOGLE_PRIVATE_KEY`: service account private key. Keep line breaks or use an escaped, quoted value exactly like in `.env.example`
- `GOOGLE_SHEETS_SPREADSHEET_ID`: the spreadsheet ID (the long ID in the URL)
- `CACHE_TTL_MS` (optional): in-memory cache TTL for list/get reads (default 10000 ms)

Example `.env.local` snippet:

```
GOOGLE_CLIENT_EMAIL=service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEETS_SPREADSHEET_ID=1AbC...xyz
```

## Install & Run

```
# install deps
pnpm install  # or npm i / yarn

# dev
pnpm dev      # or npm run dev
```

App runs on `http://localhost:3000`.

## Seeding

The seed script ensures the 4 tabs exist with headers, then inserts sample data.

```
# with env set (.env.local)
pnpm ts-node --transpile-only scripts/seed.ts
# or: npm run seed
```

Tabs created:
- `Caregivers`: id, name, phone, email, notes, createdAt, updatedAt
- `Clients`: id, name, phone, address, caregiverId, notes, createdAt, updatedAt
- `Tasks`: id, clientId, caregiverId, title, dueDate, status, createdAt, updatedAt
- `Notes`: id, clientId, caregiverId, content, createdAt, updatedAt

## API Routes

- `GET /api/caregivers` – list
- `POST /api/caregivers` – create
- `GET /api/caregivers/:id` – get one
- `PUT /api/caregivers/:id` – update
- `DELETE /api/caregivers/:id` – delete

Same shape for `clients`, `tasks`, and `notes`.

- Validation uses Zod schemas in `src/lib/schemas.ts`.
- Server-side reads use in-memory caching with TTL (configurable).
- Google API calls use exponential backoff on 429/5xx in `src/lib/googleSheets.ts`.

## UI

- Basic UI at `/` built with Tailwind and React Query
- Tabs for Caregivers, Clients, Tasks, Notes
- Simple forms to create records and tables to view lists

## Implementation Notes

- Spreadsheet Schema is row-based; first row is headers.
- IDs are generated server-side (`crypto.randomUUID()` if available; falls back otherwise).
- Updates locate the row by ID and replace the row values.
- Deletes remove the row using `spreadsheets.batchUpdate(deleteDimension)`.
- Reads are cached in-process. Writes invalidate relevant cache keys.
- Rate limits: 429/5xx trigger retry with exponential backoff + jitter.

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import into Vercel as a Next.js project.
3. Set Environment Variables in Vercel Project Settings:
   - `GOOGLE_CLIENT_EMAIL`
   - `GOOGLE_PRIVATE_KEY` (keep the quotes and escaped newlines)
   - `GOOGLE_SHEETS_SPREADSHEET_ID`
   - `CACHE_TTL_MS` (optional)
4. Build settings: Framework = Next.js; Node 18+ runtime.
5. Deploy. Ensure your Spreadsheet is shared with the service account email.

## Local Tips

- If `GOOGLE_PRIVATE_KEY` line breaks cause issues, keep it quoted and escaped like the example.
- To adjust caching during development, set `CACHE_TTL_MS=0` to effectively disable it.
- If you get 403 or 404 from Sheets, verify the spreadsheet is shared with the service account and the ID is correct.

## Tech Stack Summary

- Next.js 14 (App Router, route handlers)
- TypeScript + Zod
- Tailwind CSS
- @tanstack/react-query
- googleapis (JWT auth)

## License

MVP example for demonstration purposes.

