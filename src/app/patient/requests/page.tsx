"use client";

import React, { useEffect, useState } from "react";
import { PatientShell } from "@/components/PatientShell";
import { BloodGroupBadge, EmergencyBadge, StatusBadge } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";

export default function PatientRequestsPage() {
  const { notify } = useToast();
  const [patient, setPatient] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);

  const load = async () => {
    const [p, r] = await Promise.all([
      fetch("/api/patient/profile").then((x) => x.json()),
      fetch("/api/patient/requests").then((x) => x.json()),
    ]);
    setPatient(p.patient);
    setRequests(r.requests || []);
  };

  useEffect(() => {
    load();
  }, []);

  const cancelReq = async (id: string) => {
    const res = await fetch(`/api/patient/requests/${id}`, { method: "PATCH" });
    if (res.ok) {
      notify("Blood request cancelled.", "info");
      load();
    } else {
      notify("Unable to cancel request.", "error");
    }
  };

  if (!patient) return <div className="p-8 text-sm text-slate-500">Loading request statuses...</div>;

  return (
    <PatientShell patientName={patient.fullName} city={`${patient.city}, ${patient.state}`}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900">Blood Request Status Tracker</h1>
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BloodGroupBadge bloodGroup={r.requiredBloodGroup} />
                  <EmergencyBadge level={r.emergencyLevel} />
                  <StatusBadge status={r.status} />
                </div>
                {!["COMPLETED", "CANCELLED", "REJECTED"].includes(r.status) && (
                  <button
                    onClick={() => cancelReq(r.id)}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-800 hover:bg-red-100"
                  >
                    Cancel Request
                  </button>
                )}
              </div>
              <div>
                <p className="text-base font-bold text-slate-900">
                  {r.hospitalName} — {r.hospitalBranch}
                </p>
                <p className="text-xs text-slate-600">
                  {r.bloodComponent} • {r.requiredUnits} unit(s) • {r.hospitalAddress}
                </p>
                {r.verificationNotes && (
                  <p className="mt-1 text-xs text-blue-800 bg-blue-50 rounded-lg px-3 py-1.5 inline-block">
                    Hospital Note: {r.verificationNotes}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-slate-500 border-t border-slate-100 pt-2">
                <span>Invitations Sent: {r.responses?.length || 0}</span>
                <span>Donors Accepted: {r.responses?.filter((x: any) => x.invitationStatus === "ACCEPTED").length || 0}</span>
                <span>Submitted: {new Date(r.createdAt).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PatientShell>
  );
}
