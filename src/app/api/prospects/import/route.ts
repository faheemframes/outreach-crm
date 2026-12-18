import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseAndValidateProspectCsv } from "@/lib/csv";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { csvText?: string; dryRun?: boolean };
    const csvText = body.csvText?.trim() || "";
    const dryRun = body.dryRun !== false;

    if (!csvText) {
      return NextResponse.json({ error: "CSV content is empty." }, { status: 400 });
    }

    const result = parseAndValidateProspectCsv(csvText);

    if (result.totalRows === 0) {
      return NextResponse.json(
        { error: "No data rows found in CSV. Ensure the first row contains column headers." },
        { status: 400 }
      );
    }

    // Check duplicates against existing DB records
    const existing = await prisma.prospect.findMany({
      select: { companyName: true, contactName: true },
    });
    const existingKeys = new Set(
      existing.map((p) => `${p.companyName.toLowerCase()}::${p.contactName.toLowerCase()}`)
    );

    const duplicates: Array<{ rowNumber: number; companyName: string; contactName: string }> = [];
    const newRows = result.validRows.filter((row) => {
      const key = `${row.data.companyName.toLowerCase()}::${row.data.contactName.toLowerCase()}`;
      if (existingKeys.has(key)) {
        duplicates.push({
          rowNumber: row.rowNumber,
          companyName: row.data.companyName,
          contactName: row.data.contactName,
        });
        return false;
      }
      return true;
    });

    if (dryRun) {
      return NextResponse.json({
        dryRun: true,
        totalRows: result.totalRows,
        validCount: newRows.length,
        duplicateCount: duplicates.length,
        errorCount: result.errorRows.length,
        previewRows: newRows.slice(0, 25).map((r) => ({
          rowNumber: r.rowNumber,
          companyName: r.data.companyName,
          contactName: r.data.contactName,
          industry: r.data.industry,
          city: r.data.city,
          status: r.data.status,
          suggestedService: r.data.suggestedService,
        })),
        duplicates,
        errorRows: result.errorRows,
      });
    }

    // Commit valid non-duplicate rows
    const createdIds: string[] = [];
    for (const row of newRows) {
      const created = await prisma.prospect.create({
        data: {
          ...row.data,
          activities: {
            create: {
              kind: "imported",
              summary: `Imported from CSV (row ${row.rowNumber}).`,
            },
          },
        },
        select: { id: true },
      });
      createdIds.push(created.id);
    }

    return NextResponse.json({
      dryRun: false,
      importedCount: createdIds.length,
      duplicateCount: duplicates.length,
      errorCount: result.errorRows.length,
      errorRows: result.errorRows,
    });
  } catch (error) {
    console.error("POST /api/prospects/import failed:", error);
    return NextResponse.json({ error: "Failed to process CSV import" }, { status: 500 });
  }
}
