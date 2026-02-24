"use client";

import { useState, useCallback } from "react";
import { isSunday, getDaysInMonth } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface LeaveAssignment {
  id: string;
  doctorId: string;
  doctorName: string;
  leaveType: "EL" | "CCL";
  date: string;
  slot: number;
}

interface CalendarGridProps {
  year: number;
  month: number;
  assignments: LeaveAssignment[];
  isAdmin: boolean;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function CalendarGrid({ year, month, assignments, isAdmin }: CalendarGridProps) {
  const [selectedType, setSelectedType] = useState<"EL" | "CCL">("EL");

  const days = getDaysInMonth(year, month);

  const getAssignmentsForDay = useCallback(
    (date: Date, leaveType: "EL" | "CCL") => {
      const dateStr = date.toISOString().split("T")[0];
      return assignments
        .filter(
          (a) =>
            a.leaveType === leaveType &&
            a.date.startsWith(dateStr)
        )
        .sort((a, b) => a.slot - b.slot);
    },
    [assignments]
  );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
        <h2 className="text-lg font-semibold text-gray-900">
          {MONTH_NAMES[month]} {year}
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedType("EL")}
            className={cn(
              "px-4 py-1.5 rounded-full text-sm font-medium transition-colors",
              selectedType === "EL"
                ? "bg-green-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            )}
          >
            EL
          </button>
          <button
            onClick={() => setSelectedType("CCL")}
            className={cn(
              "px-4 py-1.5 rounded-full text-sm font-medium transition-colors",
              selectedType === "CCL"
                ? "bg-purple-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            )}
          >
            CCL
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 px-4 py-2 border-b border-gray-100 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-yellow-100 border border-yellow-300 inline-block"></span>
          Sunday
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-green-100 border border-green-300 inline-block"></span>
          {selectedType === "EL" ? "EL assigned" : "CCL assigned"}
        </span>
        {isAdmin && (
          <span className="text-gray-400">Max 4 doctors per day per leave type</span>
        )}
      </div>

      {/* Calendar Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 w-20">Date</th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 w-12">Day</th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Slot 1</th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Slot 2</th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Slot 3</th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Slot 4</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {days.map((day) => {
              const sunday = isSunday(day);
              const dayAssignments = getAssignmentsForDay(day, selectedType);
              const slots = [0, 1, 2, 3].map((slot) =>
                dayAssignments.find((a) => a.slot === slot)
              );

              return (
                <tr
                  key={day.toISOString()}
                  className={cn(
                    "hover:bg-gray-50 transition-colors",
                    sunday ? "bg-yellow-50" : ""
                  )}
                >
                  <td className="px-3 py-2 font-medium text-gray-800">
                    {day.getUTCDate()}
                  </td>
                  <td className="px-3 py-2 text-gray-500 text-xs">
                    {day.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })}
                  </td>
                  {slots.map((assignment, idx) => (
                    <td key={idx} className="px-3 py-2">
                      {assignment ? (
                        <span
                          className={cn(
                            "inline-block px-2 py-0.5 rounded text-xs font-medium",
                            selectedType === "EL"
                              ? "bg-green-100 text-green-800"
                              : "bg-purple-100 text-purple-800"
                          )}
                        >
                          {assignment.doctorName}
                        </span>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
