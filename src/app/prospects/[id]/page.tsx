"use client";

import React, { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  Globe,
  MapPin,
  Pencil,
  Trash2,
  Sparkles,
  Copy,
  Check,
  Send,
  Save,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  CalendarClock,
  MessageSquareText,
  History,
} from "lucide-react";
import {
  LINKEDIN_CONNECTION_NOTE_MAX_CHARS,
  MESSAGE_TYPE_LABELS,
  OUTREACH_STATUSES,
  type MessageType,
} from "@/lib/constants";
import { formatDate, safeUrl, toDateInputValue, cn } from "@/lib/utils";
import { StatusBadge, FictionalBadge } from "@/components/StatusBadge";
import { ProspectFormModal } from "@/components/ProspectFormModal";

interface MessageItem {
  id: string;
  type: string;
  subject: string | null;
  content: string;
  generatedBy: string;
  status: string;
  sentAt: string | null;
  createdAt: string;
}

interface ActivityItem {
  id: string;
  kind: string;
  summary: string;
  createdAt: string;
}

interface ProspectDetail {
  id: string;
  companyName: string;
  website: string | null;
  industry: string;
  city: string;
  contactName: string;
  role: string;
  linkedinUrl: string | null;
  businessObservation: string;
  identifiedProblem: string;
  suggestedService: string;
  analysisReasoning: string;
  isHypothesis: boolean;
  contactChannel: string;
  status: string;
  lastContactDate: string | null;
  nextFollowUpDate: string | null;
  nextActionNote: string;
  isFictional: boolean;
  messages: MessageItem[];
  activities: ActivityItem[];
}

