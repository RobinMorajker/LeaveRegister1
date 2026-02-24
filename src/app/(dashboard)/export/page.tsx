import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ExportPanel } from "@/components/export/export-panel";

export default async function ExportPage() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") redirect("/");

  const count = await prisma.leaveAssignment.count();

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Export Excel</h1>
        <p className="text-gray-500 text-sm">
          Download leave register as an Excel workbook
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <ExportPanel totalAssignments={count} />
      </div>
    </div>
  );
}
