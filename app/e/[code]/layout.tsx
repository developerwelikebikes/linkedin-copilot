import { Suspense } from "react";

/** The event code is only known at request time, so the event pages stream in behind this boundary. */
export default function EventLayout({ children }: LayoutProps<"/e/[code]">) {
  return <Suspense fallback={<p className="text-mute">Opening the event...</p>}>{children}</Suspense>;
}
