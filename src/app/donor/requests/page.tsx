"use client";

import React, { useEffect, useState } from "react";
import { DonorShell } from "@/components/DonorShell";
import { BloodGroupBadge, EmergencyBadge, StatusBadge, formatBloodGroup } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { CheckCircle, XCircle } from "lucide-react";

export default function DonorRequestsPage() {
  const { notify } = useToast();
  const [donor, setDonor] = useState<any>(null);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [emergencies, setEmergencies] = useState<any[]>([]);

  const load = async () => {
    const [p, r] = await Promise.all([
      fetch("/api/donor/profile").then((x) => x.json()),
      fetch("/api/donor/requests").then((x) => x.json()),
    ]);
    setDonor(p.donor);
    setInvitations(r.invitations || []);
    setEmergencies(r.regionalEmergencies || []);
  };

  useEffect(() => {
    load();
  }, []);

  const respond = async (id: string, decision: "ACCEPTED" | "REJECTED") => {
    const res = await fetch(`/api/donor/requests/${id}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    if (res.ok) {
      notify(`Invitation ${decision.toLowerCase()}!`, "success");
      load();
    } else {
      notify("Failed to send response.", "error");
    }
  };

  if (!donor) return <div className="p-8 text-sm text-slate-500">Loading requests...</div>;

  return (
    <DonorShell donorName={donor.fullName} bloodGroupLabel={formatBloodGroup(donor.bloodGroup)}>
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
          <h1 className="text-2xl font-extrabold text-slate-900">Donation Invitations</h1>
          {invitations.length === 0 ? (
            <p className="text-sm text-slate-500">You have no hospital donation invitations yet.</p>
          ) : (
            <div className="space-y-3">
              {invitations.map((inv) => (
                <div key={inv.id} className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <BloodGroupBadge bloodGroup={inv.request.requiredBloodGroup} />
                      <EmergencyBadge level={inv.request.emergencyLevel} />
                      <StatusBadge status={inv.invitationStatus} />
                    </div>
                    <p className="text-base font-bold text-slate-900">{inv.request.hospitalBranch}</p>
                    <p className="text-xs text-slate-600">
                      {inv.request.hospitalAddress} • {inv.request.bloodComponent} • {inv.request.requiredUnits} unit(s)
                    </p>
                  </div>

                  {inv.invitationStatus === "INVITED" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => respond(inv.id, "ACCEPTED")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle className="h-4 w-4" /> Accept
                      </button>
                      <button
                        onClick={() => respond(inv.id, "REJECTED")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <XCircle className="h-4 w-4" /> Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Active Regional Emergency Requests (Verified by Hospitals)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {emergencies.map((em) => (
              <div key={em.id} className="rounded-xl border border-red-100 bg-red-50/40 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <BloodGroupBadge bloodGroup={em.requiredBloodGroup} />
                  <EmergencyBadge level={em.emergencyLevel} />
                </div>
                <p className="text-sm font-bold text-slate-900">{em.hospitalBranch}</p>
                <p className="text-xs text-slate-600">
                  {em.bloodComponent} • {em.requiredUnits} units • {em.city}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DonorShell>
  );
}
