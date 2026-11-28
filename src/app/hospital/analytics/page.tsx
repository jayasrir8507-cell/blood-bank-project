"use client";

import React, { useEffect, useState } from "react";
import { HospitalShell } from "@/components/HospitalShell";
import { HospitalCharts } from "@/components/HospitalCharts";
import { MedicalDisclaimerBanner } from "@/components/UiBadges";

export default function HospitalAnalyticsPage() {
  const [staff, setStaff] = useState<any>(null);
  const [dashboard, setDashboard] = useState<any>(null);
  const [compatCheck, setCompatCheck] = useState({ donor: "O-", recipient: "AB+", component: "PLASMA" });
  const [compatResult, setCompatResult] = useState<any>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/hospital/profile").then((r) => r.json()),
      fetch("/api/hospital/dashboard").then((r) => r.json()),
    ]).then(([p, d]) => {
      setStaff(p.staff);
      setDashboard(d);
    });
  }, []);

  const checkMatrix = async () => {
    const params = new URLSearchParams(compatCheck);
    const res = await fetch(`/api/compatibility?${params.toString()}`);
    setCompatResult(await res.json());
  };

  if (!staff || !dashboard) return <div className="p-8 text-sm text-slate-500">Loading Analytics...</div>;

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Reports & AI Matching Analytics</h1>
            <p className="text-sm text-slate-500">Operational donor supply, readiness breakdown, and component compatibility screener.</p>
          </div>
          <button
            onClick={() => window.print()}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Print Summary Report
          </button>
        </div>

        <HospitalCharts
          bloodGroupDistribution={dashboard.charts.bloodGroupDistribution}
          availabilityDistribution={dashboard.charts.availabilityDistribution}
        />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
          <h2 className="text-base font-bold text-slate-900">Component-Specific Compatibility Screener</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Donor Group</label>
              <select
                value={compatCheck.donor}
                onChange={(e) => setCompatCheck({ ...compatCheck, donor: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {["O-","O+","A-","A+","B-","B+","AB-","AB+"].map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Recipient Group</label>
              <select
                value={compatCheck.recipient}
                onChange={(e) => setCompatCheck({ ...compatCheck, recipient: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {["O-","O+","A-","A+","B-","B+","AB-","AB+"].map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Component</label>
              <select
                value={compatCheck.component}
                onChange={(e) => setCompatCheck({ ...compatCheck, component: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                <option value="RBC">RBC</option>
                <option value="PLASMA">PLASMA</option>
                <option value="PLATELETS">PLATELETS</option>
                <option value="WHOLE_BLOOD">WHOLE_BLOOD</option>
              </select>
            </div>
            <button
              onClick={checkMatrix}
              className="rounded-xl bg-blue-700 py-2 text-xs font-bold text-white hover:bg-blue-800"
            >
              Screen Compatibility
            </button>
          </div>
          {compatResult && (
            <div
              className={`rounded-xl p-4 text-xs border ${
                compatResult.isCompatible
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-red-50 border-red-200 text-red-900"
              }`}
            >
              <p className="font-bold">{compatResult.isCompatible ? "COMPATIBLE (Preliminary)" : "INCOMPATIBLE"}</p>
              <p className="mt-1">{compatResult.note}</p>
            </div>
          )}
        </div>

        <MedicalDisclaimerBanner compact />
      </div>
    </HospitalShell>
  );
}
