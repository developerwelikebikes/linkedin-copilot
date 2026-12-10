import { z } from "zod";

/** The contract every screen and API route shares. Agreed at 09:50. */

export const Intention = z.enum(["job", "hiring", "partners", "learning"]);
export type Intention = z.infer<typeof Intention>;
export const INTENTION_LABEL: Record<Intention, string> = {
  job: "Looking for a job",
  hiring: "Hiring",
  partners: "Looking for partners or clients",
  learning: "Learning & sharing",
};

export const CareerProfile = z.object({
  name: z.string().describe("First name, or empty if unknown"),
  currentRole: z.string(),
  years: z.number().describe("Years of experience, 0 if unknown"),
  tasks: z.array(z.string()).describe("Concrete tasks the person does in a normal week"),
  skills: z.array(z.string()),
  languages: z.array(z.string()),
  targetRole: z.string().describe("Role they want next, or empty if unknown"),
  interests: z.array(z.string()).describe("Professional topics they care about, e.g. AI in finance, sustainability"),
  lookingFor: z.array(z.string()).describe("What they want from events and new contacts: skills, people, jobs, advice"),
  offers: z.array(z.string()).describe("What they can offer others: expertise, help, contacts"),
  intention: Intention.describe("Main reason they network: job = looking for a job, hiring = looking for people, partners = clients or partners, learning = learning and sharing"),
});
export type CareerProfile = z.infer<typeof CareerProfile>;

export const InterviewTurn = z.object({
  reply: z.string().describe("What the coach says next, 1-2 short spoken sentences"),
  done: z.boolean(),
  profile: CareerProfile.nullable().describe("Filled only when done is true"),
});
export type InterviewTurn = z.infer<typeof InterviewTurn>;

export const Verdict = z.enum(["automate", "assist", "human"]);
export type Verdict = z.infer<typeof Verdict>;

export const ShiftRadar = z.object({
  summary: z.string().describe("One honest, encouraging sentence"),
  tasks: z.array(z.object({ task: z.string(), verdict: Verdict, why: z.string() })),
  skillsToBuild: z.array(z.object({ skill: z.string(), firstStep: z.string() })),
  suggestedRole: z.string(),
});
export type ShiftRadar = z.infer<typeof ShiftRadar>;

export const Keywords = z.object({
  keywords: z.array(z.string()).describe("Most important recruiter search terms, most important first"),
});

export const ProfileRewrite = z.object({
  headline: z.string(),
  about: z.string(),
  skills: z.array(z.string()),
  bullets: z.array(z.string()),
});
export type ProfileRewrite = z.infer<typeof ProfileRewrite>;

export type ProfileAudit = ProfileRewrite & {
  keywords: string[];
  missingKeywords: string[];
  stillMissing: string[];
  score: number;
  newScore: number;
};

export const PostVersion = z.object({
  format: z.enum(["story", "list", "lesson"]),
  hook: z.string(),
  body: z.string(),
  cta: z.string(),
  hashtags: z.array(z.string()),
  score: z.number().describe("Reach score 0-100"),
  scoreReason: z.string(),
});
export type PostVersion = z.infer<typeof PostVersion>;
export const Posts = z.object({ versions: z.array(PostVersion) });

export const Icebreaker = z.object({
  personName: z.string(),
  headline: z.string(),
  commonGround: z.array(z.string()),
  starters: z.array(z.string()).describe("Exactly 3 icebreakers"),
  connectionNote: z.string().describe("Under 300 characters"),
});
export type Icebreaker = z.infer<typeof Icebreaker>;

/* ---------- example objects: fake data for the UI and the no-key mode ---------- */

export const exampleProfile: CareerProfile = {
  name: "Alex",
  currentRole: "Accounts payable clerk",
  years: 6,
  tasks: ["Enter supplier invoices into DATEV", "Match invoices to purchase orders", "Answer supplier emails about payments", "Prepare the monthly payment run", "Explain unusual costs to the CFO"],
  skills: ["DATEV", "Excel", "Accounts payable", "Supplier communication"],
  languages: ["German", "English", "Spanish"],
  targetRole: "Finance process automation specialist",
  interests: ["AI in finance", "Process automation", "Low-code tools"],
  lookingFor: ["Power Automate", "Mentor in finance automation", "Junior automation roles"],
  offers: ["DATEV", "Accounts payable know-how", "Spanish"],
  intention: "job",
};

export const exampleRadar: ShiftRadar = {
  summary: "About half of your week can be handed to AI, and the half that stays is the part companies pay more for.",
  tasks: [
    { task: "Enter supplier invoices", verdict: "automate", why: "Invoice capture tools already read and book standard invoices." },
    { task: "Match invoices to purchase orders", verdict: "automate", why: "Rule-based matching plus AI handles most cases." },
    { task: "Answer supplier emails", verdict: "assist", why: "AI drafts replies; you check tone and exceptions." },
    { task: "Prepare the payment run", verdict: "assist", why: "AI flags risks, you approve." },
    { task: "Explain unusual costs to the CFO", verdict: "human", why: "Needs judgement, context and trust." },
  ],
  skillsToBuild: [
    { skill: "Process automation (Power Automate)", firstStep: "Automate one invoice-approval email this week with a free template." },
    { skill: "Data analysis in Excel / Power BI", firstStep: "Build one chart of late payments by supplier." },
    { skill: "Prompting for finance", firstStep: "Use Claude to draft 5 supplier replies and compare with yours." },
  ],
  suggestedRole: "Finance process automation specialist",
};

