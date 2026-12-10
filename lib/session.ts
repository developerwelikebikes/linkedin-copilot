"use client";
import type { CareerProfile, ShiftRadar, ProfileAudit } from "./types";

/** The session lives only in this browser (localStorage). Nothing is stored on a server. */
const K = { profile: "lc-profile", radar: "lc-radar", audit: "lc-audit", lang: "lc-lang" } as const;

function load<T>(key: string): T | null {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
function save(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* private mode */
  }
}

export const saveProfile = (p: CareerProfile) => {
  save(K.profile, p);
  localStorage.removeItem(K.radar);
};
export const loadProfile = () => load<CareerProfile>(K.profile);
export const saveRadar = (r: ShiftRadar) => save(K.radar, r);
export const loadRadar = () => load<ShiftRadar>(K.radar);
export const saveAudit = (a: ProfileAudit) => save(K.audit, a);
export const loadAudit = () => load<ProfileAudit>(K.audit);
export const saveLang = (l: string) => save(K.lang, l);
export const loadLang = () => load<string>(K.lang) ?? "en-US";
export const clearSession = () => Object.values(K).forEach((k) => localStorage.removeItem(k));

/** POST JSON to one of our API routes and return the parsed body, or throw a readable error. */
export async function api<T>(url: string, body: unknown): Promise<T & { source?: string }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({ error: "The server sent an unreadable answer." }));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json;
}

/** Event mode: which participant I am at each event (my card itself lives on the server only while the event runs). */
export const saveEventMe = (code: string, id: string) => save(`lc-event-${code}`, id);
export const loadEventMe = (code: string) => load<string>(`lc-event-${code}`);
export const forgetEventMe = (code: string) => localStorage.removeItem(`lc-event-${code}`);

/** GET helper with readable errors. */
export async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}
