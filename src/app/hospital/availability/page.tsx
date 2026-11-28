"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { HospitalShell } from "@/components/HospitalShell";
import { BloodGroupBadge, StatusBadge } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";

export default function HospitalAvailabilityPage() {
  const { notify } = useToast();
  const [staff, setStaff] = useState<any>(null);
  const [donors, setDonors] = useState<any[]>([]);

  const load = async () => {
    const [p, d] = await Promise.all([
      fetch("/api/hospital/profile").then((r) => r.json()),
      fetch("/api/hospital/donors").then((r) => r.json()),
    ]);
    setStaff(p.staff);
    setDonors(d.donors || []);
  };

  useEffect(() => {
    load();
  }, []);

  const quickClear = async (donorId: string, medicalClearanceStatus: string, availabilityStatus: string) => {
    const res = await fetch(`/api/hospital/donors/${donorId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        medicalClearanceStatus,
        availabilityStatus,
        reviewNotes: `Clinician set ${medicalClearanceStatus} / ${availabilityStatus}`,
      }),
    });
    if (res.ok) {
      notify("Donor eligibility & availability updated.", "success");
      load();
    }
  };

  if (!staff) return <div className="p-8 text-sm text-slate-500">Loading Donor Availability...</div>;

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900">Donor Availability & Clinical Verification</h1>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-4">Donor</th>
                <th className="py-2 pr-4">Blood</th>
                <th className="py-2 pr-4">Availability</th>
                <th className="py-2 pr-4">Clearance</th>
                <th className="py-2">Clinician Actions</th>
              </tr>
            </thead>
            <tbody>
              {donors.map((d) => (
                <tr key={d.id} className="border-b border-slate-100">
                  <td className="py-3 pr-4">
                    <Link href={`/hospital/donors/${d.id}`} className="font-bold text-slate-900 hover:underline">
                      {d.fullName}
                    </Link>
                  </td>
                  <td className="py-3 pr-4"><BloodGroupBadge bloodGroup={d.bloodGroup} /></td>
                  <td className="py-3 pr-4"><StatusBadge status={d.availability?.status || "PENDING_VERIFICATION"} /></td>
                  <td className="py-3 pr-4"><StatusBadge status={d.medicalClearanceStatus} /></td>
                  <td className="py-3 flex flex-wrap gap-2">
                    <button
                      onClick={() => quickClear(d.id, "CLEARED", "AVAILABLE")}
                      className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      Clear & Available
                    </button>
                    <button
                      onClick={() => quickClear(d.id, "DEFERRED", "NOT_ELIGIBLE_YET")}
                      className="rounded-lg bg-red-50 border border-red-200 px-2.5 py-1 text-xs font-bold text-red-800 hover:bg-red-100"
                    >
                      Defer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </HospitalShell>
  );
}
