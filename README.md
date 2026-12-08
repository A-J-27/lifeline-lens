# Lifeline Lens

**Live site: <https://lifeline-lens-live.onrender.com/>** — free, no login, installable as a PWA on Android, iOS, and desktop.

**Developer:** Ashish Anand ([@A-J-27](https://github.com/A-J-27))

> Point your phone at any confusing real-world document or object (medicine strip, crop leaf, electricity bill, legal notice, government form), speak in your own language, and get a plain-language explanation, clear next steps, a confidence meter, and one-tap human escalation — while turning anonymized signals into a live community early-warning radar.

## Why Lifeline Lens?

Hundreds of millions of smartphone users still face dense English labels, complex utility/loan notices, and confusing forms:

- **739 million adults** globally lack basic literacy skills ([UNESCO](https://www.unesco.org/en/literacy))
- **Up to 40%** of global crop production is lost annually to plant pests and diseases ([FAO](https://www.fao.org/news/story/en/item/1413697/icode/))
- **~50% of all avoidable medical harm** stems from medication-related errors ([WHO](https://www.who.int/initiatives/medication-without-harm))

## Core Features

- **3-Action Mobile-First PWA:** **Scan**, **Speak**, **Radar** — installable on Android, iOS, and desktop with large tap targets and calm high-contrast design.
- **Voice-First & Multilingual:** Supports **English**, **Hindi (`हिन्दी`)**, and **Gujarati (`ગુજરાતી`)** via the browser Web Speech API (speech-to-text and read-aloud).
- **Grounded Multimodal Analysis:** Combines Gemini vision (`gemini-3.5-flash-lite` structured JSON) with in-memory cosine similarity RAG over 32 curated `/knowledge` markdown guides (`gemini-embedding-2` + TF-IDF cosine fallback), plus cached demo-proof fallback.
- **Trust & Escalation Layer:** Shows an animated confidence meter (`0–100%`) and cited knowledge sources on every answer. Automatically surfaces **"Ask a human expert"** with a zero-photo WhatsApp summary, clipboard copy, and one-tap Indian helplines (`104`, `1800-180-1551`, `1912`, `1930`, `15100`) whenever confidence `< 70%`, urgency is `high`, or red flags exist.
- **Anonymized Community Radar (`/radar`):** Stores **only** `{ category, subtype, urgency, coarse_location (~5 km grid), language, timestamp }` in Supabase (or local JSON fallback), rendering Leaflet + OpenStreetMap clusters and week-over-week trend alerts.

## Architecture Overview

- **Frontend (`/client`):** React 19 + Vite + Tailwind CSS v4 + Leaflet + Web Speech API + Service Worker (`sw.js`)
- **Backend (`/server`):** Node.js + Express + `@google/genai` + `@supabase/supabase-js` + rate limiting (`60 req/min`) + 5 MB image cap
- **Knowledge Base (`/knowledge`):** 32 plain-language markdown chunks covering medicine safety, crop diseases, Indian government schemes, and consumer/bill/legal guidance
- **Database (`/supabase`):** Postgres `community_signals` schema (`supabase/schema.sql`)

## Deployment (live)

Hosted on **Render** as one Node web service — Express serves both the built PWA and `/api` from the same origin.

- Blueprint: `render.yaml` (free plan, Oregon US, health check `/api/health`)
- Build: `npm install --include=dev && npm --prefix client install --include=dev && npm --prefix server install --include=dev && npm run build`
- Start: `npm start` (sets `NODE_ENV=production`)
- Secrets are set in the Render dashboard, never committed: `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

Push to `main` to redeploy automatically. Without a Gemini key the app runs in **Demo Fallback Mode** using the built-in curated samples.

## Local Setup

### 1. Prerequisites
- Node.js 18+ (tested on Node 24)
- Optional free keys:
  - Google AI Studio `GEMINI_API_KEY` (`https://aistudio.google.com/apikey`)
  - Supabase project (`https://supabase.com/dashboard`)

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
```
Fill in `.env` (or leave `GEMINI_API_KEY` and `SUPABASE_*` blank to run immediately in demo-proof fallback + local store mode):
- `GEMINI_API_KEY`
- `SUPABASE_URL` and `SUPABASE_ANON_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`)

If using Supabase, run the SQL in `supabase/schema.sql` inside your Supabase SQL Editor first.

### 4. Run Locally
```bash
npm run dev
```
- Frontend PWA: `http://localhost:5173`
- Backend API & Health Check: `http://localhost:3001/api/health`
- Community Radar: `http://localhost:5173/radar`

### 5. Seed Demo Signals (~225 signals)
Either click **"Seed demo data"** directly on `/radar`, or run:
```bash
npm run seed
```

### 6. Run Verification Suite
```bash
node server/scripts/verify-backend.mjs
```

## Project Structure

- `/client`: React + Vite + Tailwind PWA frontend
- `/server`: Express API, Gemini multimodal analysis, cosine RAG retrieval, signal trends
- `/knowledge`: 32 curated markdown guidance chunks (medicines, crops, schemes, consumer/bill rights)
- `/sample-images`: 5 sample test images (medicine strip, crop leaf, electricity bill, legal notice, govt form)
- `/supabase`: Postgres schema (`schema.sql`)
- `/docs`: `DEMO_SCRIPT.md`, `PITCH_OUTLINE.md`, and `JUDGE_QA.md`

## Privacy & Safety Guarantees

- **No photos stored:** Images are processed in memory and discarded immediately after response.
- **No raw text or PII stored:** Community Radar logs only `{ category, subtype, urgency, coarse_location, language, timestamp }`.
- **Coarse location only:** Coordinates are rounded to a `0.05°` (~5 km) grid on-device before transmission.
- **Medical & escalation guardrail:** Never diagnoses or prescribes dosages; enforces human escalation whenever `confidence < 70`, `urgency === "high"`, or `red_flags` exist.

## License

[MIT](LICENSE)
