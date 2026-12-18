"use client";

import React, { useState } from "react";
import { X, Sparkles, Loader2, AlertCircle } from "lucide-react";
import {
  SERVICE_CATALOG,
  CONTACT_CHANNELS,
  INDUSTRIES,
  OUTREACH_STATUSES,
} from "@/lib/constants";
import { toDateInputValue } from "@/lib/utils";

export interface ProspectFormData {
  id?: string;
  companyName: string;
  website?: string | null;
  industry: string;
  city: string;
  contactName: string;
  role: string;
  linkedinUrl?: string | null;
  businessObservation?: string;
  identifiedProblem?: string;
  suggestedService?: string;
  analysisReasoning?: string;
  contactChannel: string;
  status: string;
  lastContactDate?: string | Date | null;
  nextFollowUpDate?: string | Date | null;
  nextActionNote?: string;
}

interface ProspectFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (saved: ProspectFormData & { id: string }) => void;
  initialData?: ProspectFormData | null;
}

export function ProspectFormModal({
  open,
  onClose,
  onSaved,
  initialData,
}: ProspectFormModalProps) {
  if (!open) return null;

  return (
    <ProspectFormModalInner
      key={initialData?.id ?? "new"}
      onClose={onClose}
      onSaved={onSaved}
      initialData={initialData}
    />
  );
}

function ProspectFormModalInner({
  onClose,
  onSaved,
  initialData,
}: Omit<ProspectFormModalProps, "open">) {
  const isEdit = Boolean(initialData?.id);

  const [form, setForm] = useState(() => ({
    companyName: initialData?.companyName ?? "",
    website: initialData?.website ?? "",
    industry: initialData?.industry ?? "Clinics",
    city: initialData?.city ?? "",
    contactName: initialData?.contactName ?? "",
    role: initialData?.role ?? "",
    linkedinUrl: initialData?.linkedinUrl ?? "",
    businessObservation: initialData?.businessObservation ?? "",
    identifiedProblem: initialData?.identifiedProblem ?? "",
    suggestedService: initialData?.suggestedService ?? "",
    analysisReasoning: initialData?.analysisReasoning ?? "",
    contactChannel: initialData?.contactChannel ?? "LinkedIn",
    status: initialData?.status ?? "New",
    lastContactDate: toDateInputValue(initialData?.lastContactDate),
    nextFollowUpDate: toDateInputValue(initialData?.nextFollowUpDate),
    nextActionNote: initialData?.nextActionNote ?? "",
  }));

  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisNote, setAnalysisNote] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (form.businessObservation.trim().length < 10) {
      setError("Enter at least a short business observation (10+ characters) before running AI analysis.");
      return;
    }
    setAnalyzing(true);
    setError(null);
    setAnalysisNote(null);
    try {
      const res = await fetch("/api/ai/analyze-business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: form.companyName || "This business",
          industry: form.industry,
          role: form.role || "Decision Maker",
          city: form.city,
          businessObservation: form.businessObservation,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Analysis failed.");
        return;
      }
      setForm((prev) => ({
        ...prev,
        identifiedProblem: data.analysis.primaryProblem,
        suggestedService: data.analysis.suggestedService,
        analysisReasoning: data.analysis.reasoning,
      }));
      setAnalysisNote(
        `Suggested ${data.analysis.suggestedService} (${data.analysis.mode === "ai" ? "Live AI" : "Demo Mode"}). Marked as a hypothesis requiring validation.`
      );
    } catch {
      setError("Network error while analyzing observation.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const url = isEdit ? `/api/prospects/${initialData!.id}` : "/api/prospects";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          website: form.website || null,
          linkedinUrl: form.linkedinUrl || null,
          lastContactDate: form.lastContactDate || null,
          nextFollowUpDate: form.nextFollowUpDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const firstFieldError = data.details
          ? Object.values(data.details).flat()[0]
          : null;
        setError((firstFieldError as string) || data.error || "Could not save prospect.");
        return;
      }
      onSaved(data.prospect);
      onClose();
    } catch {
      setError("Network error while saving prospect.");
    } finally {
      setSaving(false);
    }
  };

  const updateField = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {isEdit ? "Edit Prospect" : "Add New Prospect"}
            </h2>
            <p className="text-xs text-slate-500">
              Track company research, problem hypotheses, and manual outreach dates.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Company Section */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Company Name *
              </label>
              <input
                required
                value={form.companyName}
                onChange={(e) => updateField("companyName", e.target.value)}
                placeholder="e.g. Apex Dental Care"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Website
              </label>
              <input
                value={form.website}
                onChange={(e) => updateField("website", e.target.value)}
                placeholder="https://example.in"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Industry *
              </label>
              <select
                value={form.industry}
                onChange={(e) => updateField("industry", e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                City *
              </label>
              <input
                required
                value={form.city}
                onChange={(e) => updateField("city", e.target.value)}
                placeholder="e.g. Bengaluru"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          {/* Contact Section */}
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Contact Name *
              </label>
              <input
                required
                value={form.contactName}
                onChange={(e) => updateField("contactName", e.target.value)}
                placeholder="e.g. Priya Nair"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Role / Title *
              </label>
              <input
                required
                value={form.role}
                onChange={(e) => updateField("role", e.target.value)}
                placeholder="e.g. Founder & Director"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                LinkedIn Profile URL (reference only — never scraped)
              </label>
              <input
                value={form.linkedinUrl}
                onChange={(e) => updateField("linkedinUrl", e.target.value)}
                placeholder="https://www.linkedin.com/in/username"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          {/* Research & Hypothesis Section */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">
                Business Observation (manual research notes)
              </label>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={analyzing}
                className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-60"
              >
                {analyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Suggest Problem &amp; Service
              </button>
            </div>
            <textarea
              rows={3}
              value={form.businessObservation}
              onChange={(e) => updateField("businessObservation", e.target.value)}
              placeholder="What did you observe on their website, Google reviews, or public social channels?"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
            {analysisNote && (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
                {analysisNote}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Identified Problem (hypothesis to validate)
                </label>
                <input
                  value={form.identifiedProblem}
                  onChange={(e) => updateField("identifiedProblem", e.target.value)}
                  placeholder="e.g. Phone-only booking may miss after-hours enquiries"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Suggested Service
                </label>
                <select
                  value={form.suggestedService}
                  onChange={(e) => updateField("suggestedService", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
                  <option value="">Select a service...</option>
                  {SERVICE_CATALOG.map((svc) => (
                    <option key={svc} value={svc}>
                      {svc}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Contact Channel
                </label>
                <select
                  value={form.contactChannel}
                  onChange={(e) => updateField("contactChannel", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
                  {CONTACT_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Pipeline & Dates */}
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Outreach Status
              </label>
              <select
                value={form.status}
                onChange={(e) => updateField("status", e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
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
                Last Contact Date
              </label>
              <input
                type="date"
                value={form.lastContactDate}
                onChange={(e) => updateField("lastContactDate", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Next Follow-Up Date
              </label>
              <input
                type="date"
                value={form.nextFollowUpDate}
                onChange={(e) => updateField("nextFollowUpDate", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Next Action Note
            </label>
            <input
              value={form.nextActionNote}
              onChange={(e) => updateField("nextActionNote", e.target.value)}
              placeholder="e.g. Send personalised connection note referencing clinic booking flow"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Create Prospect"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
