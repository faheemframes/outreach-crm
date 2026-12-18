import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { prospectUpdateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  const prospect = await prisma.prospect.findUnique({
    where: { id },
    include: {
      messages: { orderBy: { createdAt: "desc" } },
      activities: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!prospect) {
    return NextResponse.json({ error: "Prospect not found" }, { status: 404 });
  }

  return NextResponse.json({ prospect });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  try {
    const existing = await prisma.prospect.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Prospect not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = prospectUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const statusChanged =
      parsed.data.status !== undefined && parsed.data.status !== existing.status;

    const prospect = await prisma.prospect.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(statusChanged
          ? {
              activities: {
                create: {
                  kind: "status_change",
                  summary: `Pipeline stage updated from ${existing.status} to ${parsed.data.status}.`,
                },
              },
            }
          : {}),
      },
      include: {
        messages: { orderBy: { createdAt: "desc" } },
        activities: { orderBy: { createdAt: "desc" } },
      },
    });

    return NextResponse.json({ prospect });
  } catch (error) {
    console.error("PATCH /api/prospects/[id] failed:", error);
    return NextResponse.json({ error: "Failed to update prospect" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;

  try {
    const existing = await prisma.prospect.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Prospect not found" }, { status: 404 });
    }

    await prisma.prospect.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/prospects/[id] failed:", error);
    return NextResponse.json({ error: "Failed to delete prospect" }, { status: 500 });
  }
}
