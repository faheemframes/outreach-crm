import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateDashboardMetrics } from "@/lib/metrics";
import { getAiConfigStatus } from "@/lib/ai";

export async function GET() {
  const prospects = await prisma.prospect.findMany({
    orderBy: { updatedAt: "desc" },
  });

  const metrics = calculateDashboardMetrics(prospects);
  const recentActivities = await prisma.activity.findMany({
    take: 8,
    orderBy: { createdAt: "desc" },
    include: {
      prospect: {
        select: { id: true, companyName: true, contactName: true, isFictional: true },
      },
    },
  });

  return NextResponse.json({
    metrics,
    recentActivities,
    ai: getAiConfigStatus(),
  });
}
