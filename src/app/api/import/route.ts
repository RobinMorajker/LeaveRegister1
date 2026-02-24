import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseExcelFile } from "@/lib/import/excel-parser";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  const buffer = new Uint8Array(await file.arrayBuffer());

  let parseResult;
  try {
    parseResult = await parseExcelFile(buffer);
  } catch (err) {
    return NextResponse.json(
      { error: `Failed to parse Excel file: ${err instanceof Error ? err.message : String(err)}` },
      { status: 422 }
    );
  }

  const { assignments, errors, doctorNames } = parseResult;

  // Ensure all doctors exist (create if not)
  const doctorMap = new Map<string, string>();
  for (const name of doctorNames) {
    const doctor = await prisma.doctor.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    doctorMap.set(name, doctor.id);
  }

  // Import assignments
  let imported = 0;
  let skipped = 0;

  for (const a of assignments) {
    const doctorId = doctorMap.get(a.doctorName);
    if (!doctorId) { skipped++; continue; }

    try {
      await prisma.leaveAssignment.upsert({
        where: {
          doctorId_date_leaveType: {
            doctorId,
            date: a.date,
            leaveType: a.leaveType,
          },
        },
        update: { slot: a.slot },
        create: {
          doctorId,
          date: a.date,
          leaveType: a.leaveType,
          slot: a.slot,
        },
      });
      imported++;
    } catch {
      skipped++;
      errors.push(`Conflict importing ${a.doctorName} on ${a.date.toISOString().split("T")[0]}`);
    }
  }

  return NextResponse.json({
    imported,
    skipped,
    errors,
    doctorsCreated: doctorNames.length,
  });
}
