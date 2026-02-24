import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createSchema = z.object({
  doctorId: z.string().min(1),
  leaveType: z.enum(["EL", "CCL"]),
  startDate: z.string(),
  endDate: z.string(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { doctorId, leaveType, startDate, endDate } = parsed.data;

  // Non-admins can only submit for themselves
  if (session.user.role !== "ADMIN" && session.user.doctorId !== doctorId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const request = await prisma.leaveRequest.create({
    data: {
      doctorId,
      leaveType,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      status: "PENDING",
    },
  });

  return NextResponse.json(request, { status: 201 });
}
