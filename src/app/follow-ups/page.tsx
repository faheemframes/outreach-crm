"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Clock,
  CalendarDays,
  CheckCircle2,
  Loader2,
  MessageSquareReply,
  CalendarPlus,
  X,
} from "lucide-react";
import { OUTREACH_STATUSES } from "@/lib/constants";
import {
  classifyFollowUp,
  formatDate,
  relativeDaysLabel,
  toDateInputValue,
  cn,
} from "@/lib/utils";
import { StatusBadge, FictionalBadge } from "@/components/StatusBadge";

interface FollowUpProspect {
  id: string;
  companyName: string;
  contactName: string;
  role: string;
  industry: string;
  city: string;
  status: string;
  lastContactDate: string | null;
  nextFollowUpDate: string | null;
  nextActionNote: string;
  isFictional: boolean;
}

export default function FollowUpsPage() {
  const [prospects, setProspects] = useState<FollowUpProspect[]>([]);
  const [loading, setLoading] = useState(true);

  // Action modal state
  const [active, setActive] = useState<{
    prospect: FollowUpProspect;
    action: "mark_replied" | "reschedule";
  } | null>(null);
  const [note, setNote] = useState("");
  const [nextDate, setNextDate] = useState("");
  const [nextStatus, setNextStatus] = useState("Replied");
  const [submitting, setSubmitting] = useState(false);

  const loadProspects = useCallback(async () => {
    try {
      const res = await fetch("/api/prospects");
      const data = await res.json();
      if (res.ok) setProspects(data.prospects);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadProspects();
    }, 0);
    return () => clearTimeout(t);
  }, [loadProspects]);

  const openModal = (
    prospect: FollowUpProspect,
    action: "mark_replied" | "reschedule"
  ) => {
    setActive({ prospect, action });
    setNote(prospect.nextActionNote || "");
    const defaultNext = new Date();
    defaultNext.setDate(defaultNext.getDate() + 3);
    setNextDate(
      toDateInputValue(prospect.nextFollowUpDate) ||
        defaultNext.toISOString().slice(0, 10)
    );
    setNextStatus(action === "mark_replied" ? "Replied" : prospect.status);
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/prospects/${active.prospect.id}/follow-up`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: active.action,
          note,
          nextFollowUpDate: nextDate || null,
          status: nextStatus,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setActive(null);
      await loadProspects();
    } catch {
      alert("Could not update follow-up.");
    } finally {
      setSubmitting(false);
    }
  };

  const overdue = prospects
    .filter((p) => classifyFollowUp(p.nextFollowUpDate, p.status) === "overdue")
    .sort((a, b) => (a.nextFollowUpDate ?? "").localeCompare(b.nextFollowUpDate ?? ""));

  const today = prospects.filter(
    (p) => classifyFollowUp(p.nextFollowUpDate, p.status) === "today"
  );

  const upcoming = prospects
    .filter((p) => classifyFollowUp(p.nextFollowUpDate, p.status) === "upcoming")
    .sort((a, b) => (a.nextFollowUpDate ?? "").localeCompare(b.nextFollowUpDate ?? ""));

  const renderSection = (
    title: string,
    description: string,
    items: FollowUpProspect[],
    icon: React.ReactNode,
    toneClass: string
  ) => (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className={cn("rounded-lg p-1.5", toneClass)}>{icon}</span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {title} ({items.length})
            </h2>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex items-center gap-2 px-5 py-6 text-xs text-slate-500">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          Nothing in this bucket right now.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((p) => (
            <div
              key={p.id}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/prospects/${p.id}`}
                    className="text-sm font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                  >
                    {p.companyName}
                  </Link>
                  <StatusBadge status={p.status} />
                  {p.isFictional && <FictionalBadge />}
                </div>
                <p className="text-xs text-slate-600">
                  {p.contactName} ({p.role}) · {p.city} ·{" "}
                  <span className="font-medium text-slate-800">
                    {formatDate(p.nextFollowUpDate)} ({relativeDaysLabel(p.nextFollowUpDate)})
                  </span>
                </p>
                {p.nextActionNote && (
                  <p className="text-xs text-slate-500">
                    Next action: {p.nextActionNote}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openModal(p, "mark_replied")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-800 hover:bg-violet-100"
                >
                  <MessageSquareReply className="h-3.5 w-3.5" />
                  Mark Response
                </button>
                <button
                  type="button"
                  onClick={() => openModal(p, "reschedule")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Update Next Action
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Follow-Up Manager
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Stay on top of overdue and upcoming outreach follow-ups, record replies, and schedule next steps.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading follow-ups...
        </div>
      ) : (
        <div className="space-y-5">
          {renderSection(
            "Overdue Follow-Ups",
            "Scheduled follow-up date has passed",
            overdue,
            <AlertCircle className="h-4 w-4 text-rose-700" />,
            "bg-rose-50"
          )}
          {renderSection(
            "Due Today",
            "Action items scheduled for today",
            today,
            <Clock className="h-4 w-4 text-amber-700" />,
            "bg-amber-50"
          )}
          {renderSection(
            "Upcoming Follow-Ups",
            "Scheduled for future dates",
            upcoming,
            <CalendarDays className="h-4 w-4 text-sky-700" />,
            "bg-sky-50"
          )}
        </div>
      )}

      {/* Action Modal */}
      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {active.action === "mark_replied"
                    ? "Mark Response Received"
                    : "Update Next Action"}
                </h3>
                <p className="text-xs text-slate-500">
                  {active.prospect.companyName} · {active.prospect.contactName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActive(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleActionSubmit} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Pipeline Status
                </label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {OUTREACH_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Next Follow-Up Date
                </label>
                <input
                  type="date"
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {active.action === "mark_replied"
                    ? "Response Summary / Next Action"
                    : "Next Action Note"}
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What happened and what should you do next?"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
