import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { messagePatchSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string; messageId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id, messageId } = await context.params;

  try {
    const existing = await prisma.message.findFirst({
      where: { id: messageId, prospectId: id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = messagePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const markingSent =
      parsed.data.status === "sent_manually" && existing.status !== "sent_manually";
    const now = new Date();

    const message = await prisma.message.update({
      where: { id: messageId },
      data: {
        ...(parsed.data.content !== undefined ? { content: parsed.data.content } : {}),
        ...(parsed.data.subject !== undefined ? { subject: parsed.data.subject } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(markingSent ? { sentAt: now } : {}),
      },
    });

    if (markingSent) {
      const prospect = await prisma.prospect.findUnique({ where: { id } });
      await prisma.activity.create({
        data: {
          prospectId: id,
          kind: "message_sent",
          summary: `Draft message (${existing.type}) marked as manually sent.`,
        },
      });

      if (prospect && parsed.data.updateProspectOnSend) {
        const nextDate = new Date();
        nextDate.setHours(0, 0, 0, 0);
        nextDate.setDate(nextDate.getDate() + parsed.data.nextFollowUpDays);
        const shouldAdvance = ["New", "Researched", "Ready to Contact"].includes(prospect.status);
        await prisma.prospect.update({
          where: { id },
          data: {
            lastContactDate: now,
            nextFollowUpDate: nextDate,
            ...(shouldAdvance ? { status: "Contacted" } : {}),
          },
        });
      }
    }

    return NextResponse.json({ message });
  } catch (error) {
    console.error("PATCH /api/prospects/[id]/messages/[messageId] failed:", error);
    return NextResponse.json({ error: "Failed to update message" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id, messageId } = await context.params;
  const existing = await prisma.message.findFirst({
    where: { id: messageId, prospectId: id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }
  await prisma.message.delete({ where: { id: messageId } });
  return NextResponse.json({ deleted: true, id: messageId });
}
