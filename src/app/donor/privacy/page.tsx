"use client";

import React, { useEffect, useState } from "react";
import { DonorShell } from "@/components/DonorShell";
import { formatBloodGroup } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { Shield } from "lucide-react";

export default function DonorPrivacyPage() {
  const { notify } = useToast();
  const [donor, setDonor] = useState<any>(null);
  const [locationSharing, setLocationSharing] = useState(false);
  const [consents, setConsents] = useState<any[]>([]);

  const load = async () => {
    const [p, pr] = await Promise.all([
      fetch("/api/donor/profile").then((r) => r.json()),
      fetch("/api/donor/privacy").then((r) => r.json()),
    ]);
    setDonor(p.donor);
    setLocationSharing(Boolean(pr.locationSharingEnabled));
    setConsents(pr.consents || []);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleConsent = async (consentType: string, granted: boolean) => {
    const res = await fetch("/api/donor/privacy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consentType, granted }),
    });
    if (res.ok) {
      notify("Consent preference updated.", "success");
      load();
    } else {
      notify("Failed to update consent.", "error");
    }
  };

  if (!donor) return <div className="p-8 text-sm text-slate-500">Loading privacy controls...</div>;

  return (
    <DonorShell donorName={donor.fullName} bloodGroupLabel={formatBloodGroup(donor.bloodGroup)}>
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
          <div className="flex items-center gap-2.5">
            <Shield className="h-6 w-6 text-blue-700" />
            <h1 className="text-2xl font-extrabold text-slate-900">Privacy & Consent Controls</h1>
          </div>
          <p className="text-sm text-slate-600">
            Manage explicit consent for live location sharing and medical data processing. Changes take effect immediately across hospital matching queries.
          </p>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
            <div>
              <p className="text-sm font-bold text-slate-900">Live Location Sharing</p>
              <p className="text-xs text-slate-500">Allow authorized hospital blood banks to compute proximity during emergencies.</p>
            </div>
            <button
              onClick={() => toggleConsent("LOCATION_SHARING", !locationSharing)}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                locationSharing
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "bg-slate-200 text-slate-700 hover:bg-slate-300"
              }`}
            >
              {locationSharing ? "Enabled (Click to Revoke)" : "Disabled (Click to Enable)"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-3">
          <h2 className="text-base font-bold text-slate-900">Consent Audit Trail</h2>
          <div className="space-y-2">
            {consents.map((c) => (
              <div key={c.id} className="flex items-center justify-between border-b border-slate-100 py-2 text-xs">
                <div>
                  <p className="font-semibold text-slate-800">{c.consentType.replace(/_/g, " ")}</p>
                  <p className="text-slate-500">{c.purpose}</p>
                </div>
                <div className="text-right">
                  <span className={`font-bold ${c.granted ? "text-emerald-700" : "text-red-700"}`}>
                    {c.granted ? "GRANTED" : "REVOKED"}
                  </span>
                  <p className="text-slate-400">{new Date(c.grantedAt).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DonorShell>
  );
}
