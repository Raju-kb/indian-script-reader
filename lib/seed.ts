import type { TrainingSample } from "./types";

export const SCRIPTS = [
  "Auto-detect",
  "Brahmi",
  "Kharoshthi",
  "Grantha (Pallava)",
  "Grantha (later)",
  "Sharada",
  "Vatteluttu",
  "Modi",
  "Old Telugu-Kannada",
  "Old Kannada (Hoysala)",
  "Old Telugu",
  "Old Tamil",
  "Devanagari (old)",
  "Devanagari (modern)",
  "Telugu",
  "Tamil",
  "Kannada",
  "Malayalam",
  "Bengali / Assamese",
  "Odia",
  "Gujarati",
  "Gurmukhi",
  "Siddham",
  "Newar",
];

export const OUTPUT_LANGUAGES = [
  "Telugu",
  "Hindi",
  "Tamil",
  "Kannada",
  "Malayalam",
  "Bengali",
  "Marathi",
  "Gujarati",
  "Punjabi",
  "Odia",
  "Sanskrit",
  "English",
];

export const MATERIALS = [
  "Stone shasana (inscription)",
  "Copper plate",
  "Palm-leaf grantha",
  "Paper manuscript",
  "Birch bark",
  "Hero stone",
  "Temple wall",
  "Other / unsure",
];

/** Dataset summary carried over from the Muse Space app (2026-12-16). */
export const DATASET_SUMMARY = {
  totalSamples: 80,
  verifiedSamples: 67,
  scriptsCovered: 20,
  aksharasIndexed: 1577,
  hoysalaExcerpts: 48,
  dharmaEditions: 18,
  note: "Hoysala pack: 48 verified Old Kannada inscription excerpts from public-domain Epigraphia Carnatica (king, date, place, transliteration, meaning, citation per excerpt in the full corpus). DHARMA pack: 18 verified editions, CC BY / CC BY-SA, cited per sample. The full excerpt corpus lives in the Muse Space app; this Vercel build ships representative seed samples + knowledge below and grows via your own corrections.",
};

export const MANDAGAPATTU = {
  title: "Mandagapattu inscription",
  script: "Early Pallava Grantha",
  language: "Sanskrit",
  period: "c. 600–630 CE, Pallava king Mahendravarman I (Vichitrachitta)",
  iast: "etad aniṣṭakam adrumam aloham asudhaṃ vicitracittena nirmāpitaṃ nṛpeṇa brahmeśvaraviṣṇulakṣitāyatanam",
  telugu:
    "ఏతదనిష్టకమద్రుమమలోహమసుధం విచిత్రచిత్తేన నిర్మాపితం నృపేణ బ్రహ్మేశ్వరవిష్ణులక్షితాయతనమ్",
  meaning:
    "This temple, intended for Brahma, Ishvara (Shiva) and Vishnu, was caused to be made by King Vichitrachitta without brick, wood, metal or mortar.",
};

export const HOYSALA_KNOWLEDGE = {
  summary:
    "Hoysala inscriptions (11th–14th c.) are mostly Old Kannada script, in Kannada and Sanskrit, from Belur, Halebidu (Dorasamudra), Somanathapura, Shravanabelagola and Arasikere.",
  kings: ["Sala", "Vinayaditya", "Vishnuvardhana", "Narasimha", "Ballala", "Someshvara"],
  formulas: [
    { pattern: "svasti śrī …", note: "Auspicious opening of donative records (seen ×42 in the pack)" },
    { pattern: "śaka-varṣa …", note: "Shaka-era date formula (×16)" },
    { pattern: "hoysala …", note: "Dynastic name in royal titles/genealogy (×16)" },
    { pattern: "genealogy → titles → gift → boundaries → imprecation", note: "Standard donative record structure" },
  ],
  vocabulary: ["dāna (gift)", "grāma (village)", "deva (deity/temple)", "śāsana (charter)", "mahārāja", "senāpati (commander)"],
};

