"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { HospitalShell } from "@/components/HospitalShell";
import { BloodGroupBadge, EmergencyBadge, StatusBadge } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { CheckCircle, XCircle, BrainCircuit } from "lucide-react";

export default function HospitalRequestsPage() {
  const { notify } = useToast();
  const [staff, setStaff] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);

  const load = async () => {
    const [p, r] = await Promise.all([
      fetch("/api/hospital/profile").then((x) => x.json()),
      fetch("/api/hospital/requests").then((x) => x.json()),
    ]);
    setStaff(p.staff);
    setRequests(r.requests || []);
  };

  useEffect(() => {
    load();
  }, []);

  const updateRequest = async (requestId: string, action: "VERIFY" | "REJECT" | "COMPLETE", completedDonorId?: string) => {
    const res = await fetch("/api/hospital/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, action, completedDonorId }),
    });
    const j = await res.json();
    if (!res.ok) {
      notify(j.error || "Action failed.", "error");
      return;
    }
    notify(j.message, "success");
    load();
  };

  if (!staff) return <div className="p-8 text-sm text-slate-500">Loading Patient Blood Requests...</div>;

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-5">
        <h1 className="text-2xl font-extrabold text-slate-900">Patient Blood Requests ({requests.length})</h1>

        <div className="space-y-4">
          {requests.map((r) => {
            const acceptedDonor = r.responses?.find((resp: any) => resp.invitationStatus === "ACCEPTED");
            return (
              <div key={r.id} className="rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <BloodGroupBadge bloodGroup={r.requiredBloodGroup} />
                    <EmergencyBadge level={r.emergencyLevel} />
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {r.status === "PENDING_HOSPITAL_VERIFICATION" && (
                      <>
                        <button
                          onClick={() => updateRequest(r.id, "VERIFY")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle className="h-3.5 w-3.5" /> Verify Request
                        </button>
                        <button
                          onClick={() => updateRequest(r.id, "REJECT")}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-800 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    )}
                    {["VERIFIED", "MATCHING_IN_PROGRESS", "DONORS_INVITED"].includes(r.status) && (
                      <>
                        <Link
                          href={`/hospital/ai-matching?requestId=${r.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-900"
                        >
                          <BrainCircuit className="h-3.5 w-3.5" /> AI Donor Matching
                        </Link>
                        <button
                          onClick={() => updateRequest(r.id, "COMPLETE", acceptedDonor?.donor?.id)}
                          className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                        >
                          Mark Completed
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-base font-bold text-slate-900">{r.patientName}</p>
                  <p className="text-xs text-slate-600">
                    {r.bloodComponent} • {r.requiredUnits} unit(s) • {r.hospitalBranch} ({r.city}) • Contact: {r.contactInfo}
                  </p>
                  {r.additionalNotes && <p className="mt-1 text-xs text-slate-500">Notes: {r.additionalNotes}</p>}
                </div>

                {r.responses?.length > 0 && (
                  <div className="border-t border-slate-100 pt-2 text-xs text-slate-600 flex flex-wrap gap-3">
                    {r.responses.map((resp: any) => (
                      <span key={resp.id} className="rounded-lg bg-slate-50 px-2.5 py-1 border border-slate-200">
                        {resp.donor?.fullName}: <strong>{resp.invitationStatus}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </HospitalShell>
  );
}
