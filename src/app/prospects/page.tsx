"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Download,
  Upload,
  Pencil,
  Trash2,
  ExternalLink,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  SERVICE_CATALOG,
  CONTACT_CHANNELS,
  INDUSTRIES,
  OUTREACH_STATUSES,
} from "@/lib/constants";
import { formatDate, safeUrl, classifyFollowUp } from "@/lib/utils";
import { StatusBadge, FictionalBadge } from "@/components/StatusBadge";
import {
  ProspectFormModal,
  type ProspectFormData,
} from "@/components/ProspectFormModal";

interface ProspectRow extends ProspectFormData {
  id: string;
  isFictional: boolean;
  _count?: { messages: number; activities: number };
}

export default function ProspectsPage() {
  const [prospects, setProspects] = useState<ProspectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [industryFilter, setIndustryFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [channelFilter, setChannelFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProspectRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchProspects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (industryFilter !== "all") params.set("industry", industryFilter);
      if (serviceFilter !== "all") params.set("service", serviceFilter);
      if (channelFilter !== "all") params.set("channel", channelFilter);

      const res = await fetch(`/api/prospects?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load prospects");
      setProspects(data.prospects);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load prospects");
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, industryFilter, serviceFilter, channelFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchProspects, 150);
    return () => clearTimeout(timer);
  }, [fetchProspects]);

  const handleDelete = async (prospect: ProspectRow) => {
    const confirmed = window.confirm(
      `Delete "${prospect.companyName}" (${prospect.contactName}) and all its message history?`
    );
    if (!confirmed) return;

    setDeletingId(prospect.id);
    try {
      const res = await fetch(`/api/prospects/${prospect.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setProspects((prev) => prev.filter((p) => p.id !== prospect.id));
    } catch {
      alert("Could not delete prospect. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setIndustryFilter("all");
    setServiceFilter("all");
    setChannelFilter("all");
  };

  const hasFilters =
    query ||
    statusFilter !== "all" ||
    industryFilter !== "all" ||
    serviceFilter !== "all" ||
    channelFilter !== "all";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Prospects
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Research accounts, track problem hypotheses, and manage manual LinkedIn outreach.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              window.location.href = "/api/prospects/export";
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-slate-500" />
            Export CSV
          </button>
          <Link
            href="/import-export"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-4 w-4 text-slate-500" />
            Import CSV
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Add Prospect
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, contact, city, problem..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {OUTREACH_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none"
          >
            <option value="all">All Industries</option>
            {INDUSTRIES.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none"
          >
            <option value="all">All Services</option>
            {SERVICE_CATALOG.map((svc) => (
              <option key={svc} value={svc}>
                {svc}
              </option>
            ))}
          </select>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none"
          >
            <option value="all">All Channels</option>
            {CONTACT_CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{prospects.length}</strong>{" "}
            {prospects.length === 1 ? "prospect" : "prospects"}
          </span>
          <div className="flex items-center gap-3">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-medium text-slate-700 hover:text-slate-900"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={fetchProspects}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading prospects...
          </div>
        ) : error ? (
          <div className="py-12 text-center text-sm text-rose-600">{error}</div>
        ) : prospects.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-slate-700">No matching prospects</p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing your filters or add a new prospect manually.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Prospect
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Company &amp; Location</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Industry</th>
                  <th className="px-4 py-3">Suggested Service</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Follow-Up</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prospects.map((p) => {
                  const followBucket = classifyFollowUp(p.nextFollowUpDate, p.status);
                  const linkedinHref = safeUrl(p.linkedinUrl);

                  return (
                    <tr key={p.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/prospects/${p.id}`}
                          className="font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                        >
                          {p.companyName}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-slate-500">{p.city}</span>
                          {p.isFictional && <FictionalBadge />}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-slate-800">{p.contactName}</span>
                          {linkedinHref && (
                            <a
                              href={linkedinHref}
                              target="_blank"
                              rel="noreferrer"
                              title="Open LinkedIn profile in new tab"
                              className="text-slate-400 hover:text-blue-600"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">{p.role}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {p.industry}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {p.suggestedService || <span className="text-slate-400">Unassigned</span>}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {p.contactChannel}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <span
                          className={
                            followBucket === "overdue"
                              ? "font-medium text-rose-700"
                              : followBucket === "today"
                                ? "font-medium text-amber-700"
                                : "text-slate-600"
                          }
                        >
                          {formatDate(p.nextFollowUpDate)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/prospects/${p.id}`}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Open
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(p);
                              setModalOpen(true);
                            }}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Edit prospect"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === p.id}
                            onClick={() => handleDelete(p)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                            title="Delete prospect"
                          >
                            {deletingId === p.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ProspectFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => fetchProspects()}
        initialData={editing}
      />
    </div>
  );
}
