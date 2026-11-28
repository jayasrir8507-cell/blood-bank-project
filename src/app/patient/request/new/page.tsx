"use client";

import React, { useEffect, useState } from "react";
import { PatientShell } from "@/components/PatientShell";
import { BloodRequestForm } from "@/components/BloodRequestForm";

export default function NewBloodRequestPage() {
  const [patient, setPatient] = useState<any>(null);

  useEffect(() => {
    fetch("/api/patient/profile")
      .then((r) => r.json())
      .then((j) => setPatient(j.patient));
  }, []);

  if (!patient) return <div className="p-8 text-sm text-slate-500">Loading form...</div>;

  return (
    <PatientShell patientName={patient.fullName} city={`${patient.city}, ${patient.state}`}>
      <div className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Create Blood Request</h1>
          <p className="text-sm text-slate-500">
            All requests are verified by hospital blood bank staff before donors are contacted.
          </p>
        </div>
        <BloodRequestForm defaultEmergency="NORMAL" />
      </div>
    </PatientShell>
  );
}
