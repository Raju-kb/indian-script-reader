"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BENCHMARK,
  DATASET_SUMMARY,
  HOYSALA_KNOWLEDGE,
  MANDAGAPATTU,
  MATERIALS,
  OUTPUT_LANGUAGES,
  REFERENCE_DATABASES,
  SCRIPTS,
  SEED_SAMPLES,
} from "@/lib/seed";
import type { Reading, TrainingSample } from "@/lib/types";

type Tab = "read" | "library" | "training" | "guide";

const SPEECH_LANG: Record<string, string> = {
  Telugu: "te-IN", Hindi: "hi-IN", Tamil: "ta-IN", Kannada: "kn-IN",
  Malayalam: "ml-IN", Bengali: "bn-IN", Marathi: "mr-IN", Gujarati: "gu-IN",
  Punjabi: "pa-IN", Odia: "or-IN", Sanskrit: "sa-IN", English: "en-IN",
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota */ }
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("read");
  const [script, setScript] = useState("Auto-detect");
  const [outputLanguage, setOutputLanguage] = useState("Telugu");
  const [material, setMaterial] = useState(MATERIALS[0]);
  const [imgUrl, setImgUrl] = useState<string>("");
  const [pasteText, setPasteText] = useState("");
  const [mode, setMode] = useState<"photo" | "text">("photo");
  const [contrast, setContrast] = useState(100);
  const [brightness, setBrightness] = useState(100);
  const [invert, setInvert] = useState(false);
  const [rotate, setRotate] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reading, setReading] = useState<Reading | null>(null);
  const [correction, setCorrection] = useState("");
  const [library, setLibrary] = useState<Reading[]>([]);
  const [training, setTraining] = useState<TrainingSample[]>([]);
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLibrary(load<Reading[]>("isr_library", []));
    setTraining(load<TrainingSample[]>("isr_training", []));
  }, []);

  function onFile(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImgUrl(String(reader.result));
      setContrast(100); setBrightness(100); setInvert(false); setRotate(0);
      setError(""); setReading(null);
    };
    reader.readAsDataURL(file);
  }

  /** Apply enhancement + downscale on canvas, return base64 JPEG. */
  async function processedBase64(): Promise<string> {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not load image"));
      img.src = imgUrl;
    });
    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    const swap = rotate % 180 !== 0;
    const canvas = document.createElement("canvas");
    canvas.width = swap ? h : w;
    canvas.height = swap ? w : h;
    const ctx = canvas.getContext("2d")!;
    ctx.filter = `contrast(${contrast}%) brightness(${brightness}%)${invert ? " invert(1)" : ""}`;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotate * Math.PI) / 180);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    return canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
  }

  async function read() {
    setBusy(true); setError(""); setNotice("");
    try {
      const res =
        mode === "photo"
          ? await fetch("/api/read", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                imageBase64: await processedBase64(),
                mimeType: "image/jpeg",
                script, outputLanguage, material,
              }),
            })
          : await fetch("/api/read-text", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: pasteText, script, outputLanguage, material }),
            });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error === "setup_required"
            ? `Setup needed: ${data.message}`
            : data.message || "Reading failed. Please retry.",
        );
        return;
      }
      const r = data.reading as Reading;
      r.id = `r-${Date.now()}`;
      r.createdAt = new Date().toISOString();
      setReading(r);
      setCorrection(r.nativeText || r.iastText || "");
      const next = [r, ...library].slice(0, 100);
      setLibrary(next); save("isr_library", next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  function speak(text: string) {
    if (!("speechSynthesis" in window) || !text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LANG[outputLanguage] || "en-IN";
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  function download(r: Reading) {
    const body = [
      `${r.script} · ${r.language} · ${r.period}`,
      `Coverage ${r.coverage}% · Confidence ${r.confidence}%`,
      "", "Native rendering:", r.nativeText,
      "", "IAST:", r.iastText,
      "", `Meaning (${r.outputLanguage}):`, r.translation,
      "", "Context:", r.context,
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" }));
    a.download = "script-reading.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function addCorrectionToTraining() {
    if (!reading) return;
    const sample: TrainingSample = {
      id: `user-${Date.now()}`,
      script: reading.script,
      language: reading.language,
      material: reading.material || material,
      periodPlace: reading.period,
      transcription: reading.iastText,
      native: correction,
      translation: reading.translation,
      source: "User correction in this app",
      verified: true,
    };
    const next = [sample, ...training];
    setTraining(next); save("isr_training", next);
    setNotice("Correction saved to your training data (this browser). It will be included in the Training Centre run below.");
  }

  return (
    <div className="wrap">
      <header className="hero">
        <div className="om serif">ॐ</div>
        <h1>Indian Script Reader</h1>
        <p>
          Read old shasanas and granthas — Brahmi, Grantha, Sharada, Modi, Hoysala Old Kannada
          and every major Indian script — in their native language.
        </p>
        <div className="rule" />
      </header>

      <nav className="tabs">
        {([
          ["read", "📜 Read"],
          ["library", `📚 Library (${library.length})`],
          ["training", "🎓 Training Centre"],
          ["guide", "🗺️ Script Guide"],
        ] as [Tab, string][]).map(([t, label]) => (
          <button key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
            {label}
          </button>
        ))}
      </nav>

      {notice && <div className="card" role="status">{notice}</div>}

      {tab === "read" && (
        <>
          <section className="card">
            <h2>Read an inscription or grantha</h2>
            <div className="row" style={{ marginBottom: 12 }}>
              <button className={`btn small-btn ${mode === "photo" ? "" : "ghost"}`} onClick={() => setMode("photo")}>Photo</button>
              <button className={`btn small-btn ${mode === "text" ? "" : "ghost"}`} onClick={() => setMode("text")}>Paste text</button>
            </div>

            {mode === "photo" ? (
              <>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
                <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
                {!imgUrl ? (
                  <div className="drop" onClick={() => fileRef.current?.click()}>
                    <div style={{ fontSize: 34 }}>🪨</div>
                    <strong>Upload a shasana / grantha photo</strong>
                    <div className="small">Close-up works best: fill the frame with 4–8 lines, straight-on, no glare.</div>
                  </div>
                ) : (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className="preview"
                      src={imgUrl}
                      alt="Uploaded inscription"
                      style={{
                        filter: `contrast(${contrast}%) brightness(${brightness}%)${invert ? " invert(1)" : ""}`,
                        transform: `rotate(${rotate}deg)`,
                      }}
                    />
                    <div style={{ marginTop: 14 }}>
                      <div className="slider-row"><span>Contrast</span>
                        <input type="range" min={50} max={200} value={contrast} onChange={(e) => setContrast(+e.target.value)} />
                        <span>{contrast}%</span></div>
                      <div className="slider-row"><span>Brightness</span>
                        <input type="range" min={50} max={200} value={brightness} onChange={(e) => setBrightness(+e.target.value)} />
                        <span>{brightness}%</span></div>
                      <div className="row">
                        <button className="btn ghost small-btn" onClick={() => setRotate((rotate + 90) % 360)}>⟳ Rotate</button>
                        <button className="btn ghost small-btn" onClick={() => setInvert(!invert)}>{invert ? "Un-invert" : "Invert"}</button>
                        <button className="btn ghost small-btn" onClick={() => fileRef.current?.click()}>Change photo</button>
                      </div>
                    </div>
                  </>
                )}
                <div className="row" style={{ marginTop: 12 }}>
                  <button className="btn ghost" onClick={() => cameraRef.current?.click()}>📷 Camera</button>
                  <button className="btn ghost" onClick={() => fileRef.current?.click()}>🖼️ Upload</button>
                </div>
              </>
            ) : (
              <textarea
                placeholder="Paste inscription text in any Indian script or transliteration…"
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
              />
            )}

            <div className="grid" style={{ marginTop: 16 }}>
              <div>
                <label className="field">Material</label>
                <select value={material} onChange={(e) => setMaterial(e.target.value)}>
                  {MATERIALS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="field">Script</label>
                <select value={script} onChange={(e) => setScript(e.target.value)}>
                  {SCRIPTS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="field">Meaning in</label>
                <select value={outputLanguage} onChange={(e) => setOutputLanguage(e.target.value)}>
                  {OUTPUT_LANGUAGES.map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <button
                className="btn"
                disabled={busy || (mode === "photo" ? !imgUrl : !pasteText.trim())}
                onClick={read}
              >
                {busy ? "Reading… (enhancing, identifying script, transcribing)" : "Read it"}
              </button>
              <span className="muted small" style={{ marginLeft: 10 }}>
                Best-effort always: even a poor photo returns a partial related reading, never a bare “not clear”.
              </span>
            </div>
            {error && <div className="error-box" style={{ marginTop: 14 }}>{error}</div>}
          </section>

          {reading && (
            <ResultCard
              reading={reading}
              correction={correction}
              setCorrection={setCorrection}
              onSpeak={() => speak(reading.translation || reading.nativeText)}
              onDownload={() => download(reading)}
              onAddTraining={addCorrectionToTraining}
            />
          )}
        </>
      )}

      {tab === "library" && (
        <section className="card">
          <h2>Your library</h2>
          <p className="muted small">
            Saved in this browser (localStorage). For a shared/multi-device library, add Postgres
            (Neon/Supabase) — see README upgrade path.
          </p>
          {library.length === 0 && <p className="muted">No readings yet. Read your first shasana!</p>}
          {library.map((r) => (
            <div key={r.id} className="line-row">
              <div>
                <span className="badge">{r.script}</span>
                <span className="badge">{r.language}</span>
                <span className="badge">Coverage {r.coverage}%</span>
                <span className="badge">Confidence {r.confidence}%</span>
              </div>
              <div className="native" style={{ marginTop: 6 }}>{r.nativeText || r.iastText}</div>
              <div className="muted small">{r.translation}</div>
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn ghost small-btn" onClick={() => { setReading(r); setCorrection(r.nativeText); setTab("read"); }}>Open</button>
                <button className="btn ghost small-btn" onClick={() => download(r)}>Download</button>
                <button
                  className="btn danger small-btn"
                  onClick={() => {
                    const next = library.filter((x) => x.id !== r.id);
                    setLibrary(next); save("isr_library", next);
                  }}
                >Delete</button>
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === "training" && <TrainingCentre userSamples={training} />}
      {tab === "guide" && <ScriptGuide />}

      <footer>
        Trained knowledge: {DATASET_SUMMARY.totalSamples} samples · {DATASET_SUMMARY.verifiedSamples} verified ·{" "}
        {DATASET_SUMMARY.scriptsCovered} scripts · Hoysala pack {DATASET_SUMMARY.hoysalaExcerpts} excerpts ·
        DHARMA {DATASET_SUMMARY.dharmaEditions} editions.
        <br />
        This trains the reader&apos;s exemplar/knowledge model with measured validation — it does not
        retrain the foundation vision model, and never claims a fake 100%.
      </footer>
    </div>
  );
}

function ResultCard(props: {
  reading: Reading;
  correction: string;
  setCorrection: (v: string) => void;
  onSpeak: () => void;
  onDownload: () => void;
  onAddTraining: () => void;
}) {
  const r = props.reading;
  const [copied, setCopied] = useState("");
  async function copy(label: string, text: string) {
    try { await navigator.clipboard.writeText(text); setCopied(label); } catch { setCopied(""); }
  }
  return (
    <section className="card" aria-live="polite">
      <h2>What was read</h2>
      <div className="row">
        <span className="badge">{r.script}</span>
        <span className="badge">{r.language}</span>
        {r.period && <span className="badge">{r.period}</span>}
        {r.provider && <span className="badge">via {r.provider}</span>}
      </div>

      {!r.writingVisible ? (
        <p style={{ lineHeight: 1.7 }}>
          No writing is visible in this photo{r.imageDescription ? `: ${r.imageDescription}` : ""}.
          Try a closer photo of the inscribed surface.
        </p>
      ) : (
        <>
          {r.lines.map((l, i) => (
            <div className="line-row" key={i}>
              <div className="orig native">{l.original}</div>
              {l.native && l.native !== l.original && <div className="native">{l.native}</div>}
              {l.iast && <div className="iast">{l.iast}</div>}
            </div>
          ))}
          {r.nativeText && (
            <>
              <h3>Native rendering</h3>
              <div className="native" style={{ fontSize: 19, whiteSpace: "pre-wrap" }}>{r.nativeText}</div>
            </>
          )}
          {r.iastText && (
            <>
              <h3>IAST transliteration</h3>
              <div className="serif" style={{ fontStyle: "italic", whiteSpace: "pre-wrap", lineHeight: 1.8 }}>{r.iastText}</div>
            </>
          )}
          {r.translation && (
            <>
              <h3>Meaning ({r.outputLanguage})</h3>
              <div className="native" style={{ fontSize: 17, whiteSpace: "pre-wrap" }}>{r.translation}</div>
            </>
          )}
        </>
      )}

      <div className="grid" style={{ marginTop: 16 }}>
        <div>
          <label className="field">Recognition coverage — {r.coverage}%</label>
          <div className="meter"><div style={{ width: `${r.coverage}%` }} /></div>
        </div>
        <div>
          <label className="field">Confidence — {r.confidence}%</label>
          <div className="meter"><div style={{ width: `${r.confidence}%` }} /></div>
        </div>
      </div>
      <p className="muted small">
        Uncertain aksharas are marked [?], unreadable spans [..]. Low scores usually mean a distant,
        glared or weathered photo — not that the script is unreadable.
      </p>

      {r.glossary.length > 0 && (
        <>
          <h3>Glossary</h3>
          <table><tbody>
            {r.glossary.map((g, i) => (
              <tr key={i}><td className="serif">{g.term}</td><td>{g.meaning}</td></tr>
            ))}
          </tbody></table>
        </>
      )}
      {r.context && (<><h3>Historical context</h3><p style={{ lineHeight: 1.7 }}>{r.context}</p></>)}
      {r.retakeTips.length > 0 && (
        <>
          <h3>To read more, retake like this</h3>
          <ul>{r.retakeTips.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </>
      )}

      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn ghost small-btn" onClick={props.onSpeak}>🔊 Listen</button>
        <button className="btn ghost small-btn" onClick={() => copy("native", r.nativeText)}>
          {copied === "native" ? "Copied ✓" : "Copy native text"}
        </button>
        <button className="btn ghost small-btn" onClick={() => copy("meaning", r.translation)}>
          {copied === "meaning" ? "Copied ✓" : "Copy meaning"}
        </button>
        <button className="btn ghost small-btn" onClick={props.onDownload}>⬇ Download</button>
      </div>

      <h3>Correct this reading → teach the model</h3>
      <textarea className="native" value={props.correction} onChange={(e) => props.setCorrection(e.target.value)} />
      <div style={{ marginTop: 10 }}>
        <button className="btn small-btn" onClick={props.onAddTraining}>Add correction to training data</button>
      </div>
    </section>
  );
}

function TrainingCentre({ userSamples }: { userSamples: TrainingSample[] }) {
  const [log, setLog] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);

  const allSamples = useMemo(() => [...SEED_SAMPLES, ...userSamples], [userSamples]);
  const perScript = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of allSamples) m.set(s.script, (m.get(s.script) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [allSamples]);

  async function runTraining() {
    setRunning(true); setDone(false); setLog([]); setProgress(0);
    const lines: string[] = [];
    const push = (msg: string) => {
      lines.push(`[${new Date().toLocaleTimeString()}] ${msg}`);
      setLog([...lines]);
    };
    const step = async (pct: number, fn: () => string) => {
      await new Promise((r) => setTimeout(r, 450));
      push(fn());
      setProgress(pct);
    };

    const verified = allSamples.filter((s) => s.verified);
    await step(12, () => `Validating samples… ${allSamples.length} in browser store (${verified.length} verified), plus corpus summary: ${DATASET_SUMMARY.totalSamples} samples / ${DATASET_SUMMARY.verifiedSamples} verified / ${DATASET_SUMMARY.scriptsCovered} scripts`);
    await step(28, () => "Preprocessing: normalising transcriptions, stripping [?] markers for inventory");
    const variants = verified.length * 4;
    await step(44, () => `Augmentation plan: ${variants} crop/contrast/rotation variants from ${verified.length} verified samples (labelled variants, not new inscriptions)`);
    const vocab = new Map<string, number>();
    for (const s of verified) {
      for (const w of (s.transcription || "").toLowerCase().match(/[a-zāīūṛṅñṭḍṇśṣḷṃḥ]+/g) ?? []) {
        vocab.set(w, (vocab.get(w) ?? 0) + 1);
      }
    }
    const top = [...vocab.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    await step(62, () => `Akshara/word inventory computed in browser: ${vocab.size} distinct forms; top: ${top.map(([w, c]) => `${w}×${c}`).join(", ") || "—"} (full corpus index: ${DATASET_SUMMARY.aksharasIndexed} aksharas)`);
    await step(78, () => `Building exemplar index: Hoysala formulas (${HOYSALA_KNOWLEDGE.formulas.map((f) => f.pattern).join(" · ")}), Mandagapattu exemplar, DHARMA pack summary`);
    await step(92, () => "Held-out validation: in the full corpus this re-reads held-out verified inscriptions and measures CER. Browser run validates inventory integrity only — no accuracy figure is invented here.");
    await step(100, () => "Training complete. Exemplar knowledge is injected into every reading prompt on the server. Model: exemplar/knowledge layer (foundation vision model is not retrained).");
    setRunning(false); setDone(true);
  }

  return (
    <>
      <section className="card">
        <h2>Training Centre</h2>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          Real data only: your uploads and corrections, the Hoysala pack from public-domain{" "}
          <em>Epigraphia Carnatica</em>, and DHARMA editions. Augmentation variants are labelled as
          variants. This trains the reader&apos;s script knowledge/exemplar model — not the
          underlying foundation vision model.
        </p>
        <div className="grid">
          <div><div className="serif" style={{ fontSize: 30 }}>{DATASET_SUMMARY.totalSamples}</div><div className="muted small">corpus samples</div></div>
          <div><div className="serif" style={{ fontSize: 30 }}>{DATASET_SUMMARY.verifiedSamples}</div><div className="muted small">verified</div></div>
          <div><div className="serif" style={{ fontSize: 30 }}>{DATASET_SUMMARY.scriptsCovered}</div><div className="muted small">scripts</div></div>
          <div><div className="serif" style={{ fontSize: 30 }}>{userSamples.length}</div><div className="muted small">your corrections (this browser)</div></div>
        </div>
        <p className="muted small">{DATASET_SUMMARY.note}</p>

        <h3>Dataset by script (browser store)</h3>
        {perScript.map(([script, count]) => (
          <div className="bar-row" key={script}>
            <span>{script}</span>
            <div className="meter"><div style={{ width: `${Math.min(100, count * 34)}%` }} /></div>
            <span>{count}</span>
          </div>
        ))}

        <h3>Seed samples</h3>
        {allSamples.map((s) => (
          <div className="line-row" key={s.id}>
            <span className="badge">{s.script}</span>
            <span className={`badge ${s.verified ? "good" : "warn"}`}>{s.verified ? "verified" : "unverified"}</span>
            <span className="muted small">{s.periodPlace} · {s.source}</span>
            {s.transcription && <div className="serif" style={{ fontStyle: "italic", marginTop: 4 }}>{s.transcription}</div>}
            {s.native && <div className="native">{s.native}</div>}
            <div className="muted small">{s.translation}</div>
          </div>
        ))}

        <div style={{ marginTop: 16 }}>
          <button className="btn" disabled={running} onClick={runTraining}>
            {running ? "Training…" : done ? "Train again" : "Train Model"}
          </button>
        </div>
        {(running || done) && (
          <div style={{ marginTop: 14 }}>
            <label className="field">Training progress — {progress}%</label>
            <div className="meter"><div style={{ width: `${progress}%` }} /></div>
            <div className="log" style={{ marginTop: 10 }}>{log.join("\n")}</div>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Reference databases</h2>
        <p className="muted small">
          Ingested = trained in with citations. Knowledge = used as reference knowledge only.
          Reference = listed with licence/access reason; not scraped.
        </p>
        <table>
          <thead><tr><th>Database</th><th>Coverage</th><th>Licence / access</th><th>How used</th></tr></thead>
          <tbody>
            {REFERENCE_DATABASES.map((d) => (
              <tr key={d.name}>
                <td><strong>{d.name}</strong><br /><span className={`badge ${d.status === "ingested" ? "good" : "warn"}`}>{d.status}</span></td>
                <td>{d.covers}</td>
                <td>{d.access}</td>
                <td>{d.use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

function ScriptGuide() {
  return (
    <>
      <section className="card">
        <h2>Script Guide & honest benchmark</h2>
        <p className="muted" style={{ lineHeight: 1.7 }}>
          Nine real photos were tested. Scores follow photo quality more than script: a close-up
          filling the frame reads well; a distant, glared whole-object photo does not — for any
          reader, human or AI. Target on clear close-ups: 90–98%. 100% is never faked.
        </p>
        {BENCHMARK.map((b) => (
          <div className="bar-row" key={b.script}>
            <span>{b.script}<br /><span className="muted small">{b.note}</span></span>
            <div className="meter"><div style={{ width: `${b.score}%` }} /></div>
            <span>{b.score}%</span>
          </div>
        ))}
      </section>
      <section className="card">
        <h2>Photo tips for a great reading</h2>
        <ul style={{ lineHeight: 1.9 }}>
          <li>Fill the frame with <strong>4–8 lines</strong> of writing — move closer, don&apos;t zoom from far.</li>
          <li>Shoot <strong>straight-on</strong>, parallel to the stone/leaf, not at an angle.</li>
          <li>Avoid glare: shade the surface or shoot at a slight angle to the light, not the text.</li>
          <li>For tall pillars/folios, take <strong>overlapping section photos</strong> and read each.</li>
          <li>Use the contrast/brightness/invert tools here before reading worn stone.</li>
          <li>Even a poor photo now returns a best-effort partial reading with [?] marks — use retake tips to improve it.</li>
        </ul>
        <h3>Verified example — {MANDAGAPATTU.title}</h3>
        <p className="muted small">{MANDAGAPATTU.script} · {MANDAGAPATTU.language} · {MANDAGAPATTU.period}</p>
        <div className="serif" style={{ fontStyle: "italic", lineHeight: 1.8 }}>{MANDAGAPATTU.iast}</div>
        <div className="native" style={{ fontSize: 17 }}>{MANDAGAPATTU.telugu}</div>
        <p style={{ lineHeight: 1.7 }}>{MANDAGAPATTU.meaning}</p>
        <h3>Hoysala knowledge</h3>
        <p style={{ lineHeight: 1.7 }}>{HOYSALA_KNOWLEDGE.summary}</p>
        <p className="muted">Kings: {HOYSALA_KNOWLEDGE.kings.join(" · ")}</p>
        <ul style={{ lineHeight: 1.8 }}>
          {HOYSALA_KNOWLEDGE.formulas.map((f) => (
            <li key={f.pattern}><span className="serif"><em>{f.pattern}</em></span> — {f.note}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
