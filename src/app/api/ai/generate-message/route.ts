import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateOutreachMessage } from "@/lib/ai";
import { generateMessageRequestSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = generateMessageRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const prospect = await prisma.prospect.findUnique({
      where: { id: parsed.data.prospectId },
    });

    if (!prospect) {
      return NextResponse.json({ error: "Prospect not found" }, { status: 404 });
    }

    const generated = await generateOutreachMessage({
      companyName: prospect.companyName,
      industry: prospect.industry,
      city: prospect.city,
      contactName: prospect.contactName,
      role: prospect.role,
      businessObservation: prospect.businessObservation,
      identifiedProblem: prospect.identifiedProblem,
      suggestedService: prospect.suggestedService,
      type: parsed.data.type,
      tone: parsed.data.tone,
    });

    return NextResponse.json({ generated });
  } catch (error) {
    console.error("POST /api/ai/generate-message failed:", error);
    return NextResponse.json({ error: "Failed to generate message" }, { status: 500 });
  }
}
