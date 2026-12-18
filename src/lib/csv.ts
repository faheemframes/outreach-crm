import Papa from "papaparse";
import { prospectCreateSchema } from "./validation";
import { toDateInputValue } from "./utils";
import type { Prospect } from "@prisma/client";

export const CSV_HEADERS = [
  "companyName",
  "website",
  "industry",
  "city",
  "contactName",
  "role",
  "linkedinUrl",
  "businessObservation",
  "identifiedProblem",
  "suggestedService",
  "contactChannel",
  "status",
  "lastContactDate",
  "nextFollowUpDate",
  "nextActionNote",
] as const;

const HEADER_ALIASES: Record<string, (typeof CSV_HEADERS)[number]> = {
  companyname: "companyName",
  company_name: "companyName",
  company: "companyName",
  "company name": "companyName",
  website: "website",
  url: "website",
  industry: "industry",
  sector: "industry",
  city: "city",
  location: "city",
  contactname: "contactName",
  contact_name: "contactName",
  contact: "contactName",
  "contact name": "contactName",
  role: "role",
  title: "role",
  designation: "role",
  linkedinurl: "linkedinUrl",
  linkedin_url: "linkedinUrl",
  linkedin: "linkedinUrl",
  "linkedin profile url": "linkedinUrl",
  businessobservation: "businessObservation",
  business_observation: "businessObservation",
  observation: "businessObservation",
  "business observation": "businessObservation",
  identifiedproblem: "identifiedProblem",
  identified_problem: "identifiedProblem",
  problem: "identifiedProblem",
  "identified problem": "identifiedProblem",
  suggestedservice: "suggestedService",
  suggested_service: "suggestedService",
  service: "suggestedService",
  "suggested service": "suggestedService",
  contactchannel: "contactChannel",
  contact_channel: "contactChannel",
  channel: "contactChannel",
  "contact channel": "contactChannel",
  status: "status",
  outreachstatus: "status",
  outreach_status: "status",
  "outreach status": "status",
  lastcontactdate: "lastContactDate",
  last_contact_date: "lastContactDate",
  "last contact date": "lastContactDate",
  nextfollowupdate: "nextFollowUpDate",
  next_follow_up_date: "nextFollowUpDate",
  "next follow-up date": "nextFollowUpDate",
  nextactionnote: "nextActionNote",
  next_action_note: "nextActionNote",
  "next action": "nextActionNote",
};

export interface ValidatedCsvRow {
  rowNumber: number;
  data: ReturnType<typeof prospectCreateSchema.parse>;
}

export interface CsvRowError {
  rowNumber: number;
  companyName: string;
  errors: string[];
}

export interface CsvParseResult {
  validRows: ValidatedCsvRow[];
  errorRows: CsvRowError[];
  totalRows: number;
}

export function normalizeHeader(header: string): string {
  const clean = header.trim().replace(/^\uFEFF/, "").toLowerCase();
  return HEADER_ALIASES[clean] ?? header.trim();
}

export function parseAndValidateProspectCsv(csvText: string): CsvParseResult {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: normalizeHeader,
  });

  const validRows: ValidatedCsvRow[] = [];
  const errorRows: CsvRowError[] = [];

  parsed.data.forEach((rawRow, idx) => {
    const rowNumber = idx + 2; // 1-indexed + header row
    const candidate = {
      companyName: rawRow.companyName ?? "",
      website: rawRow.website ?? "",
      industry: rawRow.industry ?? "",
      city: rawRow.city ?? "",
      contactName: rawRow.contactName ?? "",
      role: rawRow.role ?? "",
      linkedinUrl: rawRow.linkedinUrl ?? "",
      businessObservation: rawRow.businessObservation ?? "",
      identifiedProblem: rawRow.identifiedProblem ?? "",
      suggestedService: rawRow.suggestedService ?? "",
      contactChannel: rawRow.contactChannel?.trim() || "LinkedIn",
      status: rawRow.status?.trim() || "New",
      lastContactDate: rawRow.lastContactDate ?? "",
      nextFollowUpDate: rawRow.nextFollowUpDate ?? "",
      nextActionNote: rawRow.nextActionNote ?? "",
      isFictional: false,
      isHypothesis: true,
    };

    const result = prospectCreateSchema.safeParse(candidate);
    if (result.success) {
      validRows.push({ rowNumber, data: result.data });
    } else {
      errorRows.push({
        rowNumber,
        companyName: candidate.companyName || "(missing company)",
        errors: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
      });
    }
  });

  return {
    validRows,
    errorRows,
    totalRows: parsed.data.length,
  };
}

export function exportProspectsToCsv(prospects: Prospect[]): string {
  const rows = prospects.map((p) => ({
    companyName: p.companyName,
    website: p.website ?? "",
    industry: p.industry,
    city: p.city,
    contactName: p.contactName,
    role: p.role,
    linkedinUrl: p.linkedinUrl ?? "",
    businessObservation: p.businessObservation ?? "",
    identifiedProblem: p.identifiedProblem ?? "",
    suggestedService: p.suggestedService ?? "",
    contactChannel: p.contactChannel,
    status: p.status,
    lastContactDate: toDateInputValue(p.lastContactDate),
    nextFollowUpDate: toDateInputValue(p.nextFollowUpDate),
    nextActionNote: p.nextActionNote ?? "",
    isFictional: p.isFictional ? "true" : "false",
  }));

  return Papa.unparse(rows, {
    columns: [...CSV_HEADERS, "isFictional"],
    newline: "\r\n",
  });
}
