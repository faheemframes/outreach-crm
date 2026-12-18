"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
} from "lucide-react";

interface PreviewResponse {
  dryRun: boolean;
  totalRows: number;
  validCount: number;
  duplicateCount: number;
  errorCount: number;
  previewRows: Array<{
    rowNumber: number;
    companyName: string;
    contactName: string;
    industry: string;
    city: string;
    status: string;
    suggestedService: string;
  }>;
  duplicates: Array<{ rowNumber: number; companyName: string; contactName: string }>;
  errorRows: Array<{ rowNumber: number; companyName: string; errors: string[] }>;
}

export default function ImportExportPage() {
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [importResult, setImportResult] = useState<{
    importedCount: number;
    duplicateCount: number;
    errorCount: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    setCsvText(text);
    setPreview(null);
    setImportResult(null);
    setError(null);
  };

  const handleValidate = async () => {
    if (!csvText.trim()) {
      setError("Upload a CSV file or paste CSV rows first.");
      return;
    }
    setValidating(true);
    setError(null);
    setImportResult(null);
    try {
      const res = await fetch("/api/prospects/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText, dryRun: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not validate CSV.");
        return;
      }
      setPreview(data);
    } catch {
      setError("Network error while validating CSV.");
    } finally {
      setValidating(false);
    }
  };

  const handleCommitImport = async () => {
    setImporting(true);
    setError(null);
    try {
      const res = await fetch("/api/prospects/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText, dryRun: false }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Import failed.");
        return;
      }
      setImportResult(data);
      setPreview(null);
    } catch {
      setError("Network error while importing CSV.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            CSV Import &amp; Export
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Validate prospects before importing into SQLite, or export all tracked leads as RFC-4180 CSV.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <a
            href="/sample-prospects.csv"
            download
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-slate-500" />
            Download Sample CSV
          </a>
          <button
            type="button"
            onClick={() => {
              window.location.href = "/api/prospects/export";
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Export Tracked Prospects
          </button>
        </div>
      </div>

      {/* Upload / Paste Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition-colors hover:border-slate-400 hover:bg-slate-100/70">
            <Upload className="h-6 w-6 text-slate-500" />
            <span className="mt-2 text-sm font-medium text-slate-800">
              {fileName ? `Selected: ${fileName}` : "Click to upload a .csv file"}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Required columns: companyName, industry, city, contactName, role
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Or paste raw CSV text directly
            </label>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setPreview(null);
              }}
              placeholder="companyName,industry,city,contactName,role,suggestedService,status"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {importResult && (
            <div className="flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div>
                  <p className="font-semibold">
                    Import complete: {importResult.importedCount} prospects added.
                  </p>
                  <p className="mt-0.5">
                    Skipped {importResult.duplicateCount} duplicates and{" "}
                    {importResult.errorCount} invalid rows.
                  </p>
                </div>
              </div>
              <Link
                href="/prospects"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
              >
                View Prospects
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={validating || !csvText.trim()}
              onClick={handleValidate}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {validating && <Loader2 className="h-4 w-4 animate-spin" />}
              Validate &amp; Preview CSV
            </button>
          </div>
        </div>
      </div>

      {/* Validation Preview */}
      {preview && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Validation Preview ({preview.totalRows} rows scanned)
              </h2>
              <p className="text-xs text-slate-500">
                <span className="font-medium text-emerald-700">
                  {preview.validCount} ready to import
                </span>{" "}
                ·{" "}
                <span className="font-medium text-amber-700">
                  {preview.duplicateCount} duplicates skipped
                </span>{" "}
                ·{" "}
                <span className="font-medium text-rose-700">
                  {preview.errorCount} invalid
                </span>
              </p>
            </div>

            <button
              type="button"
              disabled={importing || preview.validCount === 0}
              onClick={handleCommitImport}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {importing && <Loader2 className="h-4 w-4 animate-spin" />}
              Import {preview.validCount} Valid Prospects
            </button>
          </div>

          {preview.errorRows.length > 0 && (
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3.5">
              <p className="text-xs font-semibold text-rose-800">
                Validation Errors (these rows will be skipped):
              </p>
              <ul className="mt-2 space-y-1 text-xs text-rose-700">
                {preview.errorRows.map((err) => (
                  <li key={err.rowNumber}>
                    <strong>Row {err.rowNumber}</strong> ({err.companyName}):{" "}
                    {err.errors.join("; ")}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {preview.previewRows.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Company</th>
                    <th className="px-3 py-2">Contact</th>
                    <th className="px-3 py-2">Industry</th>
                    <th className="px-3 py-2">City</th>
                    <th className="px-3 py-2">Suggested Service</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.previewRows.map((r) => (
                    <tr key={r.rowNumber}>
                      <td className="px-3 py-2 tabular-nums text-slate-400">
                        {r.rowNumber}
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        {r.companyName}
                      </td>
                      <td className="px-3 py-2 text-slate-700">{r.contactName}</td>
                      <td className="px-3 py-2 text-slate-600">{r.industry}</td>
                      <td className="px-3 py-2 text-slate-600">{r.city}</td>
                      <td className="px-3 py-2 text-slate-600">
                        {r.suggestedService || "—"}
                      </td>
                      <td className="px-3 py-2 text-slate-700">{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
