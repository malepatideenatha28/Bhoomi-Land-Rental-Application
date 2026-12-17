# Bhoomi – Land Rental Application

**Bhoomi – Land Rental Application** is a multilingual, mobile-first digital land rental platform connecting landowners and land seekers across all 28 Indian States and 8 Union Territories for agricultural and commercial land rentals.

---

## Core Features

- **Unified User Accounts**: One registered account gives full access to both listing land and requesting rentals—no permanent role selection required. Guests can browse and search freely; sign-in is required for rental requests, listing management, digital agreements, and personal history.
- **100 Active Demo Listings (50 Agricultural + 50 Commercial)**: Realistic, idempotently seeded Indian listings across 17 states (`owner_id = NULL`, `is_demo = TRUE`, zero fake registered users) that never interfere with or delete genuine listings, plus full simulated rental request and agreement workflows.
- **Instant Registration + Secure Password Reset**: Designed to run with Supabase Auth **Confirm email** turned **OFF** for immediate sign-up, while retaining secure forgot-password emails and password reset via `/auth/callback`.
- **Direct Owner Communication**: Authenticated users can reach owners directly via clickable `tel:` mobile numbers. No online payment processing or real-time chat is included.
- **Rental Requests & Typed Owner Responses**: Incoming and outgoing rental requests with **Accept**, **Reject**, **Cancel**, **Complete**, typed owner response notes (including simulated demo owner responses), status timeline, and persistent notifications in Supabase.
- **Listing Availability Management**: Dedicated **Add Land Listing** and **My Listings** pages with **Publish / Unpublish** and **Mark as Rented / Mark as Available** toggles, borewell/water/electricity/road indicators, photo & video uploads, structured **Location Details** (no map/GPS or Patta document upload required), and real-time view counts.
- **Standalone & Linked Digital Agreements**: Create editable digital agreements at any time—either standalone/custom or auto-filled from a rental request—saved as **Draft** or **Created** with owner/seeker contact numbers, **Insert Standard Template** or **Gemini AI-generated** multilingual terms, blank Landowner / Land Seeker / Witness 1 / Witness 2 signature lines, browser print, and Unicode PDF download (`jsPDF`). Agreements are printed and signed offline (no online e-signature).
- **Bhoomi AI Guru (Voice + Text + Database Grounding)**: Supports text input, continuous voice input (Web Speech API), spoken voice responses (SpeechSynthesis), 9 quick suggested questions, multi-turn conversation memory, rich listing recommendation cards, all 10 languages (including Telugu script and Roman Telugu), and a transparent direct-database fallback notice if the Gemini API is temporarily unavailable.
- **Multilingual Experience (10 Indian Languages + Urdu RTL)**: English, Telugu (`తెలుగు`), Hindi (`हिन्दी`), Tamil (`தமிழ்`), Kannada (`ಕನ್ನಡ`), Malayalam (`മലയാളം`), Marathi (`मराठी`), Gujarati (`ગુજરાતી`), Bengali (`বাংলা`), and Urdu (`اردو` with automatic RTL layout).
- **Protected Admin Console**: Separate genuine vs. demo analytics (with agricultural/commercial and `Draft`/`Created` agreement breakdowns), 100-listing demo sync & toggle, search/category/source filters, review moderation, and CSV export.

---

## Project Structure

```text
Bhoomi/
├── backend/
│   ├── config/          # Supabase & Gemini server clients (gemini-4-hydrogen)
│   ├── data/            # All 36 Indian States/UTs, districts, and 100 demo listings
│   ├── middleware/      # JWT auth, role checks, and rate limiting
│   ├── routes/          # REST API endpoints (/api/*)
│   ├── services/        # Hybrid AI Guru pipeline & deterministic DB fallback
│   ├── utils/           # Normalized monthly price, acres, borewell & agreement helpers
│   └── validators/      # Zod request & AI extraction schemas
├── src/
│   ├── assets/          # Local agricultural and commercial visual assets
│   ├── components/      # Header, BhoomiLogo, LandCard, BhoomiAIGuru
│   ├── contexts/        # AuthContext & persistent language sync
│   ├── hooks/           # State/district location hooks
│   ├── i18n/            # i18next configuration & RTL handler
│   ├── locales/         # 10 separate language translation JSON files
│   ├── pages/           # Home, Seeker, AddListing, MyListings, RentRequests, LandDetails, Agreements, History, Profile, Admin, Auth, AuthCallback
│   ├── services/        # Supabase browser client & API helper
│   ├── types/           # TypeScript interfaces
│   └── utils/           # Listing formatting & agreement status helpers
├── supabase/
│   ├── migrations/
│   │   ├── 001_bhoomi_schema.sql
│   │   ├── 002_add_view_count.sql
│   │   ├── 003_bhoomi_enhancements.sql
│   │   ├── 004_bhoomi_master_updates.sql
│   │   └── 005_bhoomi_simplifications.sql
│   └── seed_demo.sql    # 100 idempotent demo listings (50 agri + 50 commercial)
├── tests/
│   └── bhoomi.test.ts
├── server.ts            # Express + Vite unified server (port 3000)
├── .env.example
└── package.json
```

