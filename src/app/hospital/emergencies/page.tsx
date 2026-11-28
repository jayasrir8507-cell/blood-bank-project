"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { HospitalShell } from "@/components/HospitalShell";
import { BloodGroupBadge, EmergencyBadge, StatusBadge } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { BrainCircuit, CheckCircle } from "lucide-react";

export default function HospitalEmergenciesPage() {
  const { notify } = useToast();
  const [staff, setStaff] = useState<any>(null);
  const [emergencies, setEmergencies] = useState<any[]>([]);

  const load = async () => {
    const [p, r] = await Promise.all([
      fetch("/api/hospital/profile").then((x) => x.json()),
      fetch("/api/hospital/requests").then((x) => x.json()),
    ]);
    setStaff(p.staff);
    const list = (r.requests || []).filter(
      (x: any) =>
        (x.emergencyLevel === "CRITICAL" || x.emergencyLevel === "HIGH") &&
        !["COMPLETED", "CANCELLED", "REJECTED"].includes(x.status)
    );
    setEmergencies(list);
  };

  useEffect(() => {
    load();
  }, []);

  const verifyNow = async (requestId: string) => {
    const res = await fetch("/api/hospital/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, action: "VERIFY" }),
    });
    if (res.ok) {
      notify("Emergency request verified! Launching AI Donor Matching recommended.", "success");
      load();
    }
  };

  if (!staff) return <div className="p-8 text-sm text-slate-500">Loading Emergency Queue...</div>;

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Active Emergency Management ({emergencies.length})</h1>
          <p className="text-sm text-slate-500">CRITICAL and HIGH urgency requests requiring immediate clinical verification and donor dispatch.</p>
        </div>

        <div className="space-y-4">
          {emergencies.map((em) => (
            <div key={em.id} className="rounded-2xl border border-red-200 bg-white p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <BloodGroupBadge bloodGroup={em.requiredBloodGroup} />
                  <EmergencyBadge level={em.emergencyLevel} />
                  <StatusBadge status={em.status} />
                </div>
                <p className="text-base font-bold text-slate-900">{em.patientName}</p>
                <p className="text-xs text-slate-600">
                  {em.bloodComponent} • {em.requiredUnits} unit(s) • {em.hospitalBranch}
                </p>
              </div>
              <div className="flex gap-2">
                {em.status === "PENDING_HOSPITAL_VERIFICATION" ? (
                  <button
                    onClick={() => verifyNow(em.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle className="h-4 w-4" /> Verify Urgency
                  </button>
                ) : (
                  <Link
                    href={`/hospital/ai-matching?requestId=${em.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-800 px-4 py-2 text-xs font-bold text-white hover:bg-red-900"
                  >
                    <BrainCircuit className="h-4 w-4" /> Run AI Matching
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </HospitalShell>
  );
}