export const REFERENCE_DATABASES = [
  {
    name: "DHARMA / dharmalekha.info",
    covers: "10,000+ inscription editions (Tamil, Sanskrit, Telugu, Kannada…), TEI/EpiDoc",
    access: "Open; CC BY / CC BY-SA editions, XML on GitHub (erc-dharma)",
    use: "Ingested: 18 verified editions as exemplars, cited per sample",
    status: "ingested",
  },
  {
    name: "Epigraphia Carnatica",
    covers: "Karnataka inscriptions incl. Hoysala corpus (Hassan, Kadur, Tumkur, Shravanabelagola vols.)",
    access: "Public domain (Archive.org)",
    use: "Ingested: 48 verified Hoysala excerpts",
    status: "ingested",
  },
  {
    name: "Indoskript",
    covers: "Brahmi + Kharoshthi paleography by period/place",
    access: "Open web database; no bulk licence",
    use: "Knowledge reference only",
    status: "knowledge",
  },
  {
    name: "Gandhari.org",
    covers: "Kharoshthi / Gandhari corpus",
    access: "Open; ND terms",
    use: "Knowledge reference only",
    status: "knowledge",
  },
  {
    name: "SIDDHAM",
    covers: "Sanskrit/Tamil/Kannada/Prakrit epigraphy + images",
    access: "Open, Zenodo archive",
    use: "Reference only in this build",
    status: "reference",
  },
  {
    name: "Epigraphia Indica / South Indian Inscriptions",
    covers: "All-India epigraphy volumes",
    access: "Public domain volumes (Archive.org / ASI)",
    use: "Reference; excerpt ingestion is the growth path",
    status: "reference",
  },
  {
    name: "InscriptionOCR",
    covers: "200k+ Brahmi character images (~600 classes), Prakrit–English pairs",
    access: "Check release licence",
    use: "Reference for Brahmi CNN training (Colab)",
    status: "reference",
  },
  {
    name: "UniLipi",
    covers: "13 historical scripts, 50–600 annotated pages each",
    access: "Check data release",
    use: "Reference for multi-script OCR method",
    status: "reference",
  },
  {
    name: "Indiscapes",
    covers: "508 annotated manuscripts (Grantha/Devanagari/Telugu)",
    access: "Research release",
    use: "Reference for layout training",
    status: "reference",
  },
  {
    name: "IIIT Hyderabad (Mozhi, iiit-indic-hw-words, IIIT-INDIC-HW-WILD)",
    covers: "Printed + handwritten Indic OCR, millions of word images",
    access: "CC BY / research terms per dataset",
    use: "Reference for modern-script OCR training (Colab)",
    status: "reference",
  },
  {
    name: "Sarvam Indic OCR Bench",
    covers: "6,909 human-reviewed samples, 23 languages",
    access: "Open benchmark",
    use: "Evaluation only — never trained on",
    status: "reference",
  },
  {
    name: "ASI BharatSHRI",
    covers: "~76,000 inscription estampages being digitised",
    access: "Becoming public",
    use: "Future reference as it opens",
    status: "reference",
  },
] as const;

export const BENCHMARK = [
  { script: "Grantha (Mandagapattu close-up)", score: 80, note: "Four lines filling the frame" },
  { script: "Devanagari grantha folio", score: 55, note: "Dense full page; section reading reached 97%" },
  { script: "Sharada birch bark", score: 35, note: "Weathered, curved lines" },
  { script: "Modi letter", score: 32, note: "Cursive, faded ink" },
  { script: "Old Telugu stone", score: 28, note: "Distant whole-object photo" },
  { script: "Brahmi (Ashoka rock)", score: 25, note: "Glare and angle; letters a few pixels" },
  { script: "Vatteluttu slab", score: 10, note: "Worn surface, distant framing" },
  { script: "Halmidi Kannada", score: 5, note: "No akshara resolvable in that photo" },
  { script: "Kharoshthi tablet", score: 5, note: "Tiny, low contrast" },
];

export const SEED_SAMPLES: TrainingSample[] = [
  {
    id: "seed-mandagapattu",
    script: "Grantha (Pallava)",
    language: "Sanskrit",
    material: "Stone shasana (inscription)",
    periodPlace: "c. 600–630 CE · Mandagapattu",
    transcription: MANDAGAPATTU.iast,
    native: MANDAGAPATTU.telugu,
    translation: MANDAGAPATTU.meaning,
    source: "User upload, verified reading",
    verified: true,
  },
  {
    id: "seed-hoysala-formula",
    script: "Old Kannada (Hoysala)",
    language: "Kannada / Sanskrit",
    material: "Stone shasana (inscription)",
    periodPlace: "11th–14th c. · Belur / Halebidu / Somanathapura",
    transcription: "svasti śrī … śaka-varṣa … hoysala … dāna … grāma …",
    native: "",
    translation:
      "Representative Hoysala donative formula pattern. Full pack: 48 verified excerpts from Epigraphia Carnatica (public domain) in the Muse Space corpus.",
    source: "Epigraphia Carnatica (public domain) — pack summary",
    verified: true,
  },
  {
    id: "seed-dharma-summary",
    script: "Multiple (Tamil, Sanskrit, Telugu, Kannada…)",
    language: "Multiple",
    material: "Stone / copper plate",
    periodPlace: "South & Southeast Asia, premodern",
    transcription: "",
    native: "",
    translation:
      "18 verified DHARMA editions ingested as exemplars (CC BY / CC BY-SA, editor + licence + URL cited per sample in the full corpus).",
    source: "DHARMA / dharmalekha.info — pack summary",
    verified: true,
  },
];