---

## Setup & Installation

### 1. Environment Variables

Copy `.env.example` to `.env` (or configure secrets in your hosting provider / AI Studio Settings → Secrets). Never commit `.env` files or prefix private keys with `VITE_`:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=https://your-deployed-url.example
VITE_SUPABASE_URL=https://hffqbqcvqzilivnkcunt.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
ADMIN_EMAILS=admin@yourdomain.com
ADMIN_PASSCODE=your_secure_admin_passcode
```

### 2. Supabase Database Setup (Project ID: `hffqbqcvqzilivnkcunt`)

1. Open the Supabase SQL Editor at `https://supabase.com/dashboard/project/hffqbqcvqzilivnkcunt`.
2. For a fresh database, execute migrations in order:
   - `supabase/migrations/001_bhoomi_schema.sql`
   - `supabase/migrations/002_add_view_count.sql`
   - `supabase/migrations/003_bhoomi_enhancements.sql`
   - `supabase/migrations/004_bhoomi_master_updates.sql` *(unified `'user'` role, standalone digital agreements, protected-field & status-transition triggers, tightened RLS policies)*
   - `supabase/migrations/005_bhoomi_simplifications.sql` *(adds `borewell_available`, `owner_contact`/`seeker_contact`, simplifies agreement statuses to `'draft'`/`'created'`, updates trigger & public rented-listing RLS — non-destructive and safe to rerun)*
3. Execute `supabase/seed_demo.sql` to upsert all **100** demo listings (**50 agricultural + 50 commercial**) without duplicating records or deleting genuine listings.
4. Verify the storage buckets exist and RLS is enabled on all tables.

### 3. Supabase Authentication Settings

1. Go to **Authentication → Providers → Email** and turn **Confirm email** **OFF** so new users are signed in immediately on registration.
2. Go to **Authentication → URL Configuration** and keep password-reset links pointing to your app:
   - **Site URL**: your deployed URL (e.g., `https://ais-pre-eh3sxdcqyhgq6zl7gcbqlg-722276046768.asia-southeast1.run.app`)
   - **Redirect URLs**:
     - `https://ais-dev-eh3sxdcqyhgq6zl7gcbqlg-722276046768.asia-southeast1.run.app/auth/callback`
     - `https://ais-pre-eh3sxdcqyhgq6zl7gcbqlg-722276046768.asia-southeast1.run.app/auth/callback`
     - `http://localhost:3000/auth/callback` *(for local development)*

### 4. Admin Access

Set `ADMIN_EMAILS` and `ADMIN_PASSCODE` in server-side environment variables and claim admin access on `/admin`, or update `role = 'admin'` in `public.profiles` for your user ID.

### 5. Install & Run Locally

```bash
npm install
npm run dev
```

The application serves on `http://localhost:3000`.

### 6. Testing & Build Verification

```bash
NODE_ENV=test npm test
npm run lint
npm run build
```

---

## Security Overview

- **Row Level Security (RLS)** stays enabled on every database table, and server-side JWT middleware protects all private endpoints.
- **Database triggers** prevent non-admin users from altering protected account fields, listing demo flags, or agreement party IDs, disable legacy online acceptance columns, and enforce valid rental request status transitions.
- **Redirect validation** restricts password-reset and auth callbacks to allowed application hosts only.
- **Server-only secrets**: `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_PASSCODE` are read exclusively on the backend.

---

## GitHub Upload & Deployment

1. Confirm `.env` is excluded (`.gitignore` already ignores `.env*`, `node_modules/`, `dist/`, `.vite/`, and `*.tsbuildinfo`).
2. Push to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Bhoomi – Land Rental Application v1.0.0"
   git branch -M main
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```
3. Deploy on any Node.js host (Cloud Run, Render, Railway, Fly.io) with:
   - **Build command**: `npm run build`
   - **Start command**: `npm start` *(runs `tsx server.ts` on port `3000` / `PORT`)*
   - **Environment variables**: set all keys from `.env.example` and add your production `https://<domain>/auth/callback` to Supabase Redirect URLs.

---

## Free & Open-Source API Notes

- **Web Speech API & SpeechSynthesis**: Built into modern Chromium/Edge/Safari browsers with graceful fallback to text input.
- **Google Gemini API (`gemini-4-hydrogen`)**: Subject to your configured API tier limits; backend AI routes enforce rate limiting (`25 req/min`).
- **Supabase Free Tier**: 500 MB PostgreSQL storage, 1 GB file storage, and 50,000 monthly active users.
