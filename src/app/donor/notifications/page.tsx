"use client";

import React, { useEffect, useState } from "react";
import { DonorShell } from "@/components/DonorShell";
import { StatusBadge, formatBloodGroup } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { CheckCheck } from "lucide-react";

export default function DonorNotificationsPage() {
  const { notify } = useToast();
  const [donor, setDonor] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);

  const load = async () => {
    const [p, n] = await Promise.all([
      fetch("/api/donor/profile").then((x) => x.json()),
      fetch("/api/notifications").then((x) => x.json()),
    ]);
    setDonor(p.donor);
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
    notify("All notifications marked as read.", "success");
    load();
  };

  const markOne = async (notificationId: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId }),
    });
    load();
  };

  if (!donor) return <div className="p-8 text-sm text-slate-500">Loading notifications...</div>;

  return (
    <DonorShell
      donorName={donor.fullName}
      bloodGroupLabel={formatBloodGroup(donor.bloodGroup)}
      unreadNotifications={notifications.filter((n) => !n.isRead).length}
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900">Notification Center</h1>
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500 py-6">No notifications yet.</p>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => !n.isRead && markOne(n.id)}
                className={`rounded-xl border p-4 cursor-pointer transition-colors ${
                  n.isRead ? "border-slate-200 bg-white" : "border-red-200 bg-red-50/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <StatusBadge status={n.type} />
                </div>
                <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                <p className="mt-2 text-[11px] text-slate-400">
                  {new Date(n.createdAt).toLocaleString()} • {n.isRead ? "Read" : "Unread (click to mark read)"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </DonorShell>
  );
}
