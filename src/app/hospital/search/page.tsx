"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { HospitalShell } from "@/components/HospitalShell";
import { BloodGroupBadge, StatusBadge } from "@/components/UiBadges";
import { Search } from "lucide-react";

export default function HospitalSearchDonorsPage() {
  const [staff, setStaff] = useState<any>(null);
  const [donors, setDonors] = useState<any[]>([]);
  const [filters, setFilters] = useState({
    q: "",
    bloodGroup: "",
    city: "",
    availability: "",
    clearance: "",
    radiusKm: "",
  });

  const runSearch = async (f = filters) => {
    const params = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    const res = await fetch(`/api/hospital/donors?${params.toString()}`);
    const j = await res.json();
    setDonors(j.donors || []);
  };

  useEffect(() => {
    fetch("/api/hospital/profile").then((r) => r.json()).then((j) => setStaff(j.staff));
    runSearch();
  }, []);

  if (!staff) return <div className="p-8 text-sm text-slate-500">Loading Donor Search...</div>;

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
          <h1 className="text-2xl font-extrabold text-slate-900">Search & Filter Donors</h1>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <input
              placeholder="Name, city, pincode..."
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={filters.bloodGroup}
              onChange={(e) => setFilters({ ...filters, bloodGroup: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="">Any Blood Group</option>
              {["A_POS","A_NEG","B_POS","B_NEG","AB_POS","AB_NEG","O_POS","O_NEG"].map((bg) => (
                <option key={bg} value={bg}>{bg.replace("_POS","+").replace("_NEG","-")}</option>
              ))}
            </select>
            <input
              placeholder="City (e.g. Mumbai)"
              value={filters.city}
              onChange={(e) => setFilters({ ...filters, city: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={filters.availability}
              onChange={(e) => setFilters({ ...filters, availability: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="">Any Availability</option>
              <option value="AVAILABLE">Available</option>
              <option value="TEMPORARILY_UNAVAILABLE">Temporarily Unavailable</option>
              <option value="NOT_ELIGIBLE_YET">Not Eligible Yet</option>
              <option value="PENDING_VERIFICATION">Pending Verification</option>
            </select>
            <select
              value={filters.clearance}
              onChange={(e) => setFilters({ ...filters, clearance: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="">Any Clearance</option>
              <option value="CLEARED">Cleared</option>
              <option value="PENDING">Pending</option>
              <option value="DEFERRED">Deferred</option>
            </select>
            <button
              onClick={() => runSearch()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
            >
              <Search className="h-3.5 w-3.5" /> Apply Filters
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {donors.map((d) => (
            <div key={d.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <BloodGroupBadge bloodGroup={d.bloodGroup} />
                <StatusBadge status={d.availability?.status || "PENDING_VERIFICATION"} />
              </div>
              <div>
                <p className="text-base font-bold text-slate-900">{d.fullName}</p>
                <p className="text-xs text-slate-500">{d.city}, {d.state} • Age {d.age}</p>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                <StatusBadge status={d.medicalClearanceStatus} />
                <Link href={`/hospital/donors/${d.id}`} className="font-bold text-blue-700 hover:underline">
                  View Details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </HospitalShell>
  );
}
