# Lifeline Lens — Judge Q&A (8 Toughest Questions)

### 1. Hallucination: *How do you prevent the AI from inventing dangerous medical or legal advice?*
**Answer:** Four layers work together:
1. **RAG Grounding:** Every query retrieves top matching chunks from our curated 32-document `/knowledge` store (covering verified public guidelines and official Indian helpline numbers) using cosine similarity before Gemini responds.
2. **Strict Schema & System Rules:** Gemini is constrained via `responseSchema` to output short Grade-5 summaries (`<= 80` words), cite exact retrieved chunk titles in `sources`, and never diagnose or prescribe dosages.
3. **Deterministic Server Guardrails:** Even after Gemini responds, server post-processing clamps scores, enforces non-diagnostic doctor/pharmacist reminders on `health` outputs, and flags `needs_human = true` if confidence `< 70`, urgency is `high`, or `red_flags` exist.
4. **Transparent Citations:** Every card shows the confidence meter and exact cited sources so users and helpers can verify where the guidance came from.

---

### 2. Privacy: *Rural citizens may photograph Aadhaar cards, medical records, or loan papers. What happens to that data?*
**Answer:** **Zero raw data leaves the request lifecycle.**
- Photos are resized in-browser and sent over HTTPS to Express, held briefly in RAM for Gemini inference, and **never written to disk, logs, or database**.
- Only 6 non-identifying fields are stored in Supabase: `{ category, subtype, urgency, coarse_location, language, timestamp }`.
- GPS coordinates are rounded to `0.05°` (~5 km grid) **inside the browser** before being sent, so exact home/farm coordinates never even reach our server.

---

### 3. Accuracy: *What if the user's phone camera is blurry, poorly lit, or the AI misreads a handwritten prescription?*
**Answer:** We embrace **honest uncertainty** instead of pretending to be 100% confident.
- Gemini is explicitly prompted to score `confidence` lower on blurry, cropped, or ambiguous images.
- Any scan with `confidence < 70%` automatically turns the Trust box red and surfaces **"Ask a human expert"** with a pre-formatted plain-language WhatsApp summary and one-tap helpline dialing (`104`, `1800-180-1551`, `15100`, `1912`).
- We never attempt to OCR messy doctor handwriting into dosages — health outputs explicitly instruct confirming with a pharmacist or doctor.

---

### 4. Business Model: *Your users are low-income rural families. How does this sustain itself without charging them?*
**Answer:** **Free for citizens, B2G / B2I intelligence for institutions.**
- Individual citizens never pay.
- State Agriculture Departments, Krishi Vigyan Kendras (KVKs), public health agencies, and agri-input/crop-insurance partners subscribe to anonymized **Community Radar** early-warning dashboards and regional trend alerts (e.g., detecting a +240% leaf blight surge days before formal field surveys).
- NGOs and CSR programs can sponsor white-labeled regional language packs and helpline routing.

---

### 5. Scalability: *How does a small hackathon stack handle 100,000 rural users?*
**Answer:** Every component scales horizontally without heavy state:
- **Client-side compression** shrinks mobile camera photos to ~100–250 KB before upload.
- **Stateless Express API** can deploy directly to Cloud Run / serverless workers with rate limiting and payload bounds already built in.
- **Lightweight RAG:** Our ~30–100 curated markdown chunks fit in < 1 MB of server RAM with cached embeddings — zero vector-DB ops cost until corpus reaches tens of thousands of documents.
- **Supabase Postgres** easily indexes millions of tiny 6-field anonymized signal rows.

---

### 6. Data Sources: *Where did your knowledge base come from, and who keeps it updated?*
**Answer:** Our MVP uses 32 vetted markdown chunks derived from public Indian citizen advisories: WHO ORS/medication safety principles, ICAR/KVK crop-disease advisories, official government portal rules (PM-KISAN, PM-JAY, PMFBY, NFSA), RBI Fair Practices, and official toll-free helplines (`104`, `108`, `1912`, `1915`, `1930`, `15100`, `1800-180-1551`). Because chunks are plain Markdown files in `/knowledge`, domain partners (KVK agronomists or public health officers) can update or add new advisories via simple pull requests or a lightweight CMS without touching code.

---

### 7. Misuse: *Could bad actors flood the Community Radar with fake outbreak reports or abuse the AI?*
**Answer:** We protect against misuse on three fronts:
- **Rate limiting & payload validation:** API routes enforce IP rate limits (`60 req/min`), 5 MB image caps, and MIME validation.
- **Cluster thresholds & anomaly weighting:** Radar trends require multi-report growth over baseline (`>= 3` recent reports across a ~5 km grid) rather than letting one spammer trigger an alert; production adds anonymous device attestation / token buckets.
- **Safety guardrails:** Health prompts prohibit dosage prescriptions, and finance/legal prompts explicitly warn against fake OTP/KYC/WhatsApp arrest scams.

---

### 8. What If Offline: *Rural fields often have patchy 2G/3G connectivity. Does Lifeline Lens become useless offline?*
**Answer:** No — it degrades gracefully and points cleanly to what's next:
- **PWA App Shell (`sw.js`):** The app installs on the home screen and opens instantly even offline.
- **Demo/Offline Cache + Local Knowledge:** Common advisories and cached guidance load locally without network, and the 3-tap UI always exposes direct **offline phone helplines** (`104`, `1800-180-1551`, `1912`, `15100`) that work over plain 2G voice calls with zero internet.
- **Roadmap:** Queue compressed scan thumbnails locally when offline and auto-sync once connectivity returns, plus pair with lightweight on-device TensorFlow Lite leaf/strip pre-checks.