export const exampleAudit: ProfileAudit = {
  keywords: ["process automation", "Power Automate", "DATEV", "SAP", "accounts payable", "Excel", "Power BI", "ERP", "process improvement", "stakeholder management"],
  missingKeywords: ["process automation", "Power Automate", "SAP", "Power BI", "ERP", "process improvement"],
  stillMissing: ["SAP"],
  score: 38,
  newScore: 84,
  headline: "Accounts payable specialist moving into finance process automation | DATEV, Excel, Power Automate | 6 years cutting invoice cycle times",
  about: "For 6 years I have kept supplier payments on time. Now I automate the repetitive parts so finance teams can focus on decisions...",
  skills: ["Accounts payable", "Process automation", "Power Automate", "DATEV", "Excel", "Power BI", "ERP systems", "Process improvement"],
  bullets: ["Processed 1,200+ invoices per month in DATEV with 99% accuracy", "Cut payment-run preparation from 2 days to 1 with Excel templates"],
};

export const examplePosts: PostVersion[] = [
  { format: "story", hook: "Six years ago I typed my first invoice into DATEV.", body: "Last week a tool did 80% of that job in seconds.\n\nI wasn't scared. I was curious.\n\nSo I asked: what is left for me?", cta: "Which part of your job would you hand to AI first?", hashtags: ["#Finance", "#AI", "#CareerChange"], score: 78, scoreReason: "Strong personal hook; add one concrete number in the body." },
  { format: "list", hook: "3 things AI can't do in accounts payable (yet):", body: "1. Call a supplier who is about to go bankrupt\n2. Explain a strange cost to the CFO\n3. Spot the invoice that feels wrong", cta: "What would you add?", hashtags: ["#AccountsPayable", "#AI"], score: 71, scoreReason: "Good list format; the hook could promise a clearer benefit." },
  { format: "lesson", hook: "The best career advice I got this year came from a radar chart.", body: "It showed me which of my tasks AI will automate, and which ones make me more valuable.", cta: "Would you want to see yours?", hashtags: ["#FutureOfWork", "#Upskilling"], score: 66, scoreReason: "Curious hook; body needs one specific example." },
];

export const exampleIcebreaker: Icebreaker = {
  personName: "Sam",
  headline: "Product manager, fintech",
  commonGround: ["Both work on finance processes", "Both speak Spanish"],
  starters: [
    "Which part of payments do you think fintech will make invisible first?",
    "Your post on onboarding funnels: what surprised you most?",
    "What does a great finance user look like from a product side?",
  ],
  connectionNote: "Hi Sam, great talking at the Claude Impact Lab about finance automation. I'd love to stay in touch and hear how your onboarding experiments go!",
};

/* ---------- event mode ---------- */

const phrase = z.string().trim().min(1).max(60);
const phrases = z.array(phrase).max(12);

export type EventInfo = { code: string; name: string; host: string; createdAt: string; expiresAt: string };

/** What a guest chooses to show at an event. Nothing else is stored. */
export const ParticipantInput = z.object({
  firstName: z.string().trim().min(1).max(40),
  headline: z.string().trim().max(120).default(""),
  skills: phrases.default([]),
  interests: phrases.default([]),
  lookingFor: phrases.default([]),
  offers: phrases.default([]),
  languages: phrases.default([]),
  city: z.string().trim().max(40).default(""),
  company: z.string().trim().max(60).default(""),
  intention: Intention.default("learning"),
  linkedinUrl: z
    .string()
    .trim()
    .max(200)
    .refine((u) => u === "" || /^https:\/\/(www\.)?linkedin\.com\/in\/[^/?#\s]+\/?$/.test(u), "Use your LinkedIn profile link, like https://www.linkedin.com/in/your-name")
    .default(""),
  consent: z.literal(true, { error: "Please tick that people at this event may see your card." }),
});
export type ParticipantInput = z.input<typeof ParticipantInput>;
export type Participant = Omit<z.output<typeof ParticipantInput>, "consent"> & {
  id: string;
  eventCode: string;
  consentAt: string;
  demo?: boolean;
};

export type Reason = "goals" | "skills" | "interests" | "common";

/** What Claude writes for one of my top matches. */
export const MatchNotes = z.object({
  notes: z.array(
    z.object({
      id: z.string().describe("The participant id, copied exactly"),
      summary: z.string().describe("One line: who they are, from their card only (role, company, focus). Not what they like."),
      why: z.string().describe("One sentence: why these two should meet, concrete"),
      starters: z.array(z.string()).describe("Exactly 3 icebreakers"),
      note: z.string().describe("LinkedIn connection note under 300 characters"),
    }),
  ),
});
export type MatchNote = z.infer<typeof MatchNotes>["notes"][number];
