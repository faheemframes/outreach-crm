"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  UserPlus,
} from "lucide-react";
import { SERVICE_CATALOG, INDUSTRIES } from "@/lib/constants";

interface AnalysisResult {
  possibleProblems: string[];
  primaryProblem: string;
  suggestedService: string;
  reasoning: string;
  validationQuestion: string;
  isHypothesis: boolean;
  mode: "ai" | "mock";
}

export default function AnalysisPage() {
  const router = useRouter();
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("Clinics");
  const [city, setCity] = useState("Bengaluru");
  const [role, setRole] = useState("Founder");
  const [observation, setObservation] = useState("");
  const [contactName, setContactName] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/ai/analyze-business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: companyName || "Target Company",
          industry,
          city,
          role,
          businessObservation: observation,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please provide a longer observation (at least 10 characters).");
        return;
      }
      setResult(data.analysis);
    } catch {
      setError("Network error while running analysis.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAsProspect = async () => {
    if (!result || !companyName.trim()) {
      setError("Enter a company name before saving as a prospect.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          industry,
          city: city || "India",
          contactName: contactName || "Decision Maker",
          role: role || "Founder",
          businessObservation: observation,
          identifiedProblem: result.primaryProblem,
          suggestedService: result.suggestedService,
          analysisReasoning: result.reasoning,
          isHypothesis: true,
          status: "Researched",
          contactChannel: "LinkedIn",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create prospect");
      router.push(`/prospects/${data.prospect.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save prospect");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          AI Business Analysis
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Paste manual research observations to generate problem hypotheses and match the best-fit automation or digital service.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Input Form */}
        <form
          onSubmit={handleAnalyze}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            1. Enter Manual Company Observation
          </h2>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Company Name
              </label>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. GlowSkin Clinic"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Contact Name (optional)
              </label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g. Dr. Aditi Rao"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Industry
              </label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {INDUSTRIES.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                City
              </label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Pune"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Decision-Maker Role
            </label>
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Managing Director"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Observed Business Signal *
            </label>
            <textarea
              required
              rows={5}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Example: Runs active Instagram ads for coaching batches leading to a static form, and counsellors manually call every enquiry hours later."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Analyze Observation &amp; Recommend Service
          </button>

          <div className="border-t border-slate-100 pt-3">
            <p className="text-[11px] font-medium text-slate-500">
              Supported Service Catalogue:
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SERVICE_CATALOG.map((svc) => (
                <span
                  key={svc}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                >
                  {svc}
                </span>
              ))}
            </div>
          </div>
        </form>

        {/* Output Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900">
            2. Hypothesis &amp; Service Recommendation
          </h2>

          {!result ? (
            <div className="flex h-72 flex-col items-center justify-center text-center">
              <Sparkles className="h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-600">
                No analysis run yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                Paste a real or fictional business observation on the left to see problem hypotheses and the best-fit service recommendation.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Hypothesis — Requires Validation:</strong> Treat this output as a structured research hypothesis to verify in a discovery conversation, not a proven fact.
                </span>
              </div>

              <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                    Recommended Service
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-indigo-800">
                    {result.mode === "ai" ? "Live AI" : "Demo Mode"}
                  </span>
                </div>
                <p className="mt-1.5 text-lg font-semibold text-slate-900">
                  {result.suggestedService}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Primary Problem Hypothesis
                </p>
                <p className="mt-1 text-sm font-medium text-slate-800">
                  {result.primaryProblem}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Possible Operational Problems
                </p>
                <ul className="mt-1.5 space-y-1.5">
                  {result.possibleProblems.map((prob, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{prob}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Reasoning
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {result.reasoning}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  Suggested Discovery Question
                </p>
                <p className="mt-1 text-xs italic text-slate-800">
                  &ldquo;{result.validationQuestion}&rdquo;
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAsProspect}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                Save as Researched Prospect
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
