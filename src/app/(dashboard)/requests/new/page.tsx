import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { NewRequestForm } from "@/components/requests/new-request-form";

export default async function NewRequestPage() {
  const session = await auth();
  const isAdmin = session?.user.role === "ADMIN";

  const doctors = isAdmin
    ? await prisma.doctor.findMany({ orderBy: { name: "asc" } })
    : session?.user.doctorId
    ? await prisma.doctor.findMany({
        where: { id: session.user.doctorId },
      })
    : [];

  return (
    <div className="max-w-lg mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">New Leave Request</h1>
        <p className="text-gray-500 text-sm">Submit a leave request for approval</p>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <NewRequestForm doctors={doctors} isAdmin={isAdmin} />
      </div>
    </div>
  );
}
