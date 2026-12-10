"use client";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { PageHead, ErrorBox, CopyButton } from "@/components/ui";
import { api, getJSON } from "@/lib/session";
import type { EventInfo, Participant } from "@/lib/types";

const HOST_KEY = "lc-host-event";

export default function HostPage() {
  const [name, setName] = useState("Claude Impact Lab Munich");
  const [host, setHost] = useState("");
  const [demoGuests, setDemoGuests] = useState(true);
  const [ev, setEv] = useState<(EventInfo & { storage?: string }) | null>(null);
  const [people, setPeople] = useState<Participant[]>([]);
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Reopen the last event this browser hosted.
  useEffect(() => {
    const code = localStorage.getItem(HOST_KEY);
    if (code)
      getJSON<{ event: EventInfo }>(`/api/events/${code}`)
        .then((r) => setEv(r.event))
        .catch(() => localStorage.removeItem(HOST_KEY));
  }, []);

  useEffect(() => {
    if (!ev) return;
    const link = `${window.location.origin}/e/${ev.code}`;
    setUrl(link);
    QRCode.toDataURL(link, { margin: 1, width: 640, color: { dark: "#0b1433", light: "#ffffff" } }).then(setQr);
    let stop = false;
    const tick = () =>
      getJSON<{ participants: Participant[] }>(`/api/events/${ev.code}`)
        .then((r) => !stop && setPeople(r.participants))
        .catch(() => {});
    tick();
    const t = setInterval(tick, 3000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [ev]);

  async function create() {
    setBusy(true);
    setError("");
    try {
      const e = await api<EventInfo & { storage: string }>("/api/events", { name, host, demoGuests });
      localStorage.setItem(HOST_KEY, e.code);
      setEv(e);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!ev)
    return (
      <div className="mx-auto max-w-2xl">
        <PageHead title="Host an event" lede="Create your event and show the QR code. Guests scan it, choose what to share, and see who they should meet." />
        <div className="card flex flex-col gap-4">
          <div>
            <label className="label" htmlFor="ename">
              Event name
            </label>
            <input id="ename" className="field" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="host">
              Host (optional)
            </label>
            <input id="host" className="field" value={host} onChange={(e) => setHost(e.target.value)} placeholder="e.g. Dan" />
          </div>
          <label className="flex items-center gap-3 font-bold">
            <input type="checkbox" className="h-6 w-6 accent-teal" checked={demoGuests} onChange={(e) => setDemoGuests(e.target.checked)} />
            Add 10 made-up demo guests (marked &quot;demo&quot;)
          </label>
          <button className="btn-main text-lg" onClick={create} disabled={busy || name.trim().length < 2}>
            Create event and show QR
          </button>
          <p className="text-sm text-mute">Guests&apos; cards are deleted automatically 24 hours after the event is created.</p>
        </div>
        {error && <ErrorBox error={error} onRetry={create} />}
      </div>
    );

  const real = people.filter((p) => !p.demo);
  const local = typeof window !== "undefined" && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);

  return (
    <div>
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="card grid place-items-center bg-white p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr && <img src={qr} alt={`QR code to join ${ev.name}`} className="w-full max-w-[520px]" />}
        </div>
        <div>
          <p className="text-lg font-bold text-teal">Scan to join</p>
          <h1 className="text-5xl font-extrabold leading-tight">{ev.name}</h1>
          <p className="mt-4 text-mute">Or open the link and type the code:</p>
          <p className="mt-1 font-mono text-6xl font-extrabold tracking-[0.2em] text-yel">{ev.code}</p>
          <p className="mt-2 flex flex-wrap items-center gap-2 break-all text-sm text-mute">
            {url} <CopyButton text={url} label="Copy link" />
          </p>
          {local && (
            <p className="mt-3 rounded-xl border border-yel p-3 text-sm">
              Phones can&apos;t open <b>localhost</b>. Deploy the app, or open it on this laptop via its Wi-Fi IP address (e.g. http://192.168.x.x:3000) and create the event there.
            </p>
          )}
          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-6xl font-extrabold">{real.length}</span>
            <span className="text-xl text-mute">
              {real.length === 1 ? "guest has" : "guests have"} joined{people.length > real.length ? ` (+${people.length - real.length} demo)` : ""}
            </span>
          </div>
          <p className="mt-2 flex flex-wrap gap-2" aria-live="polite">
            {real.slice(-12).map((p) => (
              <span key={p.id} className="rounded-full bg-teal px-3 py-1 text-sm font-bold text-bg">
                {p.firstName}
              </span>
            ))}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/e/${ev.code}`} className="btn-main">
              Join it myself
            </Link>
            <button
              className="btn-ghost"
              onClick={() => {
                localStorage.removeItem(HOST_KEY);
                setEv(null);
                setPeople([]);
              }}
            >
              New event
            </button>
          </div>
          {ev && "storage" in ev && ev.storage === "memory" && (
            <p className="mt-4 text-sm text-mute">Storage: in memory on this server (lost on restart). Set SUPABASE_URL for a shared database.</p>
          )}
        </div>
      </div>
    </div>
  );
}
