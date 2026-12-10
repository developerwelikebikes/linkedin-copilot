"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CopyButton, ErrorBox, Loading, ScoreRing, SourceNote } from "@/components/ui";
import { api, forgetEventMe, getJSON, loadEventMe } from "@/lib/session";
import { rank, type Ranked } from "@/lib/match";
import { INTENTION_LABEL, type EventInfo, type Intention, type MatchNote, type Participant, type Reason } from "@/lib/types";

const COLOR: Record<Reason, string> = { goals: "#5b8def", skills: "#4fc1c6", interests: "#f7e463", common: "#c58cf2" };
/** Map colour = what the person is here for (team decision 3). */
const ICOL: Record<Intention, string> = { job: "#5b8def", hiring: "#e8452c", partners: "#f7e463", learning: "#4fc1c6" };
const INTENTIONS = Object.keys(ICOL) as Intention[];
const col = (p: Participant) => ICOL[p.intention ?? "learning"];
const SIZE = 440;
const C = SIZE / 2;
// Distance from the centre: score 100 → 48, score 0 → 200.
const radius = (score: number) => 48 + ((100 - score) / 100) * 152;

/** Spread people evenly around me, in the order they joined (so dots barely move when someone new joins). */
function angles(people: Participant[], meId: string | null) {
  const others = people.filter((p) => p.id !== meId);
  return new Map(others.map((p, i) => [p.id, (i / Math.max(1, others.length)) * Math.PI * 2 - Math.PI / 2 + 0.3]));
}

