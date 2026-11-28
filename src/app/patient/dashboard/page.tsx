"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { PatientShell } from "@/components/PatientShell";
import { BloodGroupBadge, EmergencyBadge, StatusBadge } from "@/components/UiBadges";
import { PlusCircle, Siren, Building2 } from "lucide-react";

export default function PatientDashboardPage() {
  const [patient, setPatient] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    Promise.all([
      fetch("/api/patient/profile"),
      fetch("/api/patient/requests"),
      fetch("/api/notifications"),
    ]).then(async ([pRes, rRes, nRes]) => {
      if (pRes.status === 401) {
        window.location.href = "/login";
        return;
      }
      const p = await pRes.json();
      const r = await rRes.json();
      const n = await nRes.json();
      setPatient(p.patient);
      setRequests(r.requests || []);
      setUnreadCount(n.unreadCount || 0);
    });
  }, []);

  if (!patient) return <div className="p-8 text-sm text-slate-500">Loading Patient Dashboard...</div>;

  const active = requests.filter((r) => !["COMPLETED", "CANCELLED", "REJECTED"].includes(r.status));

  return (
    <PatientShell patientName={patient.fullName} city={`${patient.city}, ${patient.state}`} unreadNotifications={unreadCount}>
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-blue-800 to-blue-700 p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-blue-200 font-semibold">Patient & Recipient Portal</p>
            <h1 className="mt-1 text-2xl font-extrabold">{patient.fullName}</h1>
            <p className="mt-1 text-sm text-blue-100">
              {patient.city}, {patient.state} • {active.length} active blood request(s)
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/patient/request/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-blue-800 hover:bg-blue-50"
            >
              <PlusCircle className="h-4 w-4" /> Create Blood Request
            </Link>
            <Link
              href="/patient/request/emergency"
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-800"
            >
              <Siren className="h-4 w-4" /> Emergency Request
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <p className="text-xs text-slate-500 font-semibold">Active Requests</p>
            <p className="mt-1 text-3xl font-extrabold text-blue-700">{active.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <p className="text-xs text-slate-500 font-semibold">Total Submitted</p>
            <p className="mt-1 text-3xl font-extrabold text-slate-900">{requests.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <p className="text-xs text-slate-500 font-semibold">Unread Notifications</p>
            <p className="mt-1 text-3xl font-extrabold text-red-800">{unreadCount}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Blood Requests & Status</h2>
            <Link href="/patient/requests" className="text-xs font-semibold text-blue-700 hover:underline">
              Track All
            </Link>
          </div>
          {requests.length === 0 ? (
            <p className="text-sm text-slate-500">No blood requests submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {requests.slice(0, 5).map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <BloodGroupBadge bloodGroup={r.requiredBloodGroup} />
                      <EmergencyBadge level={r.emergencyLevel} />
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-blue-700" />
                      {r.hospitalBranch} ({r.city})
                    </p>
                    <p className="text-xs text-slate-500">
                      {r.bloodComponent} • {r.requiredUnits} unit(s) • Donors Accepted:{" "}
                      {r.responses?.filter((x: any) => x.invitationStatus === "ACCEPTED").length || 0}
                    </p>
                  </div>
                  <p className="text-xs text-slate-400">
                    Needed by {new Date(r.requiredDate).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PatientShell>
  );
}
