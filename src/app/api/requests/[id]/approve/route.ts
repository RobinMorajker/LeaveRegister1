import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function getDatesInRange(start: Date, end: Date): Date[] {
  const dates: Date[] = [];
  const current = new Date(start);
  while (current <= end) {
    dates.push(new Date(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const request = await prisma.leaveRequest.findUnique({ where: { id } });
  if (!request) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (request.status !== "PENDING") {
    return NextResponse.json({ error: "Request is not pending" }, { status: 400 });
  }

  const dates = getDatesInRange(request.startDate, request.endDate);

  // Create leave assignments for each date (find next available slot)
  const errors: string[] = [];
  for (const date of dates) {
    const startOfDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

    // Check existing assignments for this day
    const existing = await prisma.leaveAssignment.findMany({
      where: { date: startOfDay, leaveType: request.leaveType },
    });

    if (existing.length >= 4) {
      errors.push(
        `No slot available on ${startOfDay.toISOString().split("T")[0]} for ${request.leaveType}`
      );
      continue;
    }

    // Find next available slot
    const usedSlots = existing.map((e) => e.slot);
    const slot = [0, 1, 2, 3].find((s) => !usedSlots.includes(s)) ?? 0;

    try {
      await prisma.leaveAssignment.upsert({
        where: {
          doctorId_date_leaveType: {
            doctorId: request.doctorId,
            date: startOfDay,
            leaveType: request.leaveType,
          },
        },
        update: { slot },
        create: {
          doctorId: request.doctorId,
          date: startOfDay,
          leaveType: request.leaveType,
          slot,
        },
      });
    } catch {
      errors.push(`Failed to create assignment for ${startOfDay.toISOString().split("T")[0]}`);
    }
  }

  await prisma.leaveRequest.update({
    where: { id },
    data: { status: "APPROVED" },
  });

  if (errors.length > 0) {
    return NextResponse.json({
      status: "partial",
      message: "Approved with some slot conflicts",
      errors,
    });
  }

  return NextResponse.json({ status: "ok" });
}
