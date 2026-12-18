import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { exportProspectsToCsv } from "@/lib/csv";

export async function GET() {
  const prospects = await prisma.prospect.findMany({
    orderBy: { createdAt: "desc" },
  });

  const csv = exportProspectsToCsv(prospects);
  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="outreach-prospects-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
