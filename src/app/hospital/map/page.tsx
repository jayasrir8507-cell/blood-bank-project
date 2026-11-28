"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { HospitalShell } from "@/components/HospitalShell";

const DonorMap = dynamic(() => import("@/components/DonorMap"), { ssr: false });

export default function HospitalMapPage() {
  const [staff, setStaff] = useState<any>(null);
  const [donors, setDonors] = useState<any[]>([]);
  const [branch, setBranch] = useState<any>(null);
  const [bloodGroup, setBloodGroup] = useState("");
  const [radiusKm, setRadiusKm] = useState(50);

  const loadDonors = async (bg: string, rad: number) => {
    const params = new URLSearchParams();
    if (bg) params.set("bloodGroup", bg);
    if (rad) params.set("radiusKm", String(rad));
    const res = await fetch(`/api/hospital/donors?${params.toString()}`);
    const j = await res.json();
    setDonors(j.donors || []);
    setBranch(j.branch);
  };

  useEffect(() => {
    fetch("/api/hospital/profile")
      .then((r) => r.json())
      .then((j) => setStaff(j.staff));
    loadDonors("", 50);
  }, []);

  if (!staff || !branch) return <div className="p-8 text-sm text-slate-500">Loading Nearby Donor Map...</div>;

  const pins = donors
    .filter((d) => d.location?.sharingEnabled && d.location?.latitude)
    .map((d) => ({
      id: d.id,
      fullName: d.fullName,
      bloodGroup: d.bloodGroup,
      latitude: d.location.latitude,
      longitude: d.location.longitude,
      distanceKm: d.distanceKm,
      availabilityStatus: d.availability?.status,
      city: d.city,
    }));

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Nearby Consented Donor Map</h1>
            <p className="text-xs text-slate-500">
              Showing {pins.length} donor(s) within {radiusKm} km who have explicitly enabled live location sharing.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Blood Group</label>
              <select
                value={bloodGroup}
                onChange={(e) => {
                  setBloodGroup(e.target.value);
                  loadDonors(e.target.value, radiusKm);
                }}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                <option value="">All Blood Groups</option>
                {["A_POS","A_NEG","B_POS","B_NEG","AB_POS","AB_NEG","O_POS","O_NEG"].map((bg) => (
                  <option key={bg} value={bg}>{bg.replace("_POS","+").replace("_NEG","-")}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Radius (km)</label>
              <input
                type="number"
                min={5}
                max={500}
                value={radiusKm}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setRadiusKm(val);
                  loadDonors(bloodGroup, val);
                }}
                className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>

        <DonorMap
          centerLat={branch.latitude}
          centerLng={branch.longitude}
          hospitalLabel={branch.branchName}
          radiusKm={radiusKm}
          donors={pins}
          heightClass="h-[520px]"
        />
      </div>
    </HospitalShell>
  );
}
