"use client";
import { useEffect, useRef, useState } from "react";
import { PageHead, ErrorBox, Loading, CopyButton, SourceNote } from "@/components/ui";
import { api, loadProfile } from "@/lib/session";
import type { CareerProfile, Icebreaker } from "@/lib/types";

/** Shrink the photo in the browser before sending: faster, and less personal data in transit. */
async function toDataUrl(file: File, max = 1600): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export default function IcebreakerPage() {
  const [me, setMe] = useState<CareerProfile | null>(null);
  const [image, setImage] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [event, setEvent] = useState("Claude Impact Lab, Munich");
  const [agreed, setAgreed] = useState(false);
  const [result, setResult] = useState<(Icebreaker & { source?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMe(loadProfile());
  }, []);

  async function onFile(f?: File) {
    if (!f) return;
    setError("");
    try {
      setImage(await toDataUrl(f));
    } catch {
      setError("Could not read that image. Try a JPG or PNG screenshot.");
    }
  }

  async function run() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await api<Icebreaker>("/api/icebreaker", { image: image || undefined, text, me, event }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const ready = agreed && (image || text.trim().length >= 20);

  return (
    <div>
      <PageHead
        step={5}
        title="Break the ice"
        lede="Just met someone? Take a photo of their LinkedIn profile (with their OK) and get 3 things to talk about, plus a connection note."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card flex flex-col gap-4">
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <button className="btn-main text-lg" onClick={() => fileRef.current?.click()}>
            📷 Photo or screenshot of their profile
          </button>
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="Their profile, ready to send" className="max-h-64 rounded-xl border border-edge object-contain" />
          )}
          <div>
            <label className="label" htmlFor="ptext">
              ...or paste their profile text
            </label>
            <textarea id="ptext" className="field h-28 text-sm" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
        </section>
        <section className="card flex flex-col gap-4">
          <div>
            <label className="label" htmlFor="url">
              Their LinkedIn URL (optional)
            </label>
            <input id="url" className="field" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.linkedin.com/in/..." />
          </div>
          <div>
            <label className="label" htmlFor="event">
              Where you met
            </label>
            <input id="event" className="field" value={event} onChange={(e) => setEvent(e.target.value)} />
          </div>
          <label className="flex items-center gap-3 font-bold">
            <input type="checkbox" className="h-6 w-6 accent-teal" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            They agreed that I use their profile for this
          </label>
          {!me && <p className="text-sm text-mute">Tip: talk to your coach first, so the icebreakers can use what you have in common.</p>}
          <button className="btn-main mt-auto text-lg" onClick={run} disabled={!ready || busy}>
            Find 3 icebreakers
          </button>
          <p className="text-sm text-mute">The photo is sent to Claude once and never stored.</p>
        </section>
      </div>

      {busy && <Loading text="Finding what you have in common..." />}
      {error && <ErrorBox error={error} onRetry={run} />}

      {result && (
        <section className="mt-10" aria-label="Icebreakers">
          <h2 className="text-3xl font-extrabold">{result.personName}</h2>
          <p className="text-lg text-mute">{result.headline}</p>
          {result.commonGround.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-2">
              <span className="font-bold">In common:</span>
              {result.commonGround.map((c) => (
                <span key={c} className="rounded-full bg-teal px-3 py-0.5 text-sm font-bold text-bg">
                  {c}
                </span>
              ))}
            </p>
          )}
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {result.starters.map((s, i) => (
              <div key={s} className="card text-xl font-bold leading-snug">
                <span className="mb-2 block text-4xl text-yel">{i + 1}</span>
                {s}
              </div>
            ))}
          </div>
          <div className="card mt-6">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-extrabold">Connection note</h3>
              <span className={`text-sm font-bold ${result.connectionNote.length > 300 ? "text-red" : "text-mute"}`}>{result.connectionNote.length}/300</span>
            </div>
            <p className="text-lg">{result.connectionNote}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyButton text={result.connectionNote} label="Copy note" />
              {url.startsWith("https://www.linkedin.com/") && (
                <a className="btn-ghost min-h-9 text-sm" href={url} target="_blank" rel="noopener noreferrer">
                  Open their LinkedIn
                </a>
              )}
            </div>
          </div>
          <SourceNote source={result.source} />
        </section>
      )}
    </div>
  );
}
