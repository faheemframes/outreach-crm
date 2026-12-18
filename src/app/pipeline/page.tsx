"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Loader2, Calendar, GripVertical, RefreshCw } from "lucide-react";
import {
  OUTREACH_STATUSES,
  STATUS_COLORS,
  type OutreachStatus,
} from "@/lib/constants";
import { formatDate, classifyFollowUp, cn } from "@/lib/utils";
import { FictionalBadge } from "@/components/StatusBadge";

interface PipelineProspect {
  id: string;
  companyName: string;
  contactName: string;
  role: string;
  industry: string;
  city: string;
  suggestedService: string;
  status: string;
  nextFollowUpDate: string | null;
  isFictional: boolean;
}

export default function PipelinePage() {
  const [prospects, setProspects] = useState<PipelineProspect[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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

  const moveProspect = async (prospectId: string, newStatus: OutreachStatus) => {
    const target = prospects.find((p) => p.id === prospectId);
    if (!target || target.status === newStatus) return;

    const previous = prospects;
    setProspects((prev) =>
      prev.map((p) => (p.id === prospectId ? { ...p, status: newStatus } : p))
    );
    setUpdatingId(prospectId);

    try {
      const res = await fetch(`/api/prospects/${prospectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Update failed");
    } catch {
      setProspects(previous);
      alert("Could not move prospect. Please try again.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Outreach Pipeline
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Drag cards between stages or use the quick stage selector. Every move persists to SQLite.
          </p>
        </div>

        <button
          type="button"
          onClick={loadProspects}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Board
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading pipeline board...
        </div>
      ) : (
        <div className="pipeline-scroll -mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex min-w-max gap-3.5">
            {OUTREACH_STATUSES.map((stage) => {
              const items = prospects.filter((p) => p.status === stage);
              const colors = STATUS_COLORS[stage];
              const isOver = dragOverStage === stage;

              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStage(stage);
                  }}
                  onDragLeave={() => setDragOverStage(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverStage(null);
                    const id = e.dataTransfer.getData("text/plain") || draggingId;
                    if (id) moveProspect(id, stage);
                    setDraggingId(null);
                  }}
                  className={cn(
                    "flex w-68 shrink-0 flex-col rounded-xl border border-slate-200 border-t-4 bg-slate-100/70 transition-colors",
                    colors.columnBorder,
                    isOver && "border-slate-400 bg-blue-50/60"
                  )}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between px-3 py-2.5">
                    <span className="text-xs font-semibold text-slate-800">
                      {stage}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600 shadow-2xs">
                      {items.length}
                    </span>
                  </div>

                  {/* Cards */}
                  <div className="flex min-h-[280px] flex-1 flex-col gap-2.5 p-2.5 pt-0">
                    {items.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-300/70 p-4 text-center text-[11px] text-slate-400">
                        Drop prospect here
                      </div>
                    ) : (
                      items.map((p) => {
                        const bucket = classifyFollowUp(p.nextFollowUpDate, p.status);
                        return (
                          <div
                            key={p.id}
                            draggable
                            onDragStart={(e) => {
                              setDraggingId(p.id);
                              e.dataTransfer.setData("text/plain", p.id);
                            }}
                            onDragEnd={() => {
                              setDraggingId(null);
                              setDragOverStage(null);
                            }}
                            className={cn(
                              "group cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-2xs transition-all hover:border-slate-300 hover:shadow-xs active:cursor-grabbing",
                              draggingId === p.id && "opacity-50",
                              updatingId === p.id && "ring-1 ring-blue-400"
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/prospects/${p.id}`}
                                className="text-xs font-semibold leading-snug text-slate-900 hover:text-blue-700 hover:underline"
                              >
                                {p.companyName}
                              </Link>
                              <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-slate-500" />
                            </div>

                            <p className="mt-1 truncate text-[11px] text-slate-600">
                              {p.contactName} · {p.city}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-1">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                {p.industry}
                              </span>
                              {p.isFictional && <FictionalBadge />}
                            </div>

                            {p.suggestedService && (
                              <p className="mt-2 truncate text-[10px] font-medium text-indigo-700">
                                {p.suggestedService}
                              </p>
                            )}

                            {p.nextFollowUpDate && (
                              <div
                                className={cn(
                                  "mt-2 flex items-center gap-1 text-[10px] font-medium",
                                  bucket === "overdue"
                                    ? "text-rose-700"
                                    : bucket === "today"
                                      ? "text-amber-700"
                                      : "text-slate-500"
                                )}
                              >
                                <Calendar className="h-3 w-3" />
                                {formatDate(p.nextFollowUpDate)}
                              </div>
                            )}

                            {/* Accessible stage switcher */}
                            <select
                              value={p.status}
                              onChange={(e) =>
                                moveProspect(p.id, e.target.value as OutreachStatus)
                              }
                              aria-label={`Change stage for ${p.companyName}`}
                              className="mt-2.5 w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 focus:border-slate-900 focus:outline-none"
                            >
                              {OUTREACH_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  → {st}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
