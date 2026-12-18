export const OUTREACH_STATUSES = [
  "New",
  "Researched",
  "Ready to Contact",
  "Contacted",
  "Replied",
  "Qualified",
  "Meeting Booked",
  "Proposal",
  "Won",
  "Lost",
] as const;

export type OutreachStatus = (typeof OUTREACH_STATUSES)[number];

export const SERVICE_CATALOG = [
  "Website & App Development",
  "Workflow Agent Automation",
  "Social Media Content Automation",
  "LinkedIn Automation & Outreach",
  "AI Chatbots",
  "Cold Call AI Agent",
  "Payment Follow-Up Agent",
] as const;

export type ServiceOption = (typeof SERVICE_CATALOG)[number];

export const CONTACT_CHANNELS = [
  "LinkedIn",
  "Email",
  "Cold Call",
  "WhatsApp",
  "Referral",
] as const;

export type ContactChannel = (typeof CONTACT_CHANNELS)[number];

export const INDUSTRIES = [
  "Clinics",
  "Education",
  "Real Estate",
  "D2C",
  "Professional Services",
  "SaaS & IT",
  "Hospitality",
  "Manufacturing",
  "Other",
] as const;

export const MESSAGE_TYPES = [
  "connection_note",
  "first_message",
  "follow_up",
] as const;

export type MessageType = (typeof MESSAGE_TYPES)[number];

export const MESSAGE_TYPE_LABELS: Record<MessageType, string> = {
  connection_note: "LinkedIn Connection Note",
  first_message: "First Message",
  follow_up: "Follow-Up Message",
};

export const STATUS_COLORS: Record<
  OutreachStatus,
  { badge: string; dot: string; columnBorder: string }
> = {
  New: {
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "bg-slate-400",
    columnBorder: "border-t-slate-400",
  },
  Researched: {
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    dot: "bg-sky-500",
    columnBorder: "border-t-sky-500",
  },
  "Ready to Contact": {
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dot: "bg-indigo-500",
    columnBorder: "border-t-indigo-500",
  },
  Contacted: {
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
    columnBorder: "border-t-blue-500",
  },
  Replied: {
    badge: "bg-violet-50 text-violet-700 border-violet-200",
    dot: "bg-violet-500",
    columnBorder: "border-t-violet-500",
  },
  Qualified: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    columnBorder: "border-t-amber-500",
  },
  "Meeting Booked": {
    badge: "bg-cyan-50 text-cyan-800 border-cyan-200",
    dot: "bg-cyan-500",
    columnBorder: "border-t-cyan-500",
  },
  Proposal: {
    badge: "bg-orange-50 text-orange-800 border-orange-200",
    dot: "bg-orange-500",
    columnBorder: "border-t-orange-500",
  },
  Won: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
    columnBorder: "border-t-emerald-500",
  },
  Lost: {
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
    columnBorder: "border-t-rose-500",
  },
};

export const LINKEDIN_CONNECTION_NOTE_MAX_CHARS = 300;
