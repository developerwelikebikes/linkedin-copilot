"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ErrorBox, Loading } from "@/components/ui";
import { api, getJSON, loadEventMe, loadProfile, saveEventMe } from "@/lib/session";
import { INTENTION_LABEL, type EventInfo, type Intention, type Participant } from "@/lib/types";

const LIST_FIELDS = [
  { key: "lookingFor", label: "I'm looking for", hint: "e.g. mentor in finance automation, Power BI, junior roles" },
  { key: "offers", label: "I can offer", hint: "e.g. DATEV know-how, Spanish, CV feedback" },
  { key: "skills", label: "My skills", hint: "e.g. Excel, SAP, Python" },
  { key: "interests", label: "Topics I care about", hint: "e.g. AI in finance, sustainability" },
  { key: "languages", label: "Languages", hint: "e.g. German, English, Spanish" },
] as const;
type ListKey = (typeof LIST_FIELDS)[number]["key"];

const EXAMPLE = {
  firstName: "Alex",
  headline: "Accounts payable clerk moving into finance automation",
  city: "Munich",
  company: "",
  lookingFor: "Power Automate, Mentor in finance automation, Junior automation roles",
  offers: "DATEV, Accounts payable know-how, Spanish",
  skills: "DATEV, Excel, Accounts payable",
  interests: "AI in finance, Process automation, Low-code tools",
  languages: "German, English, Spanish",
};

const split = (s: string) =>
  s
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 12);

export default function JoinPage() {
  const code = String(useParams<{ code: string }>().code).toUpperCase();
  const router = useRouter();
  const [ev, setEv] = useState<EventInfo | null>(null);
  const [count, setCount] = useState(0);
  const [form, setForm] = useState<Record<string, string>>({ firstName: "", headline: "", city: "", company: "", linkedinUrl: "" });
  const [intention, setIntention] = useState<Intention>("learning");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [already, setAlready] = useState(false);
  const [hasProfile, setHasProfile] = useState(true);

  useEffect(() => {
    getJSON<{ event: EventInfo; participants: Participant[] }>(`/api/events/${code}`)
      .then((r) => {
        setEv(r.event);
        setCount(r.participants.length);
        const me = loadEventMe(code);
        if (me && r.participants.some((p) => p.id === me)) setAlready(true);
      })
      .catch((e) => setLoadError((e as Error).message));
    // Fill the card from the career talk, if this browser has one. The guest can change everything.
    const p = loadProfile();
    setHasProfile(!!p);
    if (p?.intention) setIntention(p.intention);
    if (p)
      setForm((f) => ({
        ...f,
        firstName: p.name || f.firstName,
        headline: [p.currentRole, p.targetRole && `moving into ${p.targetRole}`].filter(Boolean).join(", "),
        lookingFor: (p.lookingFor ?? []).join(", "),
        offers: (p.offers ?? []).join(", "),
        skills: p.skills.join(", "),
        interests: (p.interests ?? []).join(", "),
        languages: p.languages.join(", "),
      }));
  }, [code]);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function join() {
    setBusy(true);
    setError("");
    try {
      const body = {
        firstName: form.firstName,
        headline: form.headline,
        city: form.city,
        company: form.company,
        linkedinUrl: form.linkedinUrl,
        intention,
        ...Object.fromEntries(LIST_FIELDS.map((f) => [f.key, split(form[f.key] ?? "")])),
        consent,
      };
      const p = await api<Participant>(`/api/events/${code}/participants`, body);
      saveEventMe(code, p.id);
      router.push(`/e/${code}/map`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  if (loadError)
    return (
      <div className="mx-auto max-w-xl">
        <ErrorBox error={loadError} />
        <Link href="/host" className="btn-ghost mt-4">
          Host a new event
        </Link>
      </div>
    );
  if (!ev) return <Loading text="Opening the event..." />;

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-sm font-bold text-teal">You&apos;re at</p>
      <h1 className="text-4xl font-extrabold">{ev.name}</h1>
      <p className="mt-2 text-mute">
        {count} people here. Make your card, then see who you should meet.
      </p>

      {already ? (
        <div className="card mt-6 border-teal">
          <p className="text-lg">You already joined this event from this phone.</p>
          <Link href={`/e/${code}/map`} className="btn-main mt-4">
            See who to meet →
          </Link>
        </div>
      ) : (
        <form
          className="card mt-6 flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            join();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="fn">
                First name *
              </label>
              <input id="fn" className="field" required maxLength={40} value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="city">
                City
              </label>
              <input id="city" className="field" maxLength={40} value={form.city} onChange={(e) => set("city", e.target.value)} />
            </div>
          </div>
          <fieldset>
            <legend className="label">I'm here because I'm...</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(INTENTION_LABEL) as Intention[]).map((k) => (
                <label key={k} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 font-bold ${intention === k ? "border-teal bg-teal/10" : "border-edge"}`}>
                  <input type="radio" name="intention" value={k} checked={intention === k} onChange={() => setIntention(k)} className="accent-teal" />
                  {INTENTION_LABEL[k]}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="label" htmlFor="hl">
              One line about you
            </label>
            <input id="hl" className="field" maxLength={120} value={form.headline} onChange={(e) => set("headline", e.target.value)} placeholder="e.g. Controller learning Python" />
          </div>
          {LIST_FIELDS.map((f) => (
            <div key={f.key}>
              <label className="label" htmlFor={f.key}>
                {f.label} <span className="font-normal text-mute">(separate with commas)</span>
              </label>
              <input id={f.key} className="field" value={form[f.key as ListKey] ?? ""} onChange={(e) => set(f.key, e.target.value)} placeholder={f.hint} />
            </div>
          ))}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="co">
                Company (optional)
              </label>
              <input id="co" className="field" maxLength={60} value={form.company} onChange={(e) => set("company", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="li">
                LinkedIn link (optional)
              </label>
              <input id="li" className="field" inputMode="url" value={form.linkedinUrl} onChange={(e) => set("linkedinUrl", e.target.value)} placeholder="https://www.linkedin.com/in/..." />
            </div>
          </div>
          <label className="flex items-start gap-3 rounded-xl bg-bg p-3 font-bold">
            <input type="checkbox" className="mt-1 h-6 w-6 flex-none accent-teal" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>
              Show this card to people at this event.
              <span className="block text-sm font-normal text-mute">Only what you typed above. Deleted 24 hours after the event started. You can leave at any time.</span>
            </span>
          </label>
          {error && <ErrorBox error={error} />}
          <div className="flex flex-wrap gap-3">
            <button className="btn-main text-lg" disabled={busy || !consent || !form.firstName.trim()}>
              {busy ? "Joining..." : "Join and see who to meet"}
            </button>
            <button type="button" className="btn-ghost" onClick={() => {
                setForm((f) => ({ ...f, ...EXAMPLE }));
                setIntention("job");
              }}>
              Fill with an example
            </button>
          </div>
          {!hasProfile && (
            <p className="text-sm text-mute">
              Tip: <Link href="/talk">talk to your coach</Link> first and this card fills itself.
            </p>
          )}
        </form>
      )}
    </div>
  );
}
