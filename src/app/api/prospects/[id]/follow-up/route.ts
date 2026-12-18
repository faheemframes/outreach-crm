import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { followUpActionSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  try {
    const existing = await prisma.prospect.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Prospect not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = followUpActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { action, note, nextFollowUpDate, status } = parsed.data;
    const now = new Date();

    let newStatus = status ?? existing.status;
    let activityKind = "follow_up_updated";
    let activitySummary = note || "Follow-up schedule updated.";

    if (action === "mark_replied") {
      newStatus = status ?? "Replied";
      activityKind = "response_received";
      activitySummary = note
        ? `Response recorded: ${note}`
        : `Prospect marked as ${newStatus}.`;
    } else if (action === "log_follow_up") {
      activityKind = "message_sent";
      activitySummary = note
        ? `Manual follow-up logged: ${note}`
        : "Manual follow-up completed.";
    }

    const prospect = await prisma.prospect.update({
      where: { id },
      data: {
        status: newStatus,
        ...(action === "log_follow_up" || action === "mark_replied"
          ? { lastContactDate: now }
          : {}),
        ...(nextFollowUpDate !== undefined ? { nextFollowUpDate } : {}),
        ...(note ? { nextActionNote: note } : {}),
        activities: {
          create: {
            kind: activityKind,
            summary: activitySummary,
          },
        },
      },
      include: {
        messages: { orderBy: { createdAt: "desc" } },
        activities: { orderBy: { createdAt: "desc" } },
      },
    });

    return NextResponse.json({ prospect });
  } catch (error) {
    console.error("POST /api/prospects/[id]/follow-up failed:", error);
    return NextResponse.json({ error: "Failed to update follow-up" }, { status: 500 });
  }
}