export default function ProspectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [prospect, setProspect] = useState<ProspectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  // AI Business Analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisFeedback, setAnalysisFeedback] = useState<string | null>(null);

  // Message Studio state
  const [msgType, setMsgType] = useState<MessageType>("connection_note");
  const [tone, setTone] = useState<"consultative" | "warm" | "direct">("consultative");
  const [draftSubject, setDraftSubject] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [draftSource, setDraftSource] = useState<"mock" | "ai" | "manual">("mock");
  const [generating, setGenerating] = useState(false);
  const [savingMsg, setSavingMsg] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msgFeedback, setMsgFeedback] = useState<string | null>(null);

  // Follow-up quick panel state
  const [nextDate, setNextDate] = useState("");
  const [nextNote, setNextNote] = useState("");
  const [updatingFollowUp, setUpdatingFollowUp] = useState(false);

  const loadProspect = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`/api/prospects/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Prospect not found");
      setProspect(data.prospect);
      setNextDate(toDateInputValue(data.prospect.nextFollowUpDate));
      setNextNote(data.prospect.nextActionNote || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load prospect");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadProspect();
    }, 0);
    return () => clearTimeout(t);
  }, [loadProspect]);

  const handleStatusChange = async (newStatus: string) => {
    if (!prospect || prospect.status === newStatus) return;
    try {
      const res = await fetch(`/api/prospects/${prospect.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok) setProspect(data.prospect);
    } catch {
      alert("Failed to update status.");
    }
  };

  const handleRunAnalysis = async () => {
    if (!prospect) return;
    if (prospect.businessObservation.trim().length < 10) {
      setAnalysisFeedback("Add a company observation (via Edit) before running AI analysis.");
      return;
    }
    setAnalyzing(true);
    setAnalysisFeedback(null);
    try {
      const res = await fetch("/api/ai/analyze-business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prospectId: prospect.id,
          companyName: prospect.companyName,
          industry: prospect.industry,
          role: prospect.role,
          city: prospect.city,
          businessObservation: prospect.businessObservation,
          applyToProspect: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnalysisFeedback(data.error || "Analysis failed.");
        return;
      }
      setAnalysisFeedback(
        `Analysis updated (${data.analysis.mode === "ai" ? "Live AI" : "Demo Mode"}): suggested ${data.analysis.suggestedService}. Discovery question: "${data.analysis.validationQuestion}"`
      );
      await loadProspect();
    } catch {
      setAnalysisFeedback("Network error while running analysis.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGenerateMessage = async () => {
    if (!prospect) return;
    setGenerating(true);
    setMsgFeedback(null);
    try {
      const res = await fetch("/api/ai/generate-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prospectId: prospect.id,
          type: msgType,
          tone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      setDraftSubject(data.generated.subject ?? "");
      setDraftContent(data.generated.content);
      setDraftSource(data.generated.mode);
      setMsgFeedback(data.generated.note);
    } catch {
      setMsgFeedback("Could not generate message. Try again.");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!draftContent.trim()) return;
    await navigator.clipboard.writeText(draftContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveMessage = async (status: "draft" | "sent_manually") => {
    if (!prospect || !draftContent.trim()) return;
    setSavingMsg(true);
    setMsgFeedback(null);
    try {
      const res = await fetch(`/api/prospects/${prospect.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: msgType,
          subject: draftSubject || null,
          content: draftContent,
          generatedBy: draftSource,
          status,
          updateProspectOnSend: status === "sent_manually",
          nextFollowUpDays: 3,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      setMsgFeedback(
        status === "sent_manually"
          ? "Logged as manually sent! Last contact date updated and follow-up scheduled in 3 days."
          : "Draft saved to Message History."
      );
      await loadProspect();
    } catch {
      setMsgFeedback("Could not save message.");
    } finally {
      setSavingMsg(false);
    }
  };

  const handleFollowUpSubmit = async (
    action: "mark_replied" | "log_follow_up" | "reschedule"
  ) => {
    if (!prospect) return;
    setUpdatingFollowUp(true);
    try {
      const res = await fetch(`/api/prospects/${prospect.id}/follow-up`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          note: nextNote,
          nextFollowUpDate: nextDate || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setProspect(data.prospect);
        setNextDate(toDateInputValue(data.prospect.nextFollowUpDate));
      }
    } finally {
      setUpdatingFollowUp(false);
    }
  };

  const handleDelete = async () => {
    if (!prospect) return;
    if (!window.confirm(`Delete "${prospect.companyName}" permanently?`)) return;
    const res = await fetch(`/api/prospects/${prospect.id}`, { method: "DELETE" });
    if (res.ok) router.push("/prospects");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading prospect record...
      </div>
    );
  }

  if (error || !prospect) {
    return (
      <div className="py-20 text-center">
        <p className="text-base font-medium text-slate-900">{error || "Prospect not found"}</p>
        <Link
          href="/prospects"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Prospects
        </Link>
      </div>
    );
  }

  const websiteHref = safeUrl(prospect.website);
  const linkedinHref = safeUrl(prospect.linkedinUrl);
  const overConnectionLimit =
    msgType === "connection_note" && draftContent.length > LINKEDIN_CONNECTION_NOTE_MAX_CHARS;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <Link
        href="/prospects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Prospects
      </Link>

      {/* Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                {prospect.companyName}
              </h1>
              <StatusBadge status={prospect.status} />
              {prospect.isFictional && <FictionalBadge />}
            </div>

            <p className="mt-1.5 text-sm text-slate-700">
              <span className="font-medium">{prospect.contactName}</span> · {prospect.role}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {prospect.city} · {prospect.industry}
              </span>
              {websiteHref && (
                <a
                  href={websiteHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Website
                </a>
              )}
              {linkedinHref && (
                <a
                  href={linkedinHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open LinkedIn Profile
                </a>
              )}
              <span className="text-slate-500">Channel: {prospect.contactChannel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>

        {/* 10-Stage Interactive Pipeline Stepper */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Pipeline Stage (click to update)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {OUTREACH_STATUSES.map((st) => {
              const active = prospect.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleStatusChange(st)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                  )}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Hypothesis + AI Message Studio */}
        <div className="space-y-6 lg:col-span-2">
          {/* Problem Hypothesis & Recommended Solution */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Business Observation &amp; Problem Hypothesis
                </h2>
                <p className="text-xs text-slate-500">
                  Proposed solution mapped from manual research notes
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={analyzing}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
              >
                {analyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Re-run AI Analysis
              </button>
            </div>

            {prospect.isHypothesis && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Hypothesis requiring validation:</strong> Confirm these assumptions politely during outreach or discovery before pitching.
                </span>
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Manual Observation
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  {prospect.businessObservation || "No observation recorded yet. Click Edit to add notes."}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-100 bg-slate-50/80 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Identified Problem Hypothesis
                  </p>
                  <p className="mt-1 text-sm text-slate-800">
                    {prospect.identifiedProblem || "Not identified yet."}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Proposed Service Solution
                  </p>
                  <p className="mt-1 inline-flex rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white">
                    {prospect.suggestedService || "Unassigned"}
                  </p>
                </div>
              </div>

              {prospect.analysisReasoning && (
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Analysis Reasoning
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {prospect.analysisReasoning}
                  </p>
                </div>
              )}

              {analysisFeedback && (
                <p className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-900">
                  {analysisFeedback}
                </p>
              )}
            </div>
          </div>

          {/* AI Personalisation Studio */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <MessageSquareText className="h-4.5 w-4.5 text-slate-700" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    AI Message Personalisation Studio
                  </h2>
                  <p className="text-xs text-slate-500">
                    Draft natural, non-spammy outreach tailored to {prospect.contactName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={tone}
                  onChange={(e) =>
                    setTone(e.target.value as "consultative" | "warm" | "direct")
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                >
                  <option value="consultative">Tone: Consultative</option>
                  <option value="warm">Tone: Warm</option>
                  <option value="direct">Tone: Direct</option>
                </select>
                <button
                  type="button"
                  onClick={handleGenerateMessage}
                  disabled={generating}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {generating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Generate Draft
                </button>
              </div>
            </div>

            {/* Type Tabs */}
            <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
              {(["connection_note", "first_message", "follow_up"] as MessageType[]).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setMsgType(t);
                      setMsgFeedback(null);
                    }}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                      msgType === t
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    {MESSAGE_TYPE_LABELS[t]}
                  </button>
                )
              )}
            </div>

            {/* Human-in-the-loop reminder */}
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                <strong>Manual-send workflow:</strong> Review and edit the draft below, copy it, and send it yourself on LinkedIn. This CRM never auto-sends messages.
              </span>
            </div>

            {/* Editor */}
            <div className="mt-4 space-y-3">
              {msgType !== "connection_note" && (
                <input
                  value={draftSubject}
                  onChange={(e) => setDraftSubject(e.target.value)}
                  placeholder="Optional email subject line..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              )}

              <textarea
                rows={msgType === "connection_note" ? 4 : 8}
                value={draftContent}
                onChange={(e) => {
                  setDraftContent(e.target.value);
                  if (!e.target.value) setDraftSource("manual");
                }}
                placeholder={`Click "Generate Draft" above to create a personalised ${MESSAGE_TYPE_LABELS[msgType].toLowerCase()}, or write your own...`}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-xs tabular-nums",
                    overConnectionLimit ? "font-semibold text-rose-600" : "text-slate-500"
                  )}
                >
                  {msgType === "connection_note"
                    ? `${draftContent.length} / ${LINKEDIN_CONNECTION_NOTE_MAX_CHARS} chars (LinkedIn limit)`
                    : `${draftContent.length} chars`}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!draftContent.trim()}
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copied ? "Copied!" : "Copy Text"}
                  </button>
                  <button
                    type="button"
                    disabled={!draftContent.trim() || savingMsg}
                    onClick={() => handleSaveMessage("draft")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Draft
                  </button>
                  <button
                    type="button"
                    disabled={!draftContent.trim() || savingMsg}
                    onClick={() => handleSaveMessage("sent_manually")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Mark Manually Sent
                  </button>
                </div>
              </div>

              {msgFeedback && (
                <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  {msgFeedback}
                </p>
              )}
            </div>
          </div>

          {/* Message History */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
            <h2 className="text-sm font-semibold text-slate-900">
              Message History ({prospect.messages.length})
            </h2>
            <div className="mt-4 space-y-3">
              {prospect.messages.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No drafts or sent messages logged yet.
                </p>
              ) : (
                prospect.messages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {MESSAGE_TYPE_LABELS[m.type as MessageType] ?? m.type}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase",
                            m.status === "sent_manually"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-700"
                          )}
                        >
                          {m.status === "sent_manually" ? "Sent Manually" : "Draft"}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {m.generatedBy === "ai"
                            ? "Live AI"
                            : m.generatedBy === "mock"
                              ? "Demo Mode"
                              : "Manual"}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {formatDate(m.sentAt || m.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                      {m.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Next Steps & Activity Timeline */}
        <div className="space-y-6">
          {/* Next Steps / Follow-Up Scheduler */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-slate-700" />
              <h2 className="text-sm font-semibold text-slate-900">
                Next Steps &amp; Follow-Up
              </h2>
            </div>

            <div className="mt-3 space-y-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Last Contact</span>
                <span className="font-medium text-slate-800">
                  {formatDate(prospect.lastContactDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Next Follow-Up</span>
                <span className="font-medium text-slate-800">
                  {formatDate(prospect.nextFollowUpDate)}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Next Follow-Up Date
                </label>
                <input
                  type="date"
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Next Action / Response Note
                </label>
                <textarea
                  rows={3}
                  value={nextNote}
                  onChange={(e) => setNextNote(e.target.value)}
                  placeholder="Record response summary or next step..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={updatingFollowUp}
                  onClick={() => handleFollowUpSubmit("reschedule")}
                  className="w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  Update Next Step
                </button>
                <button
                  type="button"
                  disabled={updatingFollowUp}
                  onClick={() => handleFollowUpSubmit("mark_replied")}
                  className="w-full rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800 hover:bg-violet-100 disabled:opacity-60"
                >
                  Mark Response Received
                </button>
                <button
                  type="button"
                  disabled={updatingFollowUp}
                  onClick={() => handleFollowUpSubmit("log_follow_up")}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  Log Manual Follow-Up Done
                </button>
              </div>
            </div>
          </div>

          {/* Activity Timeline */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-slate-700" />
              <h2 className="text-sm font-semibold text-slate-900">
                Activity Timeline
              </h2>
            </div>

            <div className="mt-4 space-y-3">
              {prospect.activities.length === 0 ? (
                <p className="text-xs text-slate-500">No activity recorded yet.</p>
              ) : (
                prospect.activities.map((a) => (
                  <div key={a.id} className="border-l-2 border-slate-200 pl-3">
                    <p className="text-xs text-slate-700">{a.summary}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {formatDate(a.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <ProspectFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={() => loadProspect()}
        initialData={prospect}
      />
    </div>
  );
}
