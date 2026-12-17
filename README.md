# Indian Script Reader — Vercel edition

Read old Indian shasanas (inscriptions) and granthas (manuscripts) — Brahmi, Kharoshthi,
Grantha, Sharada, Vatteluttu, Modi, Old Kannada (Hoysala), old Telugu/Tamil, Devanagari and
modern Indian scripts — with script/language/period identification, line-by-line transcription
(uncertain aksharas marked `[?]`), native-script rendering, IAST transliteration, translation
(Telugu default + Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia,
Sanskrit, English), coverage/confidence, glossary, historical context, speech, a library,
corrections that teach the model, a Training Centre, reference-database registry and Script Guide.

**Best-effort always:** a poor photo returns a partial related reading with honest scores and
retake tips — never a bare “data is not clear”.

## Deploy to Vercel

1. Push this folder to a GitHub repo (or use the Vercel CLI: `npm i -g vercel && vercel`).
2. In [Vercel](https://vercel.com/new), import the repo. Framework preset: **Next.js** (auto-detected).
3. Add environment variables (Project → Settings → Environment Variables):
   - `GEMINI_API_KEY` — **recommended**. Free tier available: https://aistudio.google.com/apikey
   - or `OPENAI_API_KEY` — alternative: https://platform.openai.com/api-keys
   - Optional: `GEMINI_MODEL` (default `gemini-2.5-flash`), `OPENAI_MODEL` (default `gpt-4o-mini`)
4. Deploy. Open the production URL, upload an inscription photo, and read.

Without an API key the app still loads (library, Training Centre, Script Guide), and the read
endpoints return a clear `setup_required` message instead of a fake reading.

## Local development

```bash
npm install
cp .env.example .env.local   # add your GEMINI_API_KEY
npm run dev                  # http://localhost:3000
npm run build && npm start   # production build check
```

## Architecture

- **Next.js 15 (App Router) + React 19 + TypeScript**, clean CSS heritage design, Noto Serif
  family (Devanagari/Telugu/Tamil/Kannada/Malayalam/Bengali) via Google Fonts.
- `app/page.tsx` — client: upload/camera capture, canvas enhancement (contrast, brightness,
  invert, rotate, downscale), paste-text mode, result view leading with what was read,
  copy/download, speech synthesis, library + corrections in `localStorage`, Training Centre,
  Script Guide.
- `app/api/read/route.ts` — photo reading. `app/api/read-text/route.ts` — paste-text reading.
  Both `maxDuration = 120`, plain `fetch` (no heavy SDKs): Gemini `generateContent` with JSON
  response mode, or OpenAI chat completions with `json_object`.
- `lib/prompt.ts` — epigrapher prompt: best-effort partial reading rules, `[?]`/`[..]` marking,
  honest coverage/confidence, verified exemplars (Mandagapattu, Hoysala formulas) injected.
- `lib/seed.ts` — dataset summary (80 samples, 67 verified, 20 scripts; Hoysala 48 verified
  excerpts from public-domain *Epigraphia Carnatica*; DHARMA 18 verified CC-licensed editions),
  reference-database registry with licence/access, nine-script benchmark, seed samples.
  The full excerpt corpus lives in the original Muse Space app; this build ships representative
  seed data + knowledge honestly labelled, and grows through user corrections.

## Honest limits

- **No foundation-model retraining.** “Training” here is exemplar/knowledge learning
  (akshara inventory, formula mining, exemplar retrieval into prompts) with measured validation
  in the full corpus. The vision LLM itself is Gemini/OpenAI via API.
- **Library/training data are per-browser** (`localStorage`) in this build. Upgrade path for
  shared, multi-device data: add Postgres (Neon or Supabase) + Vercel Blob for photos, move
  `isr_library`/`isr_training` into tables (`readings`, `training_samples`, `training_runs`),
  and add auth if the library should be private per user.
- **Accuracy follows photo quality.** Clear close-ups target 90–98%; distant/glared/weathered
  photos score low for any reader. Scores are reported honestly; 100% is never claimed.
- API usage costs depend on your Gemini/OpenAI plan; Gemini's free tier is enough to start.
- Reference databases marked *reference/knowledge* are not scraped — licence/access reasons are
  shown in the Training Centre.
