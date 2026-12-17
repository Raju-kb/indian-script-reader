export interface ReadingLine {
  original: string;
  native: string;
  iast: string;
}

export interface Reading {
  id?: string;
  createdAt?: string;
  script: string;
  language: string;
  period: string;
  material: string;
  writingVisible: boolean;
  imageDescription?: string;
  lines: ReadingLine[];
  nativeText: string;
  iastText: string;
  translation: string;
  outputLanguage: string;
  coverage: number; // 0-100, how much of the writing was read
  confidence: number; // 0-100
  glossary: { term: string; meaning: string }[];
  context: string;
  retakeTips: string[];
  provider?: string;
  correctedText?: string;
}

export interface TrainingSample {
  id: string;
  script: string;
  language: string;
  material: string;
  periodPlace: string;
  transcription: string;
  native: string;
  translation: string;
  source: string;
  verified: boolean;
}
