import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CalendarGrid } from "@/components/calendar/calendar-grid";
import { MonthNavigator } from "@/components/calendar/month-navigator";

interface PageProps {
  searchParams: Promise<{ month?: string; year?: string }>;
}

export default async function HomePage({ searchParams }: PageProps) {
  const session = await auth();
  const params = await searchParams;

  const now = new Date();
  const year = parseInt(params.year ?? String(now.getFullYear()), 10);
  const month = parseInt(params.month ?? String(now.getMonth()), 10);

  const startOfMonth = new Date(Date.UTC(year, month, 1));
  const endOfMonth = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59));

  const assignments = await prisma.leaveAssignment.findMany({
    where: {
      date: { gte: startOfMonth, lte: endOfMonth },
    },
    include: { doctor: true },
    orderBy: [{ date: "asc" }, { leaveType: "asc" }, { slot: "asc" }],
  });

  const serialized = assignments.map((a) => ({
    id: a.id,
    doctorId: a.doctorId,
    doctorName: a.doctor.name,
    leaveType: a.leaveType as "EL" | "CCL",
    date: a.date.toISOString(),
    slot: a.slot,
  }));

  const isAdmin = session?.user.role === "ADMIN";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leave Calendar</h1>
          <p className="text-gray-500 text-sm">EL & CCL Distribution 2026</p>
        </div>
        <MonthNavigator year={year} month={month} />
      </div>

      <CalendarGrid
        year={year}
        month={month}
        assignments={serialized}
        isAdmin={isAdmin}
      />
    </div>
  );
}
