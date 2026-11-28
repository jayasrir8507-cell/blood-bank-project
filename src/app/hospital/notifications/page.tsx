"use client";

import React, { useEffect, useState } from "react";
import { HospitalShell } from "@/components/HospitalShell";
import { StatusBadge } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { CheckCheck } from "lucide-react";

export default function HospitalNotificationsPage() {
  const { notify } = useToast();
  const [staff, setStaff] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);

  const load = async () => {
    const [p, n] = await Promise.all([
      fetch("/api/hospital/profile").then((r) => r.json()),
      fetch("/api/notifications").then((r) => r.json()),
    ]);
    setStaff(p.staff);
    setNotifications(n.notifications || []);
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    notify("Hospital notifications marked as read.", "success");
    load();
  };

  if (!staff) return <div className="p-8 text-sm text-slate-500">Loading notifications...</div>;

  return (
    <HospitalShell
      staffName={staff.fullName}
      branchLabel={staff.branch?.branchName}
      unreadNotifications={notifications.filter((n) => !n.isRead).length}
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900">Hospital Notification Center</h1>
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        </div>

        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-xl border p-4 ${
                n.isRead ? "border-slate-200 bg-white" : "border-red-200 bg-red-50/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-900">{n.title}</p>
                <StatusBadge status={n.type} />
              </div>
              <p className="mt-1 text-xs text-slate-600">{n.message}</p>
              <p className="mt-2 text-[11px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</p>
            </div>
          ))}
        </div>
      </div>
    </HospitalShell>
  );
}
