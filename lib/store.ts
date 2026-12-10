import { randomBytes, randomUUID } from "node:crypto";
import type { EventInfo, Intention, Participant } from "./types";
import seed from "@/data/seed/event.json";

/**
 * Event storage. Two backends:
 * - Supabase (when SUPABASE_URL and SUPABASE_SERVICE_KEY are set): works on Vercel, all phones see the same event.
 *   Tables: supabase/schema.sql. The service key stays on the server, never in the browser or the repo.
 * - In memory (default): fine for local dev and a laptop on a hotspot. Lost on restart.
 * Events expire 24 h after creation; expired data is never returned.
 */

const TTL_MS = 24 * 60 * 60 * 1000;
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L

export const newCode = () =>
  Array.from(randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join("");

const alive = (e: { expiresAt: string }) => new Date(e.expiresAt).getTime() > Date.now();

/* ---------- in memory ---------- */

type Mem = { events: Map<string, EventInfo>; people: Map<string, Participant[]> };
const g = globalThis as unknown as { __lcStore?: Mem };
const mem: Mem = (g.__lcStore ??= { events: new Map(), people: new Map() });

/* ---------- Supabase (PostgREST over fetch, no extra package) ---------- */

const SB_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
const useSupabase = !!(SB_URL && SB_KEY);

async function sb<T>(pathAndQuery: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${SB_URL}/rest/v1/${pathAndQuery}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: SB_KEY!,
      Authorization: `Bearer ${SB_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
      ...init.headers,
    },
  });
  if (!res.ok) throw new Error(`Event storage error (${res.status}). Check SUPABASE_URL and the tables.`);
  return (res.status === 204 || res.status === 201 ? null : await res.json()) as T;
}

/* ---------- public API ---------- */

export async function createEvent(name: string, host: string, withDemoGuests: boolean): Promise<EventInfo> {
  const now = Date.now();
  const ev: EventInfo = {
    code: newCode(),
    name,
    host,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + TTL_MS).toISOString(),
  };
  if (useSupabase) {
    await sb("events", {
      method: "POST",
      body: JSON.stringify({ code: ev.code, name, host, created_at: ev.createdAt, expires_at: ev.expiresAt }),
    });
  } else {
    mem.events.set(ev.code, ev);
    mem.people.set(ev.code, []);
  }
  if (withDemoGuests) {
    for (const s of seed.participants) await addParticipant(ev.code, { ...s, intention: s.intention as Intention, demo: true });
  }
  return ev;
}

export async function getEvent(code: string): Promise<EventInfo | null> {
  if (useSupabase) {
    const rows = await sb<{ code: string; name: string; host: string; created_at: string; expires_at: string }[]>(
      `events?code=eq.${encodeURIComponent(code)}&select=*`,
    );
    const r = rows[0];
    const ev = r && { code: r.code, name: r.name, host: r.host, createdAt: r.created_at, expiresAt: r.expires_at };
    return ev && alive(ev) ? ev : null;
  }
  const ev = mem.events.get(code);
  return ev && alive(ev) ? ev : null;
}

export async function addParticipant(
  code: string,
  card: Omit<Participant, "id" | "eventCode" | "consentAt">,
): Promise<Participant> {
  const p: Participant = { ...card, id: randomUUID(), eventCode: code, consentAt: new Date().toISOString() };
  if (useSupabase) {
    await sb("participants", { method: "POST", body: JSON.stringify({ id: p.id, event_code: code, card: p }) });
  } else {
    mem.people.get(code)?.push(p);
  }
  return p;
}

export async function listParticipants(code: string): Promise<Participant[]> {
  if (useSupabase) {
    const rows = await sb<{ card: Participant }[]>(
      `participants?event_code=eq.${encodeURIComponent(code)}&select=card&order=created_at.asc`,
    );
    return rows.map((r) => r.card);
  }
  return mem.people.get(code) ?? [];
}

/** A guest can take their card back at any time. */
export async function removeParticipant(code: string, id: string) {
  if (useSupabase) {
    await sb(`participants?event_code=eq.${encodeURIComponent(code)}&id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  } else {
    mem.people.set(code, (mem.people.get(code) ?? []).filter((p) => p.id !== id));
  }
}

export const storageKind = () => (useSupabase ? "supabase" : "memory");
