import test from "node:test";
import assert from "node:assert/strict";
import { calculateDashboardMetrics } from "../src/lib/metrics";
import { parseAndValidateProspectCsv, exportProspectsToCsv } from "../src/lib/csv";
import { runMockBusinessAnalysis, runMockMessageGeneration } from "../src/lib/ai";
import { SERVICE_CATALOG, LINKEDIN_CONNECTION_NOTE_MAX_CHARS } from "../src/lib/constants";
import { classifyFollowUp } from "../src/lib/utils";
import type { Prospect } from "@prisma/client";

test("calculateDashboardMetrics computes funnel counts and reply rate accurately", () => {
  const refDate = new Date("2026-12-19T00:00:00.000Z");
  const sample = [
    { id: "1", status: "New", industry: "Clinics", suggestedService: "AI Chatbots", nextFollowUpDate: "2026-12-22" },
    { id: "2", status: "Researched", industry: "Education", suggestedService: "Cold Call AI Agent", nextFollowUpDate: "2026-12-19" },
    { id: "3", status: "Contacted", industry: "Clinics", suggestedService: "AI Chatbots", nextFollowUpDate: "2026-12-17" },
    { id: "4", status: "Replied", industry: "D2C", suggestedService: "Workflow Agent Automation", nextFollowUpDate: "2026-12-20" },
    { id: "5", status: "Meeting Booked", industry: "Real Estate", suggestedService: "Website & App Development", nextFollowUpDate: null },
    { id: "6", status: "Won", industry: "D2C", suggestedService: "LinkedIn Automation & Outreach", nextFollowUpDate: null },
    { id: "7", status: "Lost", industry: "Clinics", suggestedService: "Payment Follow-Up Agent", nextFollowUpDate: "2026-12-10" },
  ];

  const metrics = calculateDashboardMetrics(sample, refDate);
  assert.equal(metrics.totalProspects, 7);
  assert.equal(metrics.researchedLeads, 6);
  assert.equal(metrics.contactedLeads, 5);
  assert.equal(metrics.replies, 3);
  assert.equal(metrics.qualifiedLeads, 2);
  assert.equal(metrics.callsBooked, 2);
  assert.equal(metrics.dealsWon, 1);
  assert.equal(metrics.overdueFollowUps, 1); // Lost row excluded
  assert.equal(metrics.dueTodayFollowUps, 1);
  assert.equal(metrics.replyRate, 60); // 3 / 5 * 100
});

test("parseAndValidateProspectCsv separates valid and invalid rows", () => {
  const csv = [
    "companyName,industry,city,contactName,role,suggestedService,status",
    "Lotus Care,Clinics,Bengaluru,Dr. Rao,Founder,AI Chatbots,Researched",
    ",Clinics,Pune,Missing Co,Director,AI Chatbots,New",
    "Bad Service Co,D2C,Mumbai,Amit Shah,CEO,Unknown Service,New",
  ].join("\n");

  const result = parseAndValidateProspectCsv(csv);
  assert.equal(result.totalRows, 3);
  assert.equal(result.validRows.length, 1);
  assert.equal(result.errorRows.length, 2);
  assert.equal(result.validRows[0].data.companyName, "Lotus Care");
});

test("exportProspectsToCsv escapes commas and quotes properly", () => {
  const fakeProspect: Prospect = {
    id: "p1",
    companyName: "Mehta, Rao & Co",
    website: "https://example.in",
    industry: "Professional Services",
    city: "Ahmedabad",
    contactName: "CA Nitin Mehta",
    role: "Senior Partner",
    linkedinUrl: null,
    businessObservation: 'Said "manual reminders take hours"',
    identifiedProblem: "Delayed retainers",
    suggestedService: "Payment Follow-Up Agent",
    analysisReasoning: "",
    isHypothesis: true,
    contactChannel: "Email",
    status: "New",
    lastContactDate: null,
    nextFollowUpDate: new Date("2026-12-25T00:00:00.000Z"),
    nextActionNote: "Draft email",
    isFictional: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const csv = exportProspectsToCsv([fakeProspect]);
  assert.ok(csv.includes('"Mehta, Rao & Co"'));
  assert.ok(csv.includes('""manual reminders take hours""'));
  assert.ok(csv.includes("2026-12-25"));
});

test("runMockBusinessAnalysis maps observations to supported services as hypotheses", () => {
  const paymentCase = runMockBusinessAnalysis({
    companyName: "Mehta CA",
    industry: "Professional Services",
    role: "Partner",
    businessObservation: "Team chases overdue GST invoices and monthly retainer payments manually.",
  });
  assert.equal(paymentCase.suggestedService, "Payment Follow-Up Agent");
  assert.equal(paymentCase.isHypothesis, true);
  assert.ok(SERVICE_CATALOG.includes(paymentCase.suggestedService));

  const callCase = runMockBusinessAnalysis({
    companyName: "BrightPath",
    industry: "Education",
    role: "MD",
    businessObservation: "Counsellors manually dial Instagram ad admission enquiry forms.",
  });
  assert.equal(callCase.suggestedService, "Cold Call AI Agent");
  assert.equal(callCase.isHypothesis, true);
});

test("runMockMessageGeneration enforces LinkedIn connection note character limit", () => {
  const note = runMockMessageGeneration({
    companyName: "A Very Long Multi-Location Dental & Implant Healthcare Clinic Group Private Limited",
    industry: "Clinics",
    city: "Bengaluru",
    contactName: "Dr. Subramanian Krishnan",
    role: "Founder & Clinical Director",
    businessObservation: "Patients have to call reception manually and there is no booking chat.",
    identifiedProblem: "High missed-call volume during peak clinic hours leaks implant consultations.",
    suggestedService: "AI Chatbots",
    type: "connection_note",
    tone: "consultative",
  });

  assert.equal(note.mode, "mock");
  assert.ok(
    note.content.length <= LINKEDIN_CONNECTION_NOTE_MAX_CHARS,
    `Expected <= ${LINKEDIN_CONNECTION_NOTE_MAX_CHARS} chars, got ${note.content.length}`
  );
  assert.equal(note.charCount, note.content.length);

  const firstMsg = runMockMessageGeneration({
    companyName: "Lotus Dental",
    industry: "Clinics",
    city: "Bengaluru",
    contactName: "Dr. Meera Kulkarni",
    role: "Founder",
    businessObservation: "Single reception line for booking appointments.",
    identifiedProblem: "Missed calls during peak hours.",
    suggestedService: "AI Chatbots",
    type: "first_message",
    tone: "warm",
  });
  assert.ok(firstMsg.content.includes("Lotus Dental"));
  assert.ok(firstMsg.subject);
});

test("classifyFollowUp ignores Won/Lost and buckets dates properly", () => {
  const ref = new Date("2026-12-19T00:00:00.000Z");
  assert.equal(classifyFollowUp("2026-12-18", "Contacted", ref), "overdue");
  assert.equal(classifyFollowUp("2026-12-19", "Contacted", ref), "today");
  assert.equal(classifyFollowUp("2026-12-22", "Contacted", ref), "upcoming");
  assert.equal(classifyFollowUp("2026-12-10", "Won", ref), "none");
  assert.equal(classifyFollowUp("2026-12-10", "Lost", ref), "none");
});
