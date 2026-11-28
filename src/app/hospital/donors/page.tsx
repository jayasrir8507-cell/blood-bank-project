"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { HospitalShell } from "@/components/HospitalShell";
import { BloodGroupBadge, StatusBadge } from "@/components/UiBadges";

export default function HospitalDonorsPage() {
  const [staff, setStaff] = useState<any>(null);
  const [donors, setDonors] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/hospital/profile").then((r) => r.json()),
      fetch("/api/hospital/donors").then((r) => r.json()),
    ]).then(([p, d]) => {
      setStaff(p.staff);
      setDonors(d.donors || []);
    });
  }, []);

  if (!staff) return <div className="p-8 text-sm text-slate-500">Loading Donor Database...</div>;

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Donor Database ({donors.length})</h1>
            <p className="text-xs text-slate-500">All donor views are logged in the Hospital Audit Trail.</p>
          </div>
          <Link
            href="/hospital/search"
            className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            Advanced Filter Search
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4">Donor</th>
                <th className="py-2.5 pr-4">Blood Group</th>
                <th className="py-2.5 pr-4">City</th>
                <th className="py-2.5 pr-4">Availability</th>
                <th className="py-2.5 pr-4">Medical Clearance</th>
                <th className="py-2.5 pr-4">GPS</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {donors.map((d) => (
                <tr key={d.id} className="border-b border-slate-100">
                  <td className="py-3 pr-4">
                    <p className="font-bold text-slate-900">{d.fullName}</p>
                    <p className="text-xs text-slate-500">{d.phone}</p>
                  </td>
                  <td className="py-3 pr-4"><BloodGroupBadge bloodGroup={d.bloodGroup} /></td>
                  <td className="py-3 pr-4 text-xs text-slate-600">{d.city}, {d.state}</td>
                  <td className="py-3 pr-4"><StatusBadge status={d.availability?.status || "PENDING_VERIFICATION"} /></td>
                  <td className="py-3 pr-4"><StatusBadge status={d.medicalClearanceStatus} /></td>
                  <td className="py-3 pr-4 text-xs">
                    {d.location?.sharingEnabled ? (
                      <span className="text-emerald-700 font-semibold">
                        {d.distanceKm !== null ? `${d.distanceKm.toFixed(1)} km` : "Shared"}
                      </span>
                    ) : (
                      <span className="text-slate-400">Private</span>
                    )}
                  </td>
                  <td className="py-3">
                    <Link
                      href={`/hospital/donors/${d.id}`}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800 hover:bg-blue-100"
                    >
                      Inspect Profile
                    </Link>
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
