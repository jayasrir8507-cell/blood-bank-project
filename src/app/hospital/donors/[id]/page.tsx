"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { HospitalShell } from "@/components/HospitalShell";
import { BloodGroupBadge, StatusBadge } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { ShieldCheck } from "lucide-react";

export default function HospitalDonorDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { notify } = useToast();
  const [staff, setStaff] = useState<any>(null);
  const [donor, setDonor] = useState<any>(null);
  const [clearance, setClearance] = useState("CLEARED");
  const [availabilityStatus, setAvailabilityStatus] = useState("AVAILABLE");
  const [hemoglobinLevel, setHemoglobinLevel] = useState("14.0");
  const [weightKg, setWeightKg] = useState("65");
  const [reviewNotes, setReviewNotes] = useState("");

  const load = async () => {
    const [p, d] = await Promise.all([
      fetch("/api/hospital/profile").then((r) => r.json()),
      fetch(`/api/hospital/donors/${id}?reason=Medical%20eligibility%20and%20donor%20review`).then((r) => r.json()),
    ]);
    setStaff(p.staff);
    setDonor(d.donor);
    if (d.donor) {
      setClearance(d.donor.medicalHistory?.medicalClearanceStatus || "PENDING");
      setAvailabilityStatus(d.donor.availability?.status || "PENDING_VERIFICATION");
      setHemoglobinLevel(String(d.donor.medicalHistory?.hemoglobinLevel || "14.0"));
      setWeightKg(String(d.donor.medicalHistory?.weightKg || "65"));
      setReviewNotes(d.donor.medicalHistory?.reviewNotes || "");
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleUpdateEligibility = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/hospital/donors/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        medicalClearanceStatus: clearance,
        availabilityStatus,
        hemoglobinLevel: Number(hemoglobinLevel),
        weightKg: Number(weightKg),
        reviewNotes,
      }),
    });
    if (res.ok) {
      notify("Donor medical clearance & availability updated (audit logged).", "success");
      load();
    } else {
      notify("Failed to update donor eligibility.", "error");
    }
  };

  if (!staff || !donor) return <div className="p-8 text-sm text-slate-500">Loading Donor Clinical Profile...</div>;

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <BloodGroupBadge bloodGroup={donor.bloodGroup} />
              <StatusBadge status={donor.medicalHistory?.medicalClearanceStatus || "PENDING"} />
              <StatusBadge status={donor.availability?.status || "PENDING_VERIFICATION"} />
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{donor.fullName}</h1>
            <p className="text-xs text-slate-500">
              {donor.gender}, Age {donor.age} • {donor.city}, {donor.state} • Email: {donor.user?.email} • Phone: {donor.user?.phone}
            </p>
          </div>
          <span className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-900">
            Access Logged to Audit Trail
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-3">
            <h2 className="text-base font-bold text-slate-900">Confidential Medical History</h2>
            <div className="space-y-2 text-sm text-slate-700">
              <p><strong>Summary:</strong> {donor.medicalHistory?.medicalHistorySummary}</p>
              <p><strong>Existing Conditions:</strong> {donor.medicalHistory?.existingConditions}</p>
              <p><strong>Medications:</strong> {donor.medicalHistory?.medicationDetails}</p>
              <p><strong>Personal Habits:</strong> {donor.medicalHistory?.personalHabits}</p>
              <p><strong>Allergies:</strong> {donor.medicalHistory?.allergies || "None reported"}</p>
              <p><strong>Last Donation:</strong> {donor.lastDonationDate ? new Date(donor.lastDonationDate).toLocaleDateString() : "No prior donation"}</p>
              <p>
                <strong>Location Consent:</strong>{" "}
                {donor.location?.sharingEnabled
                  ? `Shared (${donor.location.latitude.toFixed(4)}, ${donor.location.longitude.toFixed(4)})`
                  : "Private (Consent Disabled by Donor)"}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-blue-700" />
              Authorized Clinician Eligibility Review
            </h2>
            <form onSubmit={handleUpdateEligibility} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Medical Clearance</label>
                  <select
                    value={clearance}
                    onChange={(e) => setClearance(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                  >
                    <option value="CLEARED">CLEARED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="DEFERRED">DEFERRED</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Availability Status</label>
                  <select
                    value={availabilityStatus}
                    onChange={(e) => setAvailabilityStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="TEMPORARILY_UNAVAILABLE">TEMPORARILY_UNAVAILABLE</option>
                    <option value="NOT_ELIGIBLE_YET">NOT_ELIGIBLE_YET</option>
                    <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hemoglobin (g/dL)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={hemoglobinLevel}
                    onChange={(e) => setHemoglobinLevel(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinician Review Notes</label>
                <textarea
                  rows={2}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-blue-700 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
              >
                Save Medical Eligibility Decision
              </button>
            </form>
          </div>
        </div>
      </div>
    </HospitalShell>
  );
}
