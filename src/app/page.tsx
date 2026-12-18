import Link from "next/link";
import {
  Users,
  SearchCheck,
  Send,
  MessageSquareReply,
  CheckCircle2,
  CalendarCheck2,
  Trophy,
  ArrowRight,
  AlertCircle,
  Clock,
  FileSpreadsheet,
  Sparkles,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { calculateDashboardMetrics } from "@/lib/metrics";
import { classifyFollowUp, formatDate, relativeDaysLabel } from "@/lib/utils";
import { StatusBadge, FictionalBadge } from "@/components/StatusBadge";
import { getAiConfigStatus } from "@/lib/ai";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [prospects, recentActivities] = await Promise.all([
    prisma.prospect.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.activity.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        prospect: { select: { id: true, companyName: true } },
      },
    }),
  ]);

  const metrics = calculateDashboardMetrics(prospects);
  const aiStatus = getAiConfigStatus();

  const urgentFollowUps = prospects
    .map((p) => ({
      prospect: p,
      bucket: classifyFollowUp(p.nextFollowUpDate, p.status),
    }))
    .filter((item) => item.bucket === "overdue" || item.bucket === "today")
    .sort((a, b) => {
      const da = a.prospect.nextFollowUpDate?.getTime() ?? 0;
      const db = b.prospect.nextFollowUpDate?.getTime() ?? 0;
      return da - db;
    });

  const kpis = [
    { label: "Total Prospects", value: metrics.totalProspects, icon: Users, accent: "text-slate-700 bg-slate-100" },
    { label: "Researched", value: metrics.researchedLeads, icon: SearchCheck, accent: "text-sky-700 bg-sky-50" },
    { label: "Contacted", value: metrics.contactedLeads, icon: Send, accent: "text-blue-700 bg-blue-50" },
    {
      label: "Replies",
      value: metrics.replies,
      sub: `${metrics.replyRate}% reply rate`,
      icon: MessageSquareReply,
      accent: "text-violet-700 bg-violet-50",
    },
    { label: "Qualified", value: metrics.qualifiedLeads, icon: CheckCircle2, accent: "text-amber-700 bg-amber-50" },
    { label: "Calls Booked", value: metrics.callsBooked, icon: CalendarCheck2, accent: "text-cyan-700 bg-cyan-50" },
    { label: "Deals Won", value: metrics.dealsWon, icon: Trophy, accent: "text-emerald-700 bg-emerald-50" },
  ];

  const maxStageCount = Math.max(1, ...metrics.stageCounts.map((s) => s.count));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            B2B Prospecting Workspace
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Outreach Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live metrics calculated from SQLite database. Running in{" "}
            <span className="font-medium text-slate-900">
              {aiStatus.mode === "ai" ? "Live AI Mode" : "Demo AI Mode"}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/import-export"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-slate-500" />
            Import CSV
          </Link>
          <Link
            href="/analysis"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
          >
            <Sparkles className="h-4 w-4 text-indigo-600" />
            Analyze Business
          </Link>
          <Link
            href="/prospects"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-2xs transition-colors hover:bg-slate-800"
          >
            Manage Prospects
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 xl:grid-cols-7">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {kpi.label}
                </span>
                <span className={`rounded-md p-1.5 ${kpi.accent}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="mt-2.5 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                {kpi.value}
              </p>
              {kpi.sub && (
                <p className="mt-0.5 text-[11px] font-medium text-violet-700">
                  {kpi.sub}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Pipeline + Follow-ups Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Pipeline Distribution */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Pipeline Stage Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Current count of prospects across all 10 stages
              </p>
            </div>
            <Link
              href="/pipeline"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
            >
              Open board <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 space-y-2.5">
            {metrics.stageCounts.map((stage) => {
              const pct = Math.round((stage.count / maxStageCount) * 100);
              return (
                <div key={stage.status} className="grid grid-cols-[140px_1fr_32px] items-center gap-3">
                  <span className="truncate text-xs font-medium text-slate-700">
                    {stage.status}
                  </span>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        stage.status === "Won"
                          ? "bg-emerald-500"
                          : stage.status === "Lost"
                            ? "bg-rose-400"
                            : "bg-slate-800"
                      }`}
                      style={{ width: `${stage.count > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                  <span className="text-right text-xs font-semibold tabular-nums text-slate-700">
                    {stage.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Urgent Follow-Ups */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Follow-Ups Needing Action
              </h2>
              <p className="text-xs text-slate-500">
                {metrics.overdueFollowUps} overdue · {metrics.dueTodayFollowUps} due today
              </p>
            </div>
            <Link
              href="/follow-ups"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 flex-1 space-y-2.5">
            {urgentFollowUps.length === 0 ? (
              <div className="flex h-full min-h-[140px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 p-4 text-center">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                <p className="mt-2 text-xs font-medium text-slate-700">
                  All caught up!
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  No overdue or due-today follow-ups right now.
                </p>
              </div>
            ) : (
              urgentFollowUps.slice(0, 5).map(({ prospect, bucket }) => (
                <Link
                  key={prospect.id}
                  href={`/prospects/${prospect.id}`}
                  className="block rounded-lg border border-slate-200 p-3 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {prospect.companyName}
                    </p>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        bucket === "overdue"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {bucket === "overdue" ? (
                        <AlertCircle className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {relativeDaysLabel(prospect.nextFollowUpDate)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {prospect.contactName} · {prospect.status}
                  </p>
                  {prospect.nextActionNote && (
                    <p className="mt-1.5 line-clamp-1 text-[11px] text-slate-600">
                      {prospect.nextActionNote}
                    </p>
                  )}
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Industry + Service + Recent Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Industry Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900">By Industry</h2>
          <p className="text-xs text-slate-500">Prospects segmented by sector</p>
          <div className="mt-4 space-y-2">
            {metrics.industryCounts.map((item) => (
              <div
                key={item.industry}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
              >
                <span className="text-xs font-medium text-slate-700">
                  {item.industry}
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-900">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Suggested Service Mix */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900">
            By Suggested Service
          </h2>
          <p className="text-xs text-slate-500">
            Automation solutions mapped to problem hypotheses
          </p>
          <div className="mt-4 space-y-2">
            {metrics.serviceCounts.map((item) => (
              <div
                key={item.service}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
              >
                <span className="truncate pr-2 text-xs font-medium text-slate-700">
                  {item.service}
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-900">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900">
            Recent Activity
          </h2>
          <p className="text-xs text-slate-500">
            Latest research, status changes &amp; manual sends
          </p>
          <div className="mt-4 space-y-3">
            {recentActivities.length === 0 ? (
              <p className="text-xs text-slate-500">No activity recorded yet.</p>
            ) : (
              recentActivities.map((act) => (
                <div key={act.id} className="border-l-2 border-slate-200 pl-3">
                  <Link
                    href={`/prospects/${act.prospect.id}`}
                    className="text-xs font-semibold text-slate-900 hover:underline"
                  >
                    {act.prospect.companyName}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-600">{act.summary}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {formatDate(act.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Recent Prospects Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Active Prospects Snapshot
            </h2>
            <p className="text-xs text-slate-500">
              Sample Indian businesses seeded for demo are marked as fictional examples.
            </p>
          </div>
          <Link
            href="/prospects"
            className="text-xs font-medium text-slate-700 hover:text-slate-900"
          >
            See all ({metrics.totalProspects}) →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Company</th>
                <th className="px-4 py-2.5">Contact</th>
                <th className="px-4 py-2.5">Industry</th>
                <th className="px-4 py-2.5">Suggested Service</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-5 py-2.5 text-right">Next Follow-Up</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {prospects.slice(0, 6).map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3">
                    <Link
                      href={`/prospects/${p.id}`}
                      className="font-medium text-slate-900 hover:underline"
                    >
                      {p.companyName}
                    </Link>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="text-xs text-slate-500">{p.city}</span>
                      {p.isFictional && <FictionalBadge />}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-slate-800">{p.contactName}</p>
                    <p className="text-xs text-slate-500">{p.role}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{p.industry}</td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {p.suggestedService || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-5 py-3 text-right text-xs text-slate-600">
                    {formatDate(p.nextFollowUpDate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
