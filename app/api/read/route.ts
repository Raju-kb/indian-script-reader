import { NextResponse } from "next/server";
import { buildPrompt } from "@/lib/prompt";
import { runReading, SetupError } from "@/lib/ai";

export const maxDuration = 120;
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      imageBase64?: string;
      mimeType?: string;
      script?: string;
      outputLanguage?: string;
      material?: string;
    };
    if (!body.imageBase64) {
      return NextResponse.json({ error: "missing_image", message: "No image provided." }, { status: 400 });
    }
    const outputLanguage = body.outputLanguage || "Telugu";
    const prompt = buildPrompt({
      script: body.script || "Auto-detect",
      outputLanguage,
      material: body.material || "Other / unsure",
      mode: "photo",
    });
    const reading = await runReading(prompt, outputLanguage, body.imageBase64, body.mimeType);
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
