import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateExcel } from "@/lib/export/excel-generator";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get("year") ?? "2026", 10);

  const [doctors, assignments] = await Promise.all([
    prisma.doctor.findMany({ orderBy: { name: "asc" } }),
    prisma.leaveAssignment.findMany({
      where: {
        date: {
          gte: new Date(Date.UTC(year, 0, 1)),
          lte: new Date(Date.UTC(year, 11, 31)),
        },
      },
      include: { doctor: true },
      orderBy: [{ date: "asc" }, { leaveType: "asc" }, { slot: "asc" }],
    }),
  ]);

  const serializedAssignments = assignments.map((a) => ({
    doctorName: a.doctor.name,
    date: a.date,
    leaveType: a.leaveType as "EL" | "CCL",
    slot: a.slot,
  }));

  const buffer = await generateExcel(doctors, serializedAssignments, year);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="LeaveRegister_${year}.xlsx"`,
    },
  });
}
