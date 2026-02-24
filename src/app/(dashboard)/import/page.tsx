import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ImportForm } from "@/components/import/import-form";

export default async function ImportPage() {
  const session = await auth();
  if (session?.user.role !== "ADMIN") redirect("/");

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Import Excel</h1>
        <p className="text-gray-500 text-sm">
          Import leave assignments from the original Excel workbook (EL_Distribution_2026.xlsm)
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <ImportForm />
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
        <h3 className="font-semibold mb-2">Import Notes</h3>
        <ul className="list-disc list-inside space-y-1 text-blue-700">
          <li>Supports .xlsx and .xlsm files</li>
          <li>Each worksheet should be named after a month (January, February, ...)</li>
          <li>Doctors will be created automatically if they do not exist</li>
          <li>Existing assignments will be updated (upserted)</li>
          <li>Max 4 doctors per leave type per day (slots 0-3)</li>
        </ul>
      </div>
    </div>
  );
}
