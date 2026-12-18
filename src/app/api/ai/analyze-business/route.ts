import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { analyzeBusinessObservation } from "@/lib/ai";
import { analyzeRequestSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = analyzeRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const analysis = await analyzeBusinessObservation({
      companyName: parsed.data.companyName,
      industry: parsed.data.industry,
      role: parsed.data.role,
      city: parsed.data.city,
      businessObservation: parsed.data.businessObservation,
    });

    if (parsed.data.applyToProspect && parsed.data.prospectId) {
      await prisma.prospect.update({
        where: { id: parsed.data.prospectId },
        data: {
          businessObservation: parsed.data.businessObservation,
          identifiedProblem: analysis.primaryProblem,
          suggestedService: analysis.suggestedService,
          analysisReasoning: analysis.reasoning,
          isHypothesis: true,
          activities: {
            create: {
              kind: "analysis_run",
              summary: `AI Business Analysis (${analysis.mode === "ai" ? "Live AI" : "Demo Mode"}) suggested ${analysis.suggestedService} as a hypothesis requiring validation.`,
            },
          },
        },
      });
    }

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("POST /api/ai/analyze-business failed:", error);
    return NextResponse.json({ error: "Failed to analyze business observation" }, { status: 500 });
  }
}
