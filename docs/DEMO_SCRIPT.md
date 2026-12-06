# Lifeline Lens — 3-Minute Live Demo Script

**Story Arc:** One day in Anand District, Gujarat — how a farmer's crop photo and an elderly patient's medicine scan protect two households AND alert an entire village before an outbreak spreads.

---

### 0:00 – 0:30 | Hook & Home Screen
- **Show:** Mobile viewport of `http://localhost:5173/` (or installed PWA).
- **Say:** "Across rural India and emerging markets, hundreds of millions of smartphone users still hit an invisible wall: English medicine labels, complex crop symptoms, utility disconnection notices, and dense government forms. Today, people either guess dangerously or pay middlemen. Meet **Lifeline Lens** — three simple taps: **Scan, Speak, Radar**."
- **Point out:** The language dropdown (`English / हिन्दी / ગુજરાતી`) and the visible privacy guarantee at the top: *"We never store your photos or personal data."*

---

### 0:30 – 1:35 | Act 1 — The Farmer Scans a Sick Crop Leaf
- **Action:**
  1. Switch the language dropdown to **हिन्दी** or **ગુજરાતી** (or keep **English** for judge clarity — switching live shows instant UI translation!).
  2. Tap **Scan** -> click the **Crop Leaf Blight** demo sample (or snap a printed leaf photo).
  3. Tap the big amber **Tap Mic to Speak** button and say: *"Why does my tomato leaf have brown spots?"* (or leave blank and submit).
  4. Tap **Explain Simply**.
- **Show Result:**
  - Plain-language summary under 80 words (Grade-5 level).
  - Tap **Read Answer Aloud** so judges hear Web Speech TTS read the guidance naturally.
  - Point to **Urgency: High**, the red-flag box warning about rapid 48-hour spread after rain/dew, the **88% Confidence Meter**, and cited `/knowledge` chunks (*Identifying Crop Leaf Blight Early*, *Free Farmer Advice Kisan Call Centre*).
  - Because urgency is `high` and red flags exist, the prominent red **"Ask a human expert"** button lights up automatically.
  - Tap **Ask a human expert** -> show the zero-photo WhatsApp summary + one-tap call to toll-free **Kisan Call Centre (`1800-180-1551`)**.

---

### 1:35 – 2:20 | Act 2 — Elderly Parent Checks a Medicine Strip
- **Action:**
  1. Tap **Scan Another Item** -> pick **Medicine Strip** (`Paracetamol 650 mg`).
  2. Tap **Explain Simply**.
- **Show Result:**
  - Calm summary explaining what the strip is, highlighting expiry `08/2027`, and explicitly advising checking with a doctor or pharmacist — **never diagnosing or giving dosages**.
  - Point to the privacy receipt at the bottom: only `{ agri / leaf blight }` and `{ health / medicine safety }` with `Anand, Gujarat (22.55, 72.95)` were recorded — **no photo, no voice audio, no name**.

---

### 2:20 – 3:00 | Act 3 — The Community Radar ("Aha!" Moment)
- **Action:**
  1. Tap **View on Community Radar** (`/radar`).
  2. Tap **Seed demo data** -> 200+ anonymized signals appear immediately on the Leaflet + OpenStreetMap map.
- **Show Result:**
  - Click the large green cluster bubble over **Anand, Gujarat** -> popup shows concentrated `leaf blight` reports and high-urgency counts.
  - Point to the **Emerging Trends This Week** card: **"Leaf Blight reports up 240% this week in Anand, Gujarat."**
- **Closing Line:** "Every individual scan gives one family clarity and safe human escalation — and together, without storing a single photo or personal identifier, those scans turn into an early-warning radar for crop blights, disease spikes, and local scam waves."
