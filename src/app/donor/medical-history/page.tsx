"use client";

import React, { useEffect, useState } from "react";
import { DonorShell } from "@/components/DonorShell";
import { StatusBadge, formatBloodGroup } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { Save } from "lucide-react";

export default function DonorMedicalHistoryPage() {
  const { notify } = useToast();
  const [donor, setDonor] = useState<any>(null);
  const [form, setForm] = useState({
    medicalHistorySummary: "",
    existingConditions: "",
    medicationDetails: "",
    personalHabits: "",
    allergies: "",
  });

  useEffect(() => {
    fetch("/api/donor/profile")
      .then((r) => r.json())
      .then((j) => {
        setDonor(j.donor);
        if (j.donor?.medicalHistory) {
          setForm({
            medicalHistorySummary: j.donor.medicalHistory.medicalHistorySummary || "",
            existingConditions: j.donor.medicalHistory.existingConditions || "",
            medicationDetails: j.donor.medicalHistory.medicationDetails || "",
            personalHabits: j.donor.medicalHistory.personalHabits || "",
            allergies: j.donor.medicalHistory.allergies || "",
          });
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/donor/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) notify("Medical history updated securely.", "success");
    else notify("Failed to update medical history.", "error");
  };

  if (!donor) return <div className="p-8 text-sm text-slate-500">Loading medical history...</div>;

  return (
    <DonorShell donorName={donor.fullName} bloodGroupLabel={formatBloodGroup(donor.bloodGroup)}>
      <div className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Confidential Medical History</h1>
            <p className="text-sm text-slate-500">Accessible only to authorized hospital staff with audit logging.</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 mb-1">Clinician Clearance</p>
            <StatusBadge status={donor.medicalHistory?.medicalClearanceStatus || "PENDING"} />
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Medical History Summary</label>
            <textarea
              rows={3}
              value={form.medicalHistorySummary}
              onChange={(e) => setForm({ ...form, medicalHistorySummary: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Existing Medical Conditions</label>
              <input
                value={form.existingConditions}
                onChange={(e) => setForm({ ...form, existingConditions: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Medication Details</label>
              <input
                value={form.medicationDetails}
                onChange={(e) => setForm({ ...form, medicationDetails: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Personal Habits</label>
              <input
                value={form.personalHabits}
                onChange={(e) => setForm({ ...form, personalHabits: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Allergies</label>
              <input
                value={form.allergies}
                onChange={(e) => setForm({ ...form, allergies: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-red-800 px-6 py-2.5 text-sm font-bold text-white hover:bg-red-900"
          >
            <Save className="h-4 w-4" /> Save Medical Details
          </button>
        </form>
      </div>
    </DonorShell>
  );
}
