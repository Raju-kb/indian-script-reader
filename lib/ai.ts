import type { Reading } from "./types";

export class SetupError extends Error {}

function parseJson(text: string): Record<string, unknown> {
  const cleaned = text.replace(/^```(?:json)?/m, "").replace(/```$/m, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model did not return JSON");
  return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
}

function normalise(raw: Record<string, unknown>, outputLanguage: string, provider: string): Reading {
  const num = (v: unknown) => {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 0;
  };
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const lines = Array.isArray(raw.lines)
    ? raw.lines.map((l) => {
        const o = (l ?? {}) as Record<string, unknown>;
        return { original: str(o.original), native: str(o.native), iast: str(o.iast) };
      })
    : [];
  return {
    script: str(raw.script) || "Unidentified",
    language: str(raw.language) || "Unidentified",
    period: str(raw.period),
    material: str(raw.material),
    writingVisible: raw.writingVisible !== false,
    imageDescription: str(raw.imageDescription),
    lines,
    nativeText: str(raw.nativeText) || lines.map((l) => l.native).join("\n"),
    iastText: str(raw.iastText) || lines.map((l) => l.iast).join("\n"),
    translation: str(raw.translation),
    outputLanguage,
    coverage: num(raw.coverage),
    confidence: num(raw.confidence),
    glossary: Array.isArray(raw.glossary)
      ? raw.glossary.map((g) => {
          const o = (g ?? {}) as Record<string, unknown>;
          return { term: str(o.term), meaning: str(o.meaning) };
        })
      : [],
    context: str(raw.context),
    retakeTips: Array.isArray(raw.retakeTips) ? raw.retakeTips.map(str).filter(Boolean) : [],
    provider,
  };
}

async function callGemini(prompt: string, imageBase64?: string, mimeType?: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const parts: Record<string, unknown>[] = [{ text: prompt }];
  if (imageBase64) {
    parts.push({ inline_data: { mime_type: mimeType || "image/jpeg", data: imageBase64 } });
  }
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key ?? "" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("Gemini returned an empty response");
  return text;
}

async function callOpenAI(prompt: string, imageBase64?: string, mimeType?: string): Promise<string> {
  const key = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const content: Record<string, unknown>[] = [{ type: "text", text: prompt }];
  if (imageBase64) {
    content.push({
      type: "image_url",
      image_url: { url: `data:${mimeType || "image/jpeg"};base64,${imageBase64}` },
    });
  }
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content }],
      response_format: { type: "json_object" },
      temperature: 0.2,
    }),
  });
  if (!res.ok) throw new Error(`OpenAI API error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content ?? "";
  if (!text) throw new Error("OpenAI returned an empty response");
  return text;
}

export async function runReading(
  prompt: string,
  outputLanguage: string,
  imageBase64?: string,
  mimeType?: string,
): Promise<Reading> {
  if (process.env.GEMINI_API_KEY) {
    return normalise(parseJson(await callGemini(prompt, imageBase64, mimeType)), outputLanguage, "Gemini");
  }
  if (process.env.OPENAI_API_KEY) {
    return normalise(parseJson(await callOpenAI(prompt, imageBase64, mimeType)), outputLanguage, "OpenAI");
  }
  throw new SetupError(
    "No AI API key configured. Set GEMINI_API_KEY (recommended, free tier at aistudio.google.com/apikey) or OPENAI_API_KEY in Vercel → Project → Settings → Environment Variables, then redeploy.",
  );
}
