"use client";

import React, { useEffect, useState } from "react";
import { HospitalShell } from "@/components/HospitalShell";

export default function HospitalAuditLogsPage() {
  const [staff, setStaff] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/hospital/profile").then((r) => r.json()),
      fetch("/api/hospital/audit-logs").then((r) => r.json()),
    ]).then(([p, l]) => {
      setStaff(p.staff);
      setLogs(l.logs || []);
    });
  }, []);

  if (!staff) return <div className="p-8 text-sm text-slate-500">Loading Audit Logs...</div>;

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Immutable Hospital Audit Logs</h1>
          <p className="text-xs text-slate-500">
            Tracks Hospital ID, Staff ID, Accessed Donor ID, Accessed Information, Action Performed, Timestamp, and Access Reason.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Staff Officer</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Accessed Donor</th>
                <th className="py-2 pr-3">Information</th>
                <th className="py-2">Access Reason</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-slate-100">
                  <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">
                    {log.staff?.fullName}
                    <span className="block text-[10px] text-slate-400">{log.staff?.licenseNumber}</span>
                  </td>
                  <td className="py-2.5 pr-3 font-mono font-bold text-blue-800">{log.actionPerformed}</td>
                  <td className="py-2.5 pr-3">{log.accessedDonor?.fullName || "—"}</td>
                  <td className="py-2.5 pr-3">{log.accessedInformation}</td>
                  <td className="py-2.5 text-slate-600">{log.accessReason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </HospitalShell>
  );
}
