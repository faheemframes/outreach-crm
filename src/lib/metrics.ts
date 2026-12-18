import { OUTREACH_STATUSES, type OutreachStatus } from "./constants";
import { classifyFollowUp } from "./utils";

export interface ProspectMetricInput {
  id: string;
  status: string;
  industry: string;
  suggestedService: string;
  nextFollowUpDate: Date | string | null;
  isFictional?: boolean;
}

export interface DashboardMetrics {
  totalProspects: number;
  researchedLeads: number;
  contactedLeads: number;
  replies: number;
  qualifiedLeads: number;
  callsBooked: number;
  dealsWon: number;
  overdueFollowUps: number;
  dueTodayFollowUps: number;
  replyRate: number;
  stageCounts: { status: OutreachStatus; count: number }[];
  industryCounts: { industry: string; count: number }[];
  serviceCounts: { service: string; count: number }[];
}

const STAGE_ORDER = new Map<string, number>(
  OUTREACH_STATUSES.map((status, index) => [status, index])
);

function stageAtLeast(status: string, target: OutreachStatus): boolean {
  const rank = STAGE_ORDER.get(status);
  const targetRank = STAGE_ORDER.get(target);
  if (rank === undefined || targetRank === undefined) return false;
  // Lost leads are tracked separately and still count if they were researched/contacted
  return status !== "Lost" && rank >= targetRank;
}

export function calculateDashboardMetrics(
  prospects: ProspectMetricInput[],
  referenceDate?: Date
): DashboardMetrics {
  const totalProspects = prospects.length;

  const researchedLeads = prospects.filter(
    (p) => stageAtLeast(p.status, "Researched") || p.status === "Lost"
  ).length;

  const contactedLeads = prospects.filter(
    (p) => stageAtLeast(p.status, "Contacted") || p.status === "Lost"
  ).length;

  const replies = prospects.filter((p) => stageAtLeast(p.status, "Replied")).length;
  const qualifiedLeads = prospects.filter((p) => stageAtLeast(p.status, "Qualified")).length;
  const callsBooked = prospects.filter((p) => stageAtLeast(p.status, "Meeting Booked")).length;
  const dealsWon = prospects.filter((p) => p.status === "Won").length;

  let overdueFollowUps = 0;
  let dueTodayFollowUps = 0;

  const stageMap = new Map<OutreachStatus, number>();
  for (const s of OUTREACH_STATUSES) stageMap.set(s, 0);

  const industryMap = new Map<string, number>();
  const serviceMap = new Map<string, number>();

  for (const p of prospects) {
    const status = p.status as OutreachStatus;
    if (stageMap.has(status)) {
      stageMap.set(status, (stageMap.get(status) ?? 0) + 1);
    }

    const industry = p.industry?.trim() || "Other";
    industryMap.set(industry, (industryMap.get(industry) ?? 0) + 1);

    const service = p.suggestedService?.trim() || "Unassigned";
    serviceMap.set(service, (serviceMap.get(service) ?? 0) + 1);

    const bucket = classifyFollowUp(p.nextFollowUpDate, p.status, referenceDate);
    if (bucket === "overdue") overdueFollowUps += 1;
    if (bucket === "today") dueTodayFollowUps += 1;
  }

  const replyRate = contactedLeads > 0 ? Math.round((replies / contactedLeads) * 100) : 0;

  return {
    totalProspects,
    researchedLeads,
    contactedLeads,
    replies,
    qualifiedLeads,
    callsBooked,
    dealsWon,
    overdueFollowUps,
    dueTodayFollowUps,
    replyRate,
    stageCounts: OUTREACH_STATUSES.map((status) => ({
      status,
      count: stageMap.get(status) ?? 0,
    })),
    industryCounts: Array.from(industryMap.entries())
      .map(([industry, count]) => ({ industry, count }))
      .sort((a, b) => b.count - a.count),
    serviceCounts: Array.from(serviceMap.entries())
      .map(([service, count]) => ({ service, count }))
      .sort((a, b) => b.count - a.count),
  };
}
