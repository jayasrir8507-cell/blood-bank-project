"use client";

import React, { useEffect, useState } from "react";
import { PatientShell } from "@/components/PatientShell";
import { BloodRequestForm } from "@/components/BloodRequestForm";

export default function EmergencyBloodRequestPage() {
  const [patient, setPatient] = useState<any>(null);

  useEffect(() => {
    fetch("/api/patient/profile")
      .then((r) => r.json())
      .then((j) => setPatient(j.patient));
  }, []);

  if (!patient) return <div className="p-8 text-sm text-slate-500">Loading emergency form...</div>;

  return (
    <PatientShell patientName={patient.fullName} city={`${patient.city}, ${patient.state}`}>
      <div className="max-w-3xl rounded-2xl border border-red-200 bg-white p-6 shadow-card space-y-5">
        <div>
          <span className="inline-block rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
            PRIORITY EMERGENCY DISPATCH
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Emergency Blood Request</h1>
          <p className="text-sm text-slate-500">
            Triggers an immediate high-priority alert to hospital management for rapid clinical verification and AI donor matching.
          </p>
        </div>
        <BloodRequestForm defaultEmergency="CRITICAL" />
      </div>
    </PatientShell>
  );
}
