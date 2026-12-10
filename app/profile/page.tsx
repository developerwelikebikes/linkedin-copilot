"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHead, ErrorBox, Loading, ScoreRing, CopyButton, SourceNote } from "@/components/ui";
import { api, loadAudit, loadProfile, loadRadar, saveAudit } from "@/lib/session";
import { EXAMPLE_JOB_ADS, EXAMPLE_PROFILE_TEXT } from "@/lib/examples";
import type { CareerProfile, ProfileAudit } from "@/lib/types";

/** Bold the recruiter keywords inside a text, so the jury sees what was added. */
function Highlight({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const esc = words.filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${esc.join("|")})`, "gi"));
  return (
    <>
      {parts.map((p, i) =>
        esc.some((w) => new RegExp(`^${w}$`, "i").test(p)) ? (
          <mark key={i} className="rounded bg-yel/25 px-0.5 text-yel">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export default function ProfilePage() {
  const [profileText, setProfileText] = useState("");
  const [ads, setAds] = useState(["", "", ""]);
  const [targetRole, setTargetRole] = useState("");
  const [career, setCareer] = useState<CareerProfile | null>(null);
  const [audit, setAudit] = useState<(ProfileAudit & { source?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const p = loadProfile();
    setCareer(p);
    setTargetRole(loadRadar()?.suggestedRole || p?.targetRole || "");
    const a = loadAudit();
    if (a) setAudit(a);
  }, []);

  async function check() {
    setBusy(true);
    setError("");
    setAudit(null);
    try {
      const a = await api<ProfileAudit>("/api/profile", { profileText, jobAds: ads, profile: career, targetRole });
      saveAudit(a);
      setAudit(a);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHead
        step={3}
        title="Profile Fix"
        lede="How recruiters see your LinkedIn today, measured against real job ads, and a rewrite that uses their words. Nothing is stored."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card flex flex-col gap-4">
          <div>
            <label className="label" htmlFor="role">
              Target role
            </label>
            <input id="role" className="field" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="e.g. Finance process automation specialist" />
          </div>
          <div>
            <label className="label" htmlFor="ptext">
              Your LinkedIn profile (copy all text from your profile, or LinkedIn → More → Save to PDF and paste)
            </label>
            <textarea id="ptext" className="field h-56 font-mono text-sm" value={profileText} onChange={(e) => setProfileText(e.target.value)} />
          </div>
          <button
            className="btn-ghost self-start min-h-9 text-sm"
            onClick={() => {
              setProfileText(EXAMPLE_PROFILE_TEXT);
              setAds(EXAMPLE_JOB_ADS);
              if (!targetRole) setTargetRole("Finance process automation specialist");
            }}
          >
            Use example profile and job ads
          </button>
        </section>
        <section className="card flex flex-col gap-3">
          <p className="label">2-3 job ads for your target role: this is what recruiters search for</p>
          {ads.map((a, i) => (
            <textarea
              key={i}
              aria-label={`Job ad ${i + 1}`}
              className="field h-28 text-sm"
              placeholder={`Paste job ad ${i + 1}`}
              value={a}
              onChange={(e) => setAds(ads.map((x, j) => (j === i ? e.target.value : x)))}
            />
          ))}
          <button className="btn-main mt-auto text-lg" onClick={check} disabled={busy}>
            Check my profile like a recruiter
          </button>
        </section>
      </div>

      {busy && <Loading text="Reading the job ads like a recruiter, then rewriting your profile..." />}
      {error && <ErrorBox error={error} onRetry={check} />}

      {audit && (
        <section className="mt-10" aria-label="Result">
          <div className="card flex flex-wrap items-center justify-center gap-8 border-teal py-8">
            <ScoreRing value={audit.score} label="Recruiter match today" />
            <span className="text-5xl text-mute" aria-hidden>
              →
            </span>
            <ScoreRing value={audit.newScore} from={audit.score} size={180} label="After the rewrite" />
            <div className="max-w-sm">
              <p className="text-lg">
                Your profile contains <b>{audit.keywords.length - audit.missingKeywords.length}</b> of the <b>{audit.keywords.length}</b> keywords recruiters search for
                this role.
              </p>
              <p className="mt-2 text-sm text-mute">Score = weighted share of job-ad keywords found in your text, counted in code.</p>
            </div>
          </div>

          <h2 className="mt-8 text-2xl font-extrabold">Keywords you were missing</h2>
          <p className="mt-2 flex flex-wrap gap-2">
            {audit.missingKeywords.map((k) => (
              <span key={k} className={`rounded-full px-3 py-1 text-sm font-bold ${audit.stillMissing.includes(k) ? "bg-edge text-mute line-through" : "bg-yel text-bg"}`}>
                {k}
              </span>
            ))}
          </p>
          {audit.stillMissing.length > 0 && (
            <p className="mt-2 text-sm text-mute">Crossed out: not added because it isn&apos;t true for you yet. A skill to build next.</p>
          )}

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="card">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xl font-extrabold">New headline</h3>
                <CopyButton text={audit.headline} />
              </div>
              <p className="text-lg">
                <Highlight text={audit.headline} words={audit.keywords} />
              </p>
            </div>
            <div className="card">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xl font-extrabold">Top skills</h3>
                <CopyButton text={audit.skills.join(", ")} />
              </div>
              <p className="flex flex-wrap gap-2">
                {audit.skills.map((s) => (
                  <span key={s} className="rounded-full bg-edge px-3 py-1 text-sm">
                    {s}
                  </span>
                ))}
              </p>
            </div>
            <div className="card lg:col-span-2">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xl font-extrabold">New About section</h3>
                <CopyButton text={audit.about} />
              </div>
              <p className="whitespace-pre-line">
                <Highlight text={audit.about} words={audit.keywords} />
              </p>
            </div>
            <div className="card lg:col-span-2">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xl font-extrabold">Experience bullets</h3>
                <CopyButton text={audit.bullets.map((b) => `• ${b}`).join("\n")} />
              </div>
              <ul className="list-disc pl-5">
                {audit.bullets.map((b) => (
                  <li key={b}>
                    <Highlight text={b} words={audit.keywords} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <SourceNote source={audit.source} />
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/post" className="btn-main text-lg">
              Write my post about it →
            </Link>
            <a className="btn-ghost" href="https://www.linkedin.com/in/me/" target="_blank" rel="noopener noreferrer">
              Open my LinkedIn profile
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
