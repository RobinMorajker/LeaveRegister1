import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1, "Name required"),
});

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const doctors = await prisma.doctor.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(doctors);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  try {
    const doctor = await prisma.doctor.create({
      data: { name: parsed.data.name },
    });
    return NextResponse.json(doctor, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Doctor name must be unique" }, { status: 409 });
  }
}
