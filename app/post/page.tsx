"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHead, ErrorBox, Loading, ScoreRing, SourceNote } from "@/components/ui";
import { api, loadProfile, loadRadar } from "@/lib/session";
import type { CareerProfile, PostVersion, ShiftRadar } from "@/lib/types";

const LANGS = ["English", "Deutsch", "Español"];

export default function PostPage() {
  const [profile, setProfile] = useState<CareerProfile | null>(null);
  const [radar, setRadar] = useState<ShiftRadar | null>(null);
  const [idea, setIdea] = useState("");
  const [language, setLanguage] = useState("English");
  const [posts, setPosts] = useState<PostVersion[]>([]);
  const [source, setSource] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    setProfile(loadProfile());
    setRadar(loadRadar());
  }, []);

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ versions: PostVersion[] }>("/api/generate", { profile, radar, language, idea });
      setPosts(r.versions);
      setSource(r.source);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copyAndOpen(p: PostVersion) {
    const text = `${p.hook}\n\n${p.body}\n\n${p.cta}\n\n${p.hashtags.join(" ")}`;
    try {
      await navigator.clipboard.writeText(text);
      setToast("Copied! Paste it in LinkedIn with Ctrl+V.");
    } catch {
      setToast("Select the text and copy it, then paste it in LinkedIn.");
    }
    setTimeout(() => setToast(""), 4000);
    window.open("https://www.linkedin.com/feed/?shareActive=true", "_blank", "noopener,noreferrer");
  }

  return (
    <div>
      <PageHead step={4} title="Your first post about the shift" lede="3 versions in your voice, each with a reach score and why. Pick one, copy, post." />
      {!profile && (
        <p className="mb-4 text-mute">
          Tip: <Link href="/talk">talk to your coach</Link> first so the post is about you. You can also just write an idea below.
        </p>
      )}
      <div className="card flex flex-col gap-3">
        <label className="label" htmlFor="idea">
          Anything you want the post to mention? (optional)
        </label>
        <textarea
          id="idea"
          className="field h-24"
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder="e.g. Today I built an AI app with 5 strangers at the Claude Impact Lab in Munich"
        />
        <div className="flex flex-wrap items-center gap-3">
          <select className="field w-auto py-2" value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language">
            {LANGS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <button className="btn-main text-lg" onClick={generate} disabled={busy || (!profile && !idea.trim())}>
            Write 3 versions
          </button>
        </div>
      </div>

      {busy && <Loading text="Writing in your voice..." />}
      {error && <ErrorBox error={error} onRetry={generate} />}

      {posts.length > 0 && (
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {posts.map((p) => (
            <article key={p.format + p.hook} className="card flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-edge px-3 py-1 text-sm font-bold capitalize">{p.format}</span>
                <ScoreRing value={p.score} size={84} />
              </div>
              <p className="text-lg font-extrabold">{p.hook}</p>
              <p className="whitespace-pre-line text-ink/90">{p.body}</p>
              <p className="font-bold">{p.cta}</p>
              <p className="flex flex-wrap gap-2">
                {p.hashtags.map((h) => (
                  <span key={h} className="text-teal">
                    {h.startsWith("#") ? h : `#${h}`}
                  </span>
                ))}
              </p>
              <p className="text-sm text-mute">
                <b>Reach score:</b> {p.scoreReason}
              </p>
              <button className="btn-main mt-auto" onClick={() => copyAndOpen(p)}>
                Copy & open LinkedIn
              </button>
            </article>
          ))}
        </div>
      )}
      <SourceNote source={source} />
      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-ink px-6 py-3 font-bold text-bg shadow-lg">
          {toast}
        </div>
      )}
      {posts.length > 0 && (
        <Link href="/icebreaker" className="btn-ghost mt-8">
          Next: break the ice with someone →
        </Link>
      )}
    </div>
  );
}