export default function MapPage() {
  const code = String(useParams<{ code: string }>().code).toUpperCase();
  const router = useRouter();
  const [ev, setEv] = useState<EventInfo | null>(null);
  const [people, setPeople] = useState<Participant[]>([]);
  const [meId, setMeId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, MatchNote>>({});
  const [source, setSource] = useState<string>();
  const [sel, setSel] = useState<string | null>(null);
  const [filter, setFilter] = useState<Intention | "all">("all");
  const [error, setError] = useState("");
  const [noteError, setNoteError] = useState("");
  const [thinking, setThinking] = useState(false);

  // Who am I at this event? Then refresh the guest list every 5 s.
  useEffect(() => {
    const id = loadEventMe(code);
    if (!id) {
      router.replace(`/e/${code}`);
      return;
    }
    setMeId(id);
    let stop = false;
    const tick = () =>
      getJSON<{ event: EventInfo; participants: Participant[] }>(`/api/events/${code}`)
        .then((r) => {
          if (stop) return;
          setEv(r.event);
          setPeople(r.participants);
          if (!r.participants.some((p) => p.id === id)) {
            forgetEventMe(code);
            router.replace(`/e/${code}`);
          }
        })
        .catch((e) => !stop && setError((e as Error).message));
    tick();
    const t = setInterval(tick, 5000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [code, router]);

  const me = people.find((p) => p.id === meId) ?? null;
  const ranked: Ranked[] = useMemo(() => (me ? rank(me, people) : []), [me, people]);
  const top5 = ranked.slice(0, 5);
  const angleMap = useMemo(() => angles(people, meId), [people, meId]);
  const angleFor = (id: string) => angleMap.get(id) ?? 0;
  const topKey = top5.map((r) => r.p.id).join(",");

  // Claude writes why + icebreakers for the top 5 only, and only when the top 5 changes.
  useEffect(() => {
    if (!meId || !topKey) return;
    const missing = topKey.split(",").some((id) => !notes[id]);
    if (!missing) return;
    let stop = false;
    setThinking(true);
    setNoteError("");
    api<{ notes: MatchNote[] }>("/api/match", { code, me: meId })
      .then((r) => {
        if (stop) return;
        setNotes((n) => ({ ...n, ...Object.fromEntries(r.notes.map((x) => [x.id, x])) }));
        setSource(r.source);
      })
      .catch((e) => !stop && setNoteError((e as Error).message))
      .finally(() => !stop && setThinking(false));
    return () => {
      stop = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topKey, meId, code]);

  if (error) return <ErrorBox error={error} />;
  if (!ev || !me) return <Loading text="Finding who is here..." />;

  const shown = ranked.filter((r) => filter === "all" || (r.p.intention ?? "learning") === filter);
  const selected = ranked.find((r) => r.p.id === sel) ?? null;
  const topIds = new Set(top5.map((r) => r.p.id));

  async function leave() {
    if (!meId) return;
    await fetch(`/api/events/${code}/participants`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: meId }),
    });
    forgetEventMe(code);
    router.push(`/e/${code}`);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-teal">{ev.name}</p>
          <h1 className="text-4xl font-extrabold">Who you should meet, {me.firstName}</h1>
          <p className="text-mute">
            {people.length - 1} people here · closer to the centre = better match (counted in code) · colour = what they are here for
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by what people are here for">
          {(["all", ...INTENTIONS] as const).map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`min-h-10 rounded-full border px-3 text-sm font-bold ${filter === f ? "border-ink bg-ink text-bg" : "border-edge text-mute"}`}
            >
              {f !== "all" && <span className="mr-1 inline-block h-3 w-3 rounded-full align-middle" style={{ background: ICOL[f] }} />}
              {f === "all" ? "Everyone" : INTENTION_LABEL[f]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="card p-2">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto block w-full max-w-[640px]" role="img" aria-label={`People map: you in the centre, ${shown.length} people around you`}>
            {[70, 40].map((s) => (
              <circle key={s} cx={C} cy={C} r={radius(s)} fill="none" stroke="#26336b" strokeDasharray="4 6" />
            ))}
            <circle cx={C} cy={C} r={radius(0)} fill="none" stroke="#26336b" strokeDasharray="2 8" />
            <text x={C} y={C - radius(70) + 14} textAnchor="middle" fontSize="10" fill="#8a95c0">
              strong match
            </text>
            <text x={C} y={C - radius(40) + 14} textAnchor="middle" fontSize="10" fill="#8a95c0">
              good match
            </text>
            {shown
              .filter((r) => topIds.has(r.p.id))
              .map(({ p, s }) => {
                const a = angleFor(p.id);
                const d = radius(s.score);
                return <line key={`l${p.id}`} x1={C} y1={C} x2={C + d * Math.cos(a)} y2={C + d * Math.sin(a)} stroke={col(p)} strokeOpacity=".35" />;
              })}
            {shown.map(({ p, s }) => {
              const a = angleFor(p.id);
              const d = radius(s.score);
              const x = C + d * Math.cos(a);
              const y = C + d * Math.sin(a);
              const top = topIds.has(p.id);
              const r = top ? 15 : 9;
              const on = sel === p.id;
              return (
                <g
                  key={p.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${p.firstName}, match ${s.score}`}
                  onClick={() => setSel(p.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSel(p.id)}
                  className="cursor-pointer outline-none"
                >
                  <circle cx={x} cy={y} r={r + 8} fill="transparent" />
                  {on && <circle cx={x} cy={y} r={r + 5} fill="none" stroke="#fff" strokeWidth="2" />}
                  <circle cx={x} cy={y} r={r} fill={col(p)} fillOpacity={s.score ? 1 : 0.45} />
                  <text x={x} y={y + 4} textAnchor="middle" fontSize={top ? 12 : 9} fontWeight="800" fill="#0b1433">
                    {p.firstName[0]}
                  </text>
                  {top && (
                    <text x={x} y={y + r + 13} textAnchor="middle" fontSize="11" fontWeight="700" fill="#e9edfb">
                      {p.firstName}
                    </text>
                  )}
                </g>
              );
            })}
            <circle cx={C} cy={C} r="24" fill="#fff" />
            <text x={C} y={C + 5} textAnchor="middle" fontSize="14" fontWeight="800" fill="#0b1433">
              You
            </text>
          </svg>
        </div>

        <div className="flex flex-col gap-3">
          {selected ? (
            <PersonCard r={selected} note={notes[selected.p.id]} thinking={thinking} onClose={() => setSel(null)} />
          ) : (
            <>
              <h2 className="text-2xl font-extrabold">Top 5 to meet</h2>
              {thinking && <Loading text="Claude is writing why and how to start..." />}
              {noteError && <ErrorBox error={noteError} />}
              <ol className="flex flex-col gap-2">
                {top5.map(({ p, s }, i) => (
                  <li key={p.id}>
                    <button onClick={() => setSel(p.id)} className="card flex w-full items-center gap-3 p-3 text-left hover:border-teal">
                      <span className="grid h-10 w-10 flex-none place-items-center rounded-full font-extrabold text-bg" style={{ background: col(p) }}>
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <b>{p.firstName}</b>
                        {p.demo && <span className="ml-2 rounded bg-edge px-1.5 text-xs text-mute">demo</span>}
                        <span className="block truncate text-sm text-mute">{notes[p.id]?.summary ?? [p.headline, p.company].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className="text-2xl font-extrabold">{s.score}</span>
                    </button>
                  </li>
                ))}
              </ol>
              {top5.length === 0 && <p className="text-mute">You&apos;re the first one here. Share the QR code!</p>}
              <SourceNote source={source} />
            </>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <Link href={`/e/${code}`} className="btn-ghost min-h-9 text-sm">
              My card
            </Link>
            <button className="btn-ghost min-h-9 text-sm" onClick={leave}>
              Leave event (delete my card)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PersonCard({ r, note, thinking, onClose }: { r: Ranked; note?: MatchNote; thinking: boolean; onClose: () => void }) {
  const { p, s } = r;
  const points = (Object.keys(s.hits) as Reason[]).flatMap((k) => s.hits[k].map((h) => ({ k, h })));
  const intent = p.intention ?? "learning";
  // Connect now: copy the note, then open their profile so it can be pasted into "Add a note".
  const connect = async () => {
    if (note) await navigator.clipboard.writeText(note.note).catch(() => {});
    window.open(p.linkedinUrl, "_blank", "noopener,noreferrer");
  };
  return (
    <section className="card flex flex-col gap-3 border-teal" aria-label={`About ${p.firstName}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-block rounded-full px-3 py-0.5 text-xs font-extrabold text-bg" style={{ background: ICOL[intent] }}>
            {INTENTION_LABEL[intent]}
          </span>
          <h2 className="mt-1 text-3xl font-extrabold">
            {p.firstName}
            {p.demo && <span className="ml-2 rounded bg-edge px-1.5 align-middle text-xs text-mute">demo</span>}
          </h2>
          <p className="text-lg">{note?.summary ?? p.headline}</p>
          {p.company && <p className="text-sm text-mute">🏢 {p.company}</p>}
        </div>
        <ScoreRing value={s.score} size={96} />
      </div>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        {p.interests.length > 0 && (
          <div>
            <dt className="font-bold text-mute">Top 3 interests</dt>
            <dd>{p.interests.slice(0, 3).join(" · ")}</dd>
          </div>
        )}
        {p.lookingFor.length > 0 && (
          <div>
            <dt className="font-bold text-mute">Looking for</dt>
            <dd>{p.lookingFor.slice(0, 3).join(" · ")}</dd>
          </div>
        )}
      </dl>
      {points.length > 0 && (
        <div>
          <p className="mb-1 text-sm font-bold text-mute">Connecting points</p>
          <p className="flex flex-wrap gap-2">
            {points.map(({ k, h }) => (
              <span key={k + h} className="rounded-full px-3 py-0.5 text-sm font-bold text-bg" style={{ background: COLOR[k] }}>
                {h}
              </span>
            ))}
          </p>
        </div>
      )}
      <p className="text-xs text-mute">
        Match {s.score}: goals {s.parts.goals}/40 · skills {s.parts.skills}/25 · interests {s.parts.interests}/25 · common ground {s.parts.common}/10
      </p>
      {note ? (
        <>
          <p className="text-lg font-bold">{note.why}</p>
          <ol className="flex flex-col gap-2">
            {note.starters.map((x, i) => (
              <li key={x} className="rounded-xl bg-bg p-3">
                <span className="mr-2 font-extrabold text-yel">{i + 1}</span>
                {x}
              </li>
            ))}
          </ol>
          <div className="rounded-xl bg-bg p-3">
            <div className="mb-1 flex items-center justify-between">
              <b>Connection note</b>
              <span className="text-sm text-mute">{note.note.length}/300</span>
            </div>
            <p>{note.note}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {p.linkedinUrl ? (
                <button className="btn-main min-h-9 text-sm" onClick={connect}>
                  Connect on LinkedIn (note copied)
                </button>
              ) : (
                <CopyButton text={note.note} label="Copy note" />
              )}
            </div>
          </div>
        </>
      ) : thinking ? (
        <Loading text="Writing icebreakers..." />
      ) : (
        <p className="text-mute">Icebreakers are written for your top 5. Ask {p.firstName} what brought them here!</p>
      )}
      <button className="btn-ghost self-start" onClick={onClose}>
        ← Back to top 5
      </button>
    </section>
  );
}
