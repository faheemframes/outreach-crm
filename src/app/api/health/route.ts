import { NextResponse } from "next/server";
import { getAiConfigStatus } from "@/lib/ai";

export async function GET() {
  return NextResponse.json({
    ok: true,
    ai: getAiConfigStatus(),
    timestamp: new Date().toISOString(),
  });
}
