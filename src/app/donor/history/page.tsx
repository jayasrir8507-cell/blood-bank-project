"use client";

import React, { useEffect, useState } from "react";
import { DonorShell } from "@/components/DonorShell";
import { BloodGroupBadge, formatBloodGroup } from "@/components/UiBadges";

export default function DonorHistoryPage() {
  const [donor, setDonor] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/donor/profile").then((r) => r.json()),
      fetch("/api/donor/history").then((r) => r.json()),
    ]).then(([p, h]) => {
      setDonor(p.donor);
      setHistory(h.history || []);
    });
  }, []);

  if (!donor) return <div className="p-8 text-sm text-slate-500">Loading history...</div>;

  return (
    <DonorShell donorName={donor.fullName} bloodGroupLabel={formatBloodGroup(donor.bloodGroup)}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900">Verified Donation History</h1>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">No verified donation records found yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Hospital & Branch</th>
                  <th className="py-2.5 pr-4">Blood Group</th>
                  <th className="py-2.5 pr-4">Component</th>
                  <th className="py-2.5 pr-4">Units</th>
                  <th className="py-2.5">Notes</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-b border-slate-100">
                    <td className="py-3 pr-4 font-medium">{new Date(h.donationDate).toLocaleDateString()}</td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900">{h.hospital?.name}</p>
                      <p className="text-xs text-slate-500">{h.branch?.branchName}</p>
                    </td>
                    <td className="py-3 pr-4"><BloodGroupBadge bloodGroup={h.bloodGroup} /></td>
                    <td className="py-3 pr-4">{h.bloodComponent}</td>
                    <td className="py-3 pr-4 font-bold">{h.unitsDonated}</td>
                    <td className="py-3 text-xs text-slate-600">{h.notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DonorShell>
  );
}
