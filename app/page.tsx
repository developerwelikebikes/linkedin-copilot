import Link from "next/link";

const STEPS = [
  { n: 1, href: "/talk", t: "Talk", d: "Press the mic and describe your job in any language. Claude asks 2-3 questions back." },
  { n: 2, href: "/radar", t: "Shift Radar", d: "Which tasks AI will automate, assist or leave to you, and 3 skills to build next." },
  { n: 3, href: "/profile", t: "Profile Fix", d: "Your LinkedIn profile against real job ads: missing recruiter keywords and a score before and after." },
  { n: 4, href: "/post", t: "Post", d: "Your first post about the shift, in your voice, with a reach score. One click to LinkedIn." },
  { n: 5, href: "/icebreaker", t: "Icebreaker", d: "Met someone? A photo of their profile gives you 3 icebreakers and a connection note." },
];

export default function Home() {
  return (
    <div>
      <section className="py-6 sm:py-12">
        <p className="font-bold text-teal">A career coach you talk to</p>
        <h1 className="mt-2 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
          See how AI changes your job. Then show recruiters what you can do.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-mute">
          People fear AI will change their job, and don&apos;t know how to show recruiters the skills they already have. Talk for one minute and LinkedIn Copilot turns
          what you know into a plan, a stronger profile, a post and real connections.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/talk" className="btn-main px-8 text-lg">
            🎙 Start talking
          </Link>
          <Link href="/icebreaker" className="btn-ghost">
            Break the ice with someone
          </Link>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" aria-label="The 5 steps">
        {STEPS.map((s) => (
          <Link key={s.n} href={s.href} className="card flex flex-col gap-2 transition hover:-translate-y-0.5 hover:border-yel">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-yel font-extrabold text-bg">{s.n}</span>
            <h2 className="text-xl font-extrabold">{s.t}</h2>
            <p className="text-mute">{s.d}</p>
          </Link>
        ))}
      </section>
      <section className="card mt-8">
        <h2 className="text-xl font-extrabold">Privacy</h2>
        <p className="mt-1 text-mute">
          Nothing is stored on a server. Your conversation and results live only in this browser. Other people&apos;s profiles are used only with their OK and are never
          saved. We don&apos;t scrape LinkedIn: you bring your own profile and the job ads you care about.
        </p>
      </section>
    </div>
  );
}
