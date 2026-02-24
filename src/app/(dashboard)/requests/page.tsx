import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { RequestStatusBadge } from "@/components/requests/request-status-badge";
import { RequestActions } from "@/components/requests/request-actions";
import { formatDate } from "@/lib/utils";

export default async function RequestsPage() {
  const session = await auth();
  const isAdmin = session?.user.role === "ADMIN";

  const requests = await prisma.leaveRequest.findMany({
    where: isAdmin ? {} : { doctorId: session?.user.doctorId ?? "" },
    include: { doctor: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leave Requests</h1>
          <p className="text-gray-500 text-sm">
            {isAdmin ? "All leave requests" : "Your leave requests"}
          </p>
        </div>
        <Link
          href="/requests/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + New Request
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {requests.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p className="font-medium">No requests found</p>
            <p className="text-sm mt-1">Create a new leave request to get started.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {isAdmin && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Doctor</th>
                )}
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Start Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">End Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Submitted</th>
                {isAdmin && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-gray-50">
                  {isAdmin && (
                    <td className="px-4 py-3 font-medium text-gray-900">{req.doctor.name}</td>
                  )}
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                      req.leaveType === "EL"
                        ? "bg-green-100 text-green-800"
                        : "bg-purple-100 text-purple-800"
                    }`}>
                      {req.leaveType}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{formatDate(req.startDate)}</td>
                  <td className="px-4 py-3 text-gray-700">{formatDate(req.endDate)}</td>
                  <td className="px-4 py-3">
                    <RequestStatusBadge status={req.status} />
                  </td>
                  <td className="px-4 py-3 text-gray-500">{formatDate(req.createdAt)}</td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <RequestActions
                        requestId={req.id}
                        status={req.status}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
