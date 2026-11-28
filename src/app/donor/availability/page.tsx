"use client";

import React, { useEffect, useState } from "react";
import { DonorShell } from "@/components/DonorShell";
import { StatusBadge, formatBloodGroup } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { Save } from "lucide-react";

export default function DonorAvailabilityPage() {
  const { notify } = useToast();
  const [donor, setDonor] = useState<any>(null);
  const [status, setStatus] = useState("AVAILABLE");
  const [willing, setWilling] = useState(true);
  const [radiusKm, setRadiusKm] = useState(25);
  const [notes, setNotes] = useState("");

  const load = () =>
    fetch("/api/donor/profile")
      .then((r) => r.json())
      .then((j) => {
        setDonor(j.donor);
        if (j.donor?.availability) {
          setStatus(j.donor.availability.status);
          setWilling(j.donor.availability.willingToDonate);
          setRadiusKm(j.donor.availability.preferredRadiusKm || 25);
          setNotes(j.donor.availability.notes || "");
        }
      });

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/donor/availability", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        willingToDonate: willing,
        preferredRadiusKm: Number(radiusKm),
        notes,
      }),
    });
    const j = await res.json();
    if (!res.ok) {
      notify(j.error || "Could not update availability.", "error");
      return;
    }
    notify("Availability preferences updated.", "success");
    load();
  };

  if (!donor) return <div className="p-8 text-sm text-slate-500">Loading availability...</div>;

  return (
    <DonorShell donorName={donor.fullName} bloodGroupLabel={formatBloodGroup(donor.bloodGroup)}>
      <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Donation Availability</h1>
            <p className="text-sm text-slate-500">
              Minimum interval: {donor.availability?.donationIntervalDays ?? 90} days • Medical clearance:{" "}
              <StatusBadge status={donor.medicalHistory?.medicalClearanceStatus || "PENDING"} />
            </p>
          </div>
          <StatusBadge status={donor.availability?.status || "PENDING_VERIFICATION"} />
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Availability Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="AVAILABLE">Available for Emergency Requests</option>
              <option value="TEMPORARILY_UNAVAILABLE">Temporarily Unavailable</option>
            </select>
            <p className="mt-1 text-[11px] text-slate-500">
              Note: You can only mark yourself Available once a hospital medical officer has cleared your medical eligibility and the donation interval has elapsed.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preferred Travel Radius (km)
            </label>
            <input
              type="number"
              min={1}
              max={200}
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={willing}
              onChange={(e) => setWilling(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            I am actively willing to respond to verified emergency hospital calls
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Availability Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-red-800 px-6 py-2.5 text-sm font-bold text-white hover:bg-red-900"
          >
            <Save className="h-4 w-4" /> Save Availability
          </button>
        </form>
      </div>
    </DonorShell>
  );
}
