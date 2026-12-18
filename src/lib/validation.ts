import { z } from "zod";
import {
  SERVICE_CATALOG,
  CONTACT_CHANNELS,
  MESSAGE_TYPES,
  OUTREACH_STATUSES,
} from "./constants";

const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => {
    if (!val) return null;
    return val;
  })
  .refine(
    (val) => {
      if (!val) return true;
      const candidate = /^https?:\/\//i.test(val) ? val : `https://${val}`;
      try {
        const parsed = new URL(candidate);
        return parsed.hostname.includes(".");
      } catch {
        return false;
      }
    },
    { message: "Please enter a valid URL (e.g. https://example.in)" }
  );

const optionalDateSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => {
    if (!val) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? "INVALID" : d;
  })
  .refine((val) => val !== "INVALID", { message: "Invalid date format" })
  .transform((val) => (val === "INVALID" ? null : val));

export const prospectCreateSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required").max(150),
  website: optionalUrlSchema,
  industry: z.string().trim().min(2, "Industry is required").max(80),
  city: z.string().trim().min(2, "City is required").max(80),
  contactName: z.string().trim().min(2, "Contact name is required").max(120),
  role: z.string().trim().min(2, "Role is required").max(120),
  linkedinUrl: optionalUrlSchema,
  businessObservation: z.string().trim().max(2000).optional().default(""),
  identifiedProblem: z.string().trim().max(1000).optional().default(""),
  suggestedService: z
    .string()
    .trim()
    .max(120)
    .optional()
    .default("")
    .refine(
      (val) => !val || (SERVICE_CATALOG as readonly string[]).includes(val),
      { message: "Suggested service must be one of the supported services" }
    ),
  analysisReasoning: z.string().trim().max(2000).optional().default(""),
  isHypothesis: z.boolean().optional().default(true),
  contactChannel: z.enum(CONTACT_CHANNELS).optional().default("LinkedIn"),
  status: z.enum(OUTREACH_STATUSES).optional().default("New"),
  lastContactDate: optionalDateSchema,
  nextFollowUpDate: optionalDateSchema,
  nextActionNote: z.string().trim().max(500).optional().default(""),
  isFictional: z.boolean().optional().default(false),
});

export const prospectUpdateSchema = prospectCreateSchema.partial();

export const messageSaveSchema = z.object({
  type: z.enum(MESSAGE_TYPES),
  subject: z.string().trim().max(200).optional().nullable(),
  content: z.string().trim().min(1, "Message content cannot be empty").max(3000),
  generatedBy: z.enum(["mock", "ai", "manual"]).optional().default("manual"),
  status: z.enum(["draft", "copied", "sent_manually"]).optional().default("draft"),
  updateProspectOnSend: z.boolean().optional().default(false),
  nextFollowUpDays: z.number().int().min(1).max(60).optional().default(3),
});

export const messagePatchSchema = z.object({
  content: z.string().trim().min(1).max(3000).optional(),
  status: z.enum(["draft", "copied", "sent_manually"]).optional(),
  subject: z.string().trim().max(200).optional().nullable(),
  updateProspectOnSend: z.boolean().optional().default(false),
  nextFollowUpDays: z.number().int().min(1).max(60).optional().default(3),
});

export const generateMessageRequestSchema = z.object({
  prospectId: z.string().min(1),
  type: z.enum(MESSAGE_TYPES),
  tone: z.enum(["consultative", "warm", "direct"]).optional().default("consultative"),
});

export const analyzeRequestSchema = z.object({
  prospectId: z.string().optional(),
  companyName: z.string().trim().min(1),
  industry: z.string().trim().optional().default("General"),
  role: z.string().trim().optional().default("Decision Maker"),
  city: z.string().trim().optional().default(""),
  businessObservation: z.string().trim().min(10, "Please enter a brief business observation (at least 10 characters)."),
  applyToProspect: z.boolean().optional().default(false),
});

export const followUpActionSchema = z.object({
  action: z.enum(["mark_replied", "log_follow_up", "reschedule"]),
  note: z.string().trim().max(500).optional().default(""),
  nextFollowUpDate: optionalDateSchema,
  status: z.enum(OUTREACH_STATUSES).optional(),
});
