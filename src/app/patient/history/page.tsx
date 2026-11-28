"use client";

import React, { useEffect, useState } from "react";
import { PatientShell } from "@/components/PatientShell";
import { BloodGroupBadge, EmergencyBadge, StatusBadge } from "@/components/UiBadges";

export default function PatientHistoryPage() {
  const [patient, setPatient] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/patient/profile").then((r) => r.json()),
      fetch("/api/patient/requests").then((r) => r.json()),
    ]).then(([p, r]) => {
      setPatient(p.patient);
      setRequests(r.requests || []);
    });
  }, []);

  if (!patient) return <div className="p-8 text-sm text-slate-500">Loading history...</div>;

  return (
    <PatientShell patientName={patient.fullName} city={`${patient.city}, ${patient.state}`}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900">Blood Request History</h1>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Hospital</th>
                <th className="py-2.5 pr-4">Blood / Component</th>
                <th className="py-2.5 pr-4">Units</th>
                <th className="py-2.5 pr-4">Severity</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-3 pr-4 text-xs">{new Date(r.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 pr-4 font-semibold">{r.hospitalBranch}</td>
                  <td className="py-3 pr-4 flex items-center gap-2">
                    <BloodGroupBadge bloodGroup={r.requiredBloodGroup} />
                    <span className="text-xs text-slate-600">{r.bloodComponent}</span>
                  </td>
                  <td className="py-3 pr-4 font-bold">{r.requiredUnits}</td>
                  <td className="py-3 pr-4"><EmergencyBadge level={r.emergencyLevel} /></td>
                  <td className="py-3"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PatientShell>
  );
}
