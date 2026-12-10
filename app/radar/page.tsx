"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PageHead, ErrorBox, Loading, SourceNote } from "@/components/ui";
import { api, loadProfile, loadRadar, saveProfile, saveRadar } from "@/lib/session";
import { exampleProfile, type CareerProfile, type ShiftRadar, type Verdict } from "@/lib/types";

const COLS: { v: Verdict; title: string; hint: string; tone: string }[] = [
  { v: "automate", title: "AI will automate", hint: "Hand these over", tone: "border-blue" },
  { v: "assist", title: "AI will assist", hint: "You + AI, faster", tone: "border-yel" },
  { v: "human", title: "Stays human", hint: "Your edge", tone: "border-teal" },
];

export default function RadarPage() {
  const [profile, setProfile] = useState<CareerProfile | null>(null);
  const [radar, setRadar] = useState<(ShiftRadar & { source?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  const run = useCallback(async (p: CareerProfile) => {
    setBusy(true);
    setError("");
    try {
      const r = await api<ShiftRadar>("/api/radar", { profile: p });
      saveRadar(r);
      setRadar(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const p = loadProfile();
    setProfile(p);
    const r = loadRadar();
    if (r) setRadar(r);
    else if (p) run(p);
    setReady(true);
  }, [run]);

  if (ready && !profile)
    return (
      <div className="mx-auto max-w-3xl">
        <PageHead step={2} title="Shift Radar" lede="First tell your coach about your job, so the radar is about you." />
        <div className="flex flex-wrap gap-3">
          <Link href="/talk" className="btn-main">
            🎙 Talk first
          </Link>
          <button
            className="btn-ghost"
            onClick={() => {
              saveProfile(exampleProfile);
              setProfile(exampleProfile);
              run(exampleProfile);
            }}
          >
            Use an example person
          </button>
        </div>
      </div>
    );

  const count = (v: Verdict) => radar?.tasks.filter((t) => t.verdict === v).length ?? 0;

  return (
    <div>
      <PageHead
        step={2}
        title="Your Shift Radar"
        lede={profile ? `${profile.currentRole}: how AI changes your week, and what to do about it.` : "How AI changes your week."}
      />
      {busy && <Loading text="Looking at every task in your week..." />}
      {error && <ErrorBox error={error} onRetry={() => profile && run(profile)} />}

      {radar && (
        <>
          <p className="mb-6 max-w-3xl text-2xl font-bold leading-snug">{radar.summary}</p>
          <div className="grid gap-4 md:grid-cols-3">
            {COLS.map((c) => (
              <section key={c.v} className={`card border-t-4 ${c.tone}`} aria-label={c.title}>
                <div className="mb-3 flex items-baseline justify-between">
                  <h2 className="text-xl font-extrabold">{c.title}</h2>
                  <span className="text-3xl font-extrabold">{count(c.v)}</span>
                </div>
                <p className="mb-3 text-sm text-mute">{c.hint}</p>
                <ul className="flex flex-col gap-2">
                  {radar.tasks
                    .filter((t) => t.verdict === c.v)
                    .map((t) => (
                      <li key={t.task} className="rounded-xl bg-bg p-3">
                        <b>{t.task}</b>
                        <p className="text-sm text-mute">{t.why}</p>
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>

          <h2 className="mt-10 text-3xl font-extrabold">3 skills to build next</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {radar.skillsToBuild.slice(0, 3).map((s, i) => (
              <div key={s.skill} className="card">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-yel font-extrabold text-bg">{i + 1}</span>
                <h3 className="mt-2 text-xl font-extrabold">{s.skill}</h3>
                <p className="mt-1">
                  <b className="text-teal">This week: </b>
                  {s.firstStep}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-lg">
            Suggested next role: <b className="text-teal">{radar.suggestedRole}</b>
          </p>
          <SourceNote source={radar.source} />
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/profile" className="btn-main text-lg">
              Fix my LinkedIn profile →
            </Link>
            <Link href="/post" className="btn-ghost">
              Write my post
            </Link>
            {profile && (
              <button className="btn-ghost" onClick={() => run(profile)} disabled={busy}>
                Run again
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
