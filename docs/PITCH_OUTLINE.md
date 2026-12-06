# Lifeline Lens — 7-Slide Pitch Deck Outline

---

### Slide 1: The Problem — The Everyday Comprehension Gap
- **Headline:** Hundreds of millions have smartphones, yet critical life decisions remain locked behind small print, jargon, and English-only documents.
- **Real, Verifiable Statistics:**
  1. **739 million adults** globally lack basic literacy skills (two-thirds are women), making text-heavy forms, bills, and legal notices inaccessible — [UNESCO Literacy Overview](https://www.unesco.org/en/literacy)
  2. **Up to 40% (20–40%)** of global crop production is lost annually to plant pests and diseases due to delayed identification and misdiagnosis — [FAO Plant Health](https://www.fao.org/news/story/en/item/1413697/icode/)
  3. **~50% of all avoidable medical harm** stems from medication-related errors, costing **US$ 42 billion** annually — [WHO Medication Without Harm](https://www.who.int/initiatives/medication-without-harm)

---

### Slide 2: The Solution — Lifeline Lens
- **Three actions on one screen:** **Scan**, **Speak**, **Radar**.
- Point camera at any medicine strip, diseased leaf, utility bill, legal notice, or scheme form -> speak in your native language -> get Grade-5 plain-language summary + 3–5 clear steps read aloud.
- **Trust & Escalation Layer:** Every answer displays a confidence score, cited knowledge guides, and automatically escalates uncertain or high-risk cases to free public human helplines (`104`, `1800-180-1551`, `1912`, `15100`) via WhatsApp or one-tap call.

---

### Slide 3: Live Demo Walkthrough
- **Farmer Flow:** Crop leaf photo -> Hindi/Gujarati/English voice guidance -> red flag alert -> WhatsApp escalation to Kisan Call Centre.
- **Patient Flow:** Paracetamol 650 mg strip -> expiry & non-diagnostic safety guardrails -> cited sources.
- **Community Radar:** `/radar` aggregates anonymized 5 km grid signals to surface *"Leaf Blight reports up 240% this week in Anand, Gujarat"*.

---

### Slide 4: Tech Stack & Architecture (100% Free-Tier Ready)
- **PWA Frontend:** React + Vite + Tailwind CSS + native browser Web Speech API (`SpeechRecognition` & `SpeechSynthesis`).
- **Grounded AI Pipeline:** Node/Express backend -> cosine-similarity retrieval over 32 curated `/knowledge` markdown chunks (`gemini-embedding-2` / local TF-IDF fallback) -> `gemini-3.5-flash-lite` multimodal structured JSON (`responseSchema`) + offline demo-proof fallback cache.
- **Community Radar:** Supabase Postgres (`community_signals`) + Leaflet / OpenStreetMap clustering.

---

### Slide 5: Impact Metrics (What Success Looks Like)
- **Comprehension Speed:** From confusing paper/label to spoken Grade-5 guidance in **< 5 seconds**.
- **Safety First:** 100% automatic human escalation whenever confidence `< 70%`, urgency is `high`, or red flags exist.
- **Early Outbreak Detection:** Days-earlier village-level alerts for agricultural blights, seasonal fever/ORS spikes, and utility/UPI scam waves.

---

### Slide 6: Scalability & Unit Economics
- **Low-bandwidth PWA:** Compresses camera photos client-side before upload (< 200 KB typical payload); installs directly on budget Android phones without Play Store friction.
- **Zero-storage AI:** Images and raw text are never saved, keeping storage costs near zero even at millions of scans.
- **Sustainable Model:** Free for citizens forever; B2G/NGO SaaS & API feeds for state agriculture departments (KVKs), public health surveillance, and rural microfinance/consumer protection networks.

---

### Slide 7: Roadmap
- **Phase A (Months 1–2):** Add 8+ regional Indian languages (Marathi, Tamil, Telugu, Bengali, Odia, Kannada) + WhatsApp bot intake for feature/low-RAM phones.
- **Phase B (Months 3–4):** On-device quantized crop/medicine pre-classifier for zero-connectivity fallback + automated KVK / PHC district early-warning webhooks.
- **Phase C (Months 5–6):** Pilot across 50 Farmer Producer Organizations (FPOs) and district Community Health Workers (ASHAs) in Gujarat and UP.
