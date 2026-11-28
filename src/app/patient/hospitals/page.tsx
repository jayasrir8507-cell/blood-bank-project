"use client";

import React, { useEffect, useState } from "react";
import { PatientShell } from "@/components/PatientShell";
import { Building2, Phone, MapPin, ShieldCheck } from "lucide-react";

export default function PatientHospitalsPage() {
  const [patient, setPatient] = useState<any>(null);
  const [hospitals, setHospitals] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/patient/profile").then((r) => r.json()),
      fetch("/api/hospitals/public").then((r) => r.json()),
    ]).then(([p, h]) => {
      setPatient(p.patient);
      setHospitals(h.hospitals || []);
    });
  }, []);

  if (!patient) return <div className="p-8 text-sm text-slate-500">Loading hospital directory...</div>;

  return (
    <PatientShell patientName={patient.fullName} city={`${patient.city}, ${patient.state}`}>
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Verified Hospital & Blood Bank Network</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hospitals.map((h) => (
            <div key={h.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-blue-700" />
                    {h.name}
                  </h2>
                  <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1 mt-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> {h.accreditation}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-slate-400" /> {h.phone} • {h.email}
              </p>
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase text-slate-400">Active Branches</p>
                {h.branches?.map((b: any) => (
                  <div key={b.id} className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
                    <p className="font-bold text-slate-900">{b.branchName} ({b.branchCode})</p>
                    <p className="text-slate-600 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-red-700" /> {b.address}, {b.city}, {b.state} {b.pincode}
                    </p>
                    <p className="text-slate-500">Phone: {b.phone}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </PatientShell>
  );
}
