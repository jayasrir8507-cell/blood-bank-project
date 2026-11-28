"use client";

import React, { useEffect, useState } from "react";
import { DonorShell } from "@/components/DonorShell";
import { formatBloodGroup } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { Save } from "lucide-react";

export default function DonorProfilePage() {
  const { notify } = useToast();
  const [donor, setDonor] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/donor/profile")
      .then((r) => r.json())
      .then((j) => setDonor(j.donor));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/donor/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: donor.fullName,
        age: donor.age,
        gender: donor.gender,
        currentAddress: donor.currentAddress,
        permanentAddress: donor.permanentAddress,
        city: donor.city,
        state: donor.state,
        pincode: donor.pincode,
        emergencyContactNumber: donor.emergencyContactNumber,
        profilePhotoUrl: donor.profilePhotoUrl,
      }),
    });
    setSaving(false);
    if (res.ok) notify("Donor profile saved.", "success");
    else notify("Failed to update profile.", "error");
  };

  if (!donor) return <div className="p-8 text-sm text-slate-500">Loading profile...</div>;

  return (
    <DonorShell donorName={donor.fullName} bloodGroupLabel={formatBloodGroup(donor.bloodGroup)}>
      <div className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Donor Profile</h1>
          <p className="text-sm text-slate-500">Email: {donor.user?.email} • Phone: {donor.user?.phone}</p>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              value={donor.fullName}
              onChange={(e) => setDonor({ ...donor, fullName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
            <input
              type="number"
              min={18}
              max={65}
              value={donor.age}
              onChange={(e) => setDonor({ ...donor, age: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current Address</label>
            <input
              value={donor.currentAddress}
              onChange={(e) => setDonor({ ...donor, currentAddress: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Permanent Address</label>
            <input
              value={donor.permanentAddress}
              onChange={(e) => setDonor({ ...donor, permanentAddress: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
            <input
              value={donor.city}
              onChange={(e) => setDonor({ ...donor, city: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
            <input
              value={donor.state}
              onChange={(e) => setDonor({ ...donor, state: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode</label>
            <input
              value={donor.pincode}
              onChange={(e) => setDonor({ ...donor, pincode: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact</label>
            <input
              value={donor.emergencyContactNumber}
              onChange={(e) => setDonor({ ...donor, emergencyContactNumber: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-red-800 px-6 py-2.5 text-sm font-bold text-white hover:bg-red-900"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Profile Changes"}
            </button>
          </div>
        </form>
      </div>
    </DonorShell>
  );
}
