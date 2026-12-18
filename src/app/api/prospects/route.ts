import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { prospectCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";
  const industry = searchParams.get("industry")?.trim() || "";
  const channel = searchParams.get("channel")?.trim() || "";
  const service = searchParams.get("service")?.trim() || "";

  const where: Record<string, unknown> = {};

  if (status && status !== "all") where.status = status;
  if (industry && industry !== "all") where.industry = industry;
  if (channel && channel !== "all") where.contactChannel = channel;
  if (service && service !== "all") where.suggestedService = service;

  if (q) {
    where.OR = [
      { companyName: { contains: q } },
      { contactName: { contains: q } },
      { city: { contains: q } },
      { industry: { contains: q } },
      { role: { contains: q } },
      { identifiedProblem: { contains: q } },
      { suggestedService: { contains: q } },
    ];
  }

  const prospects = await prisma.prospect.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: { messages: true, activities: true },
      },
    },
  });

  return NextResponse.json({ prospects });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = prospectCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const prospect = await prisma.prospect.create({
      data: {
        ...parsed.data,
        activities: {
          create: {
            kind: "created",
            summary: `Prospect added manually (status: ${parsed.data.status}).`,
          },
        },
      },
      include: {
        messages: true,
        activities: true,
      },
    });

    return NextResponse.json({ prospect }, { status: 201 });
  } catch (error) {
    console.error("POST /api/prospects failed:", error);
    return NextResponse.json({ error: "Failed to create prospect" }, { status: 500 });
  }
}
