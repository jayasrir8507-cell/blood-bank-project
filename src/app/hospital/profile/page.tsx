"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { HospitalShell } from "@/components/HospitalShell";
import { Building2, Fingerprint } from "lucide-react";

export default function HospitalProfilePage() {
  const [staff, setStaff] = useState<any>(null);

  useEffect(() => {
    fetch("/api/hospital/profile")
      .then((r) => r.json())
      .then((j) => setStaff(j.staff));
  }, []);

  if (!staff) return <div className="p-8 text-sm text-slate-500">Loading Hospital Profile...</div>;

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Building2 className="h-6 w-6 text-blue-700" />
            Hospital & Branch Profile
          </h1>
          <Link
            href="/hospital/biometric"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Fingerprint className="h-4 w-4" /> Manage Passkeys
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-1">
            <p className="text-xs font-bold uppercase text-slate-400">Hospital Organization</p>
            <p className="font-bold text-slate-900">{staff.hospital?.name}</p>
            <p className="text-xs text-slate-600">Reg Code: {staff.hospital?.registrationCode}</p>
            <p className="text-xs text-slate-600">{staff.hospital?.accreditation}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-1">
            <p className="text-xs font-bold uppercase text-slate-400">Assigned Branch</p>
            <p className="font-bold text-slate-900">{staff.branch?.branchName}</p>
            <p className="text-xs text-slate-600">Branch ID: {staff.branch?.branchCode}</p>
            <p className="text-xs text-slate-600">{staff.branch?.address}, {staff.branch?.city}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-1 sm:col-span-2">
            <p className="text-xs font-bold uppercase text-slate-400">Logged-In Staff Officer</p>
            <p className="font-bold text-slate-900">{staff.fullName}</p>
            <p className="text-xs text-slate-600">
              Role: {staff.staffRole} • License: {staff.licenseNumber} • Email: {staff.user?.email}
            </p>
          </div>
        </div>
      </div>
    </HospitalShell>
  );
}
