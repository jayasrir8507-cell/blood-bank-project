"use client";

import React, { useEffect, useState } from "react";
import { DonorShell } from "@/components/DonorShell";
import { MedicalDisclaimerBanner, formatBloodGroup } from "@/components/UiBadges";
import { checkCompatibility, BLOOD_GROUP_LABELS } from "@/lib/compatibility";
import type { BloodGroup, BloodComponent } from "@prisma/client";

const ALL_GROUPS: BloodGroup[] = ["A_POS", "A_NEG", "B_POS", "B_NEG", "AB_POS", "AB_NEG", "O_POS", "O_NEG"];
const COMPONENTS: BloodComponent[] = ["RBC", "PLASMA", "PLATELETS", "WHOLE_BLOOD"];

export default function DonorBloodGroupPage() {
  const [donor, setDonor] = useState<any>(null);

  useEffect(() => {
    fetch("/api/donor/profile")
      .then((r) => r.json())
      .then((j) => setDonor(j.donor));
  }, []);

  if (!donor) return <div className="p-8 text-sm text-slate-500">Loading blood group details...</div>;

  const donorBg = donor.bloodGroup as BloodGroup;

  return (
    <DonorShell donorName={donor.fullName} bloodGroupLabel={formatBloodGroup(donorBg)}>
      <div className="space-y-6">
        <div className="rounded-2xl bg-red-800 p-6 text-white flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-red-200 font-semibold">Registered Blood Group</p>
            <h1 className="text-3xl font-extrabold mt-1">{formatBloodGroup(donorBg)}</h1>
            <p className="text-xs text-red-100 mt-1">Component-specific preliminary compatibility guide below</p>
          </div>
          <div className="h-16 w-16 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-2xl font-extrabold">
            {formatBloodGroup(donorBg)}
          </div>
        </div>

        <MedicalDisclaimerBanner compact />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card overflow-x-auto">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Preliminary Compatibility Across Blood Components ({formatBloodGroup(donorBg)} Donor)
          </h2>
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-4">Component</th>
                {ALL_GROUPS.map((g) => (
                  <th key={g} className="py-2 px-2 text-center">{BLOOD_GROUP_LABELS[g]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPONENTS.map((comp) => (
                <tr key={comp} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-semibold text-slate-800">{comp}</td>
                  {ALL_GROUPS.map((rec) => {
                    const res = checkCompatibility(donorBg, rec, comp);
                    return (
                      <td key={rec} className="py-3 px-2 text-center">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${
                            res.isCompatible
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          {res.isCompatible ? "Yes" : "—"}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DonorShell>
  );
}
