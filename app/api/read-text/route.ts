import { NextResponse } from "next/server";
import { buildPrompt } from "@/lib/prompt";
import { runReading, SetupError } from "@/lib/ai";

export const maxDuration = 120;
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      text?: string;
      script?: string;
      outputLanguage?: string;
      material?: string;
    };
    if (!body.text?.trim()) {
      return NextResponse.json({ error: "missing_text", message: "No text provided." }, { status: 400 });
    }
    const outputLanguage = body.outputLanguage || "Telugu";
    const prompt = buildPrompt({
      script: body.script || "Auto-detect",
      outputLanguage,
      material: body.material || "Other / unsure",
      mode: "text",
      text: body.text.slice(0, 20000),
    });
    const reading = await runReading(prompt, outputLanguage);
    return NextResponse.json({ reading });
  } catch (err) {
    if (err instanceof SetupError) {
      return NextResponse.json({ error: "setup_required", message: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "read_failed", message: err instanceof Error ? err.message : "Reading failed" },
      { status: 502 },
    );
  }
}
