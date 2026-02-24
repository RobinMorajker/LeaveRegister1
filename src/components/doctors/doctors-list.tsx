"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Doctor {
  id: string;
  name: string;
  assignmentCount: number;
  requestCount: number;
}

interface DoctorsListProps {
  doctors: Doctor[];
}

export function DoctorsList({ doctors: initialDoctors }: DoctorsListProps) {
  const router = useRouter();
  const [doctors, setDoctors] = useState(initialDoctors);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addDoctor = async () => {
    if (!newName.trim()) return;
    setLoading(true);
    setError(null);
    const res = await fetch("/api/doctors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to add doctor");
    } else {
      setNewName("");
      setShowAddForm(false);
      router.refresh();
    }
  };

  const updateDoctor = async (id: string) => {
    if (!editName.trim()) return;
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/doctors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName.trim() }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to update doctor");
    } else {
      setEditId(null);
      router.refresh();
    }
  };

  const deleteDoctor = async (id: string, name: string) => {
    if (!confirm(`Delete ${name}? This will also remove their leave assignments.`)) return;
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/doctors/${id}`, { method: "DELETE" });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to delete doctor");
    } else {
      setDoctors((prev) => prev.filter((d) => d.id !== id));
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <span className="text-sm text-gray-500">{doctors.length} doctors</span>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            + Add Doctor
          </button>
        </div>

        {showAddForm && (
          <div className="p-4 border-b border-gray-200 bg-blue-50">
            <div className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Dr. Smith"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                onKeyDown={(e) => e.key === "Enter" && addDoctor()}
              />
              <button
                onClick={addDoctor}
                disabled={loading || !newName.trim()}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                Add
              </button>
              <button
                onClick={() => { setShowAddForm(false); setNewName(""); }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">Name should be prefixed with "Dr."</p>
          </div>
        )}

        {doctors.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p className="font-medium">No doctors added yet</p>
            <p className="text-sm mt-1">Add a doctor to get started.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Name</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Assignments</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Requests</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {doctors.map((doc) => (
                <tr key={doc.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    {editId === doc.id ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="px-2 py-1 border border-blue-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") updateDoctor(doc.id);
                          if (e.key === "Escape") setEditId(null);
                        }}
                        autoFocus
                      />
                    ) : (
                      <span className="font-medium text-gray-900">{doc.name}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{doc.assignmentCount}</td>
                  <td className="px-4 py-3 text-gray-600">{doc.requestCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      {editId === doc.id ? (
                        <>
                          <button
                            onClick={() => updateDoctor(doc.id)}
                            disabled={loading}
                            className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditId(null)}
                            className="text-xs px-3 py-1 border border-gray-300 rounded text-gray-600 hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => { setEditId(doc.id); setEditName(doc.name); }}
                            className="text-xs px-3 py-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteDoctor(doc.id, doc.name)}
                            disabled={loading}
                            className="text-xs px-3 py-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
