import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { messageSaveSchema } from "@/lib/validation";
import { MESSAGE_TYPE_LABELS, type MessageType } from "@/lib/constants";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  try {
    const prospect = await prisma.prospect.findUnique({ where: { id } });
    if (!prospect) {
      return NextResponse.json({ error: "Prospect not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = messageSaveSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const now = new Date();
    const isSent = parsed.data.status === "sent_manually";
    const label = MESSAGE_TYPE_LABELS[parsed.data.type as MessageType] ?? parsed.data.type;

    const message = await prisma.message.create({
      data: {
        prospectId: id,
        type: parsed.data.type,
        subject: parsed.data.subject ?? null,
        content: parsed.data.content,
        generatedBy: parsed.data.generatedBy,
        status: parsed.data.status,
        sentAt: isSent ? now : null,
      },
    });

    await prisma.activity.create({
      data: {
        prospectId: id,
        kind: isSent ? "message_sent" : "message_generated",
        summary: isSent
          ? `${label} marked as manually sent by user.`
          : `${label} saved as ${parsed.data.status} (${parsed.data.generatedBy === "ai" ? "Live AI" : parsed.data.generatedBy === "mock" ? "Demo Mode" : "manual"}).`,
      },
    });

    let updatedProspect = prospect;
    if (isSent && parsed.data.updateProspectOnSend) {
      const nextDate = new Date();
      nextDate.setHours(0, 0, 0, 0);
      nextDate.setDate(nextDate.getDate() + parsed.data.nextFollowUpDays);

      const shouldAdvanceToContacted = ["New", "Researched", "Ready to Contact"].includes(
        prospect.status
      );

      updatedProspect = await prisma.prospect.update({
        where: { id },
        data: {
          lastContactDate: now,
          nextFollowUpDate: nextDate,
          ...(shouldAdvanceToContacted ? { status: "Contacted" } : {}),
        },
      });

      if (shouldAdvanceToContacted) {
        await prisma.activity.create({
          data: {
            prospectId: id,
            kind: "status_change",
            summary: `Pipeline stage auto-updated from ${prospect.status} to Contacted after manual send.`,
          },
        });
      }
    }

    return NextResponse.json({ message, prospect: updatedProspect }, { status: 201 });
  } catch (error) {
    console.error("POST /api/prospects/[id]/messages failed:", error);
    return NextResponse.json({ error: "Failed to save message" }, { status: 500 });
  }
}
