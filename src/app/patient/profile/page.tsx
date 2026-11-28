"use client";

import React, { useEffect, useState } from "react";
import { PatientShell } from "@/components/PatientShell";
import { useToast } from "@/components/ToastProvider";
import { Save } from "lucide-react";

export default function PatientProfilePage() {
  const { notify } = useToast();
  const [patient, setPatient] = useState<any>(null);

  useEffect(() => {
    fetch("/api/patient/profile")
      .then((r) => r.json())
      .then((j) => setPatient(j.patient));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/patient/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: patient.fullName,
        age: patient.age,
        gender: patient.gender,
        city: patient.city,
        state: patient.state,
        emergencyContact: patient.emergencyContact,
      }),
    });
    if (res.ok) notify("Patient profile updated.", "success");
    else notify("Failed to save profile.", "error");
  };

  if (!patient) return <div className="p-8 text-sm text-slate-500">Loading profile...</div>;

  return (
    <PatientShell patientName={patient.fullName} city={`${patient.city}, ${patient.state}`}>
      <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Patient Profile</h1>
          <p className="text-xs text-slate-500">{patient.user?.email} • {patient.user?.phone}</p>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              value={patient.fullName}
              onChange={(e) => setPatient({ ...patient, fullName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
            <input
              type="number"
              value={patient.age}
              onChange={(e) => setPatient({ ...patient, age: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
            <input
              value={patient.city}
              onChange={(e) => setPatient({ ...patient, city: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
            <input
              value={patient.state}
              onChange={(e) => setPatient({ ...patient, state: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact</label>
            <input
              value={patient.emergencyContact || ""}
              onChange={(e) => setPatient({ ...patient, emergencyContact: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
            >
              <Save className="h-4 w-4" /> Save Profile
            </button>
          </div>
        </form>
      </div>
    </PatientShell>
  );
}
