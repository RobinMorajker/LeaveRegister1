import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { DoctorsList } from "@/components/doctors/doctors-list";

export default async function DoctorsPage() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") redirect("/");

  const doctors = await prisma.doctor.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { leaveAssignments: true, leaveRequests: true },
      },
    },
  });

  const serialized = doctors.map((d) => ({
    id: d.id,
    name: d.name,
    assignmentCount: d._count.leaveAssignments,
    requestCount: d._count.leaveRequests,
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Doctors</h1>
        <p className="text-gray-500 text-sm">Manage doctor records</p>
      </div>
      <DoctorsList doctors={serialized} />
    </div>
  );
}
