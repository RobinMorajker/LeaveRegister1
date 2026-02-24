"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface RequestActionsProps {
  requestId: string;
  status: string;
}

export function RequestActions({ requestId, status }: RequestActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const performAction = async (action: "approve" | "cancel") => {
    setLoading(true);
    try {
      const res = await fetch(`/api/requests/${requestId}/${action}`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Action failed");
      } else {
        router.refresh();
      }
    } catch {
      alert("Network error");
    } finally {
      setLoading(false);
    }
  };

  if (status === "PENDING") {
    return (
      <div className="flex gap-2">
        <button
          onClick={() => performAction("approve")}
          disabled={loading}
          className="text-xs px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 transition-colors"
        >
          Approve
        </button>
        <button
          onClick={() => performAction("cancel")}
          disabled={loading}
          className="text-xs px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 transition-colors"
        >
          Cancel
        </button>
      </div>
    );
  }

  if (status === "APPROVED") {
    return (
      <button
        onClick={() => performAction("cancel")}
        disabled={loading}
        className="text-xs px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 disabled:opacity-50 transition-colors"
      >
        Cancel
      </button>
    );
  }

  return <span className="text-gray-400 text-xs">—</span>;
}
