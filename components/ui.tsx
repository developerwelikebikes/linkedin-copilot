"use client";
import { useEffect, useState } from "react";

export function PageHead({ step, title, lede }: { step?: number; title: string; lede: string }) {
  return (
    <div className="mb-6">
      {step && <span className="rounded-full bg-teal px-3 py-0.5 text-sm font-bold text-bg">Step {step} of 5</span>}
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-lg text-mute">{lede}</p>
    </div>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn-ghost min-h-9 px-4 text-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked */
        }
      }}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

export function ErrorBox({ error, onRetry }: { error: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="my-4 flex flex-wrap items-center gap-3 rounded-xl border border-red bg-red/10 p-4">
      <span className="flex-1">{error}</span>
      {onRetry && (
        <button className="btn-ghost" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function Loading({ text }: { text: string }) {
  return (
    <div className="my-6 flex items-center gap-3 text-mute" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-teal border-t-transparent" />
      {text}
    </div>
  );
}

export function SourceNote({ source }: { source?: string }) {
  if (source !== "example" && source !== "cache") return null;
  return (
    <p className="mt-2 text-sm text-yel">
      {source === "example" ? "Example data: add ANTHROPIC_API_KEY to .env to use Claude." : "Demo mode: cached answer."}
    </p>
  );
}

/** Animated ring for 0-100 scores. Red under 50, yellow 50-74, green 75+. */
export function ScoreRing({ value, from = 0, size = 140, label }: { value: number; from?: number; size?: number; label?: string }) {
  const [v, setV] = useState(from);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1200);
      setV(Math.round(from + (value - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, from]);
  const r = 44;
  const c = 2 * Math.PI * r;
  const color = v >= 75 ? "var(--teal)" : v >= 50 ? "var(--yel)" : "var(--red)";
  return (
    <figure className="flex flex-col items-center" aria-label={`${label ?? "Score"}: ${value} of 100`}>
      <svg width={size} height={size} viewBox="0 0 100 100" role="img">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--edge)" strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} transform="rotate(-90 50 50)" />
        <text x="50" y="57" textAnchor="middle" fontSize="26" fontWeight="800" fill="var(--ink)">
          {v}
        </text>
      </svg>
      {label && <figcaption className="text-sm font-bold text-mute">{label}</figcaption>}
    </figure>
  );
}
