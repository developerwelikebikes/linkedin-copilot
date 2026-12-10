"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PageHead, ErrorBox, Loading, SourceNote } from "@/components/ui";
import { api, loadLang, saveLang, saveProfile } from "@/lib/session";
import type { CareerProfile, InterviewTurn } from "@/lib/types";

type Msg = { role: "coach" | "me"; text: string };

const LANGS = [
  { code: "en-US", label: "English", hello: "Hi! I'm your career coach. Tell me about your job: what do you do in a normal week?" },
  { code: "de-DE", label: "Deutsch", hello: "Hallo! Ich bin dein Karriere-Coach. Erzähl mir von deinem Job: Was machst du in einer normalen Woche?" },
  { code: "es-ES", label: "Español", hello: "¡Hola! Soy tu coach de carrera. Cuéntame de tu trabajo: ¿qué haces en una semana normal?" },
];

const EXAMPLE_ANSWERS = [
  "I work in accounts payable at a mid-size company in Munich. I enter supplier invoices into DATEV, match them to purchase orders and prepare the monthly payment run.",
  "Mostly DATEV and Excel, plus a lot of email with suppliers. I also explain unusual costs to our CFO.",
  "I'd like to move into automating finance processes, so less typing and more improving how things work.",
];

// Minimal typing for the browser speech API (not in the TS DOM lib).
type Rec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

export default function TalkPage() {
  const [lang, setLang] = useState("en-US");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState<CareerProfile | null>(null);
  const [speak, setSpeak] = useState(true);
  const [canListen, setCanListen] = useState(false);
  const [source, setSource] = useState<string>();
  const recRef = useRef<Rec | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const hello = (code: string) => LANGS.find((l) => l.code === code)?.hello ?? LANGS[0].hello;

  useEffect(() => {
    const l = loadLang();
    setLang(l);
    setMsgs([{ role: "coach", text: hello(l) }]);
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    setCanListen(!!(W.SpeechRecognition || W.webkitSpeechRecognition));
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  function say(text: string) {
    if (!speak || typeof speechSynthesis === "undefined") return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith(lang.slice(0, 2)));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    const next: Msg[] = [...msgs, { role: "me", text: t }];
    setMsgs(next);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const turn = await api<InterviewTurn>("/api/interview", { messages: next, language: lang });
      setSource(turn.source);
      setMsgs([...next, { role: "coach", text: turn.reply }]);
      say(turn.reply);
      if (turn.done && turn.profile) {
        saveProfile(turn.profile);
        setProfile(turn.profile);
      }
    } catch (e) {
      setError((e as Error).message);
      setMsgs(msgs);
      setDraft(t);
    } finally {
      setBusy(false);
    }
  }

  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) return;
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    const rec = new Ctor();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = "";
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      finalText = text;
      setDraft(text);
    };
    rec.onerror = (e) => setError(e.error === "not-allowed" ? "Allow the microphone in the browser, or type instead." : `Microphone: ${e.error}`);
    rec.onend = () => {
      setListening(false);
      if (finalText) send(finalText);
    };
    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  function changeLang(code: string) {
    setLang(code);
    saveLang(code);
    if (msgs.length <= 1) setMsgs([{ role: "coach", text: hello(code) }]);
  }

  const myTurns = msgs.filter((m) => m.role === "me").length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHead step={1} title="Talk to your coach" lede="Press the mic and talk like you would to a friend. One minute is enough." />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-bold text-mute">
          Language
          <select className="field w-auto py-2" value={lang} onChange={(e) => changeLang(e.target.value)}>
            {LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm font-bold text-mute">
          <input type="checkbox" checked={speak} onChange={(e) => setSpeak(e.target.checked)} className="h-5 w-5 accent-teal" />
          Coach speaks out loud
        </label>
        {!profile && myTurns < EXAMPLE_ANSWERS.length && (
          <button className="btn-ghost ml-auto min-h-9 text-sm" onClick={() => send(EXAMPLE_ANSWERS[myTurns])} disabled={busy}>
            Try an example answer
          </button>
        )}
      </div>

      <div className="card flex min-h-[320px] flex-col gap-3" aria-live="polite">
        {msgs.map((m, i) => (
          <p
            key={i}
            className={`max-w-[85%] rounded-2xl px-4 py-3 text-lg ${m.role === "coach" ? "self-start bg-edge" : "self-end bg-teal text-bg"}`}
          >
            {m.text}
          </p>
        ))}
        {busy && <Loading text="Your coach is thinking..." />}
        <div ref={endRef} />
      </div>
      <SourceNote source={source} />
      {error && <ErrorBox error={error} />}

      {!profile && (
        <div className="mt-6 flex flex-col items-center gap-4">
          {canListen && (
            <button
              onClick={toggleMic}
              disabled={busy}
              aria-pressed={listening}
              aria-label={listening ? "Stop recording" : "Start talking"}
              className={`grid h-28 w-28 place-items-center rounded-full text-5xl transition ${listening ? "animate-pulse bg-red" : "bg-teal hover:scale-105"} disabled:opacity-50`}
            >
              {listening ? "■" : "🎙"}
            </button>
          )}
          <form
            className="flex w-full gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
          >
            <input
              className="field"
              placeholder={canListen ? "...or type here" : "Type your answer (use Chrome for voice)"}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Your answer"
            />
            <button className="btn-main" disabled={busy || !draft.trim()}>
              Send
            </button>
          </form>
        </div>
      )}

      {profile && (
        <section className="card mt-6 border-teal">
          <h2 className="text-2xl font-extrabold">Your career profile</h2>
          <p className="mt-1 text-mute">
            {profile.currentRole}
            {profile.years ? ` · ${profile.years} years` : ""}
            {profile.targetRole ? ` · wants: ${profile.targetRole}` : ""}
          </p>
          <ul className="mt-3 list-disc pl-5">
            {profile.tasks.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="mt-3 flex flex-wrap gap-2">
            {[...profile.skills, ...profile.languages].map((s) => (
              <span key={s} className="rounded-full bg-edge px-3 py-1 text-sm">
                {s}
              </span>
            ))}
          </p>
          <Link href="/radar" className="btn-main mt-5 text-lg">
            See my Shift Radar →
          </Link>
        </section>
      )}
    </div>
  );
}
