"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DonorShell } from "@/components/DonorShell";
import { BloodGroupBadge, StatusBadge, EmergencyBadge, formatBloodGroup } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { Calendar, MapPin, Bell, CheckCircle, XCircle, ArrowRight } from "lucide-react";

interface DonorDashboardData {
  donor: any;
  invitations: any[];
  regionalEmergencies: any[];
  notifications: any[];
  unreadCount: number;
  history: any[];
}

export default function DonorDashboardPage() {
  const { notify } = useToast();
  const [data, setData] = useState<DonorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [pRes, rRes, nRes, hRes] = await Promise.all([
        fetch("/api/donor/profile"),
        fetch("/api/donor/requests"),
        fetch("/api/notifications"),
        fetch("/api/donor/history"),
      ]);
      if (pRes.status === 401) {
        window.location.href = "/login";
        return;
      }
      const pJson = await pRes.json();
      const rJson = await rRes.json();
      const nJson = await nRes.json();
      const hJson = await hRes.json();
      setData({
        donor: pJson.donor,
        invitations: rJson.invitations || [],
        regionalEmergencies: rJson.regionalEmergencies || [],
        notifications: nJson.notifications || [],
        unreadCount: nJson.unreadCount || 0,
        history: hJson.history || [],
      });
    } catch {
      notify("Failed to load donor dashboard.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const respondInvitation = async (id: string, decision: "ACCEPTED" | "REJECTED") => {
    const res = await fetch(`/api/donor/requests/${id}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Failed to update response.", "error");
      return;
    }
    notify(`Invitation ${decision.toLowerCase()}! Hospital notified.`, "success");
    load();
  };

  if (loading || !data?.donor) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading Donor Dashboard...
      </div>
    );
  }

  const d = data.donor;
  const pendingInvitations = data.invitations.filter((i) => i.invitationStatus === "INVITED");
  const fields = [d.fullName, d.currentAddress, d.city, d.emergencyContactNumber, d.medicalHistory?.medicalHistorySummary];
  const completionPct = Math.round((fields.filter(Boolean).length / fields.length) * 100);

  return (
    <DonorShell
      donorName={d.fullName}
      bloodGroupLabel={formatBloodGroup(d.bloodGroup)}
      unreadNotifications={data.unreadCount}
    >
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-red-900 to-red-800 p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-red-200">
              Welcome back, Volunteer Donor
            </p>
            <h1 className="mt-1 text-2xl font-extrabold">{d.fullName}</h1>
            <p className="mt-1 text-sm text-red-100">
              Profile Completion: <strong>{completionPct}%</strong> • City: {d.city}, {d.state}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/10 backdrop-blur px-4 py-2.5 text-center border border-white/20">
              <p className="text-[11px] text-red-100">Blood Group</p>
              <p className="text-2xl font-extrabold">{formatBloodGroup(d.bloodGroup)}</p>
            </div>
            <Link
              href="/donor/availability"
              className="rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-red-900 hover:bg-red-50"
            >
              Manage Availability
            </Link>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-2">
            <p className="text-xs font-semibold text-slate-500">Availability Status</p>
            <StatusBadge status={d.availability?.status || "PENDING_VERIFICATION"} />
            <p className="text-xs text-slate-500 pt-1">
              Medical Clearance: <StatusBadge status={d.medicalHistory?.medicalClearanceStatus || "PENDING"} />
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-red-700" /> Last Donation
            </p>
            <p className="text-lg font-bold text-slate-900">
              {d.lastDonationDate ? new Date(d.lastDonationDate).toLocaleDateString() : "No record yet"}
            </p>
            <p className="text-xs text-slate-500">Total verified donations: {data.history.length}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-blue-700" /> Location Sharing
            </p>
            <p className="text-lg font-bold text-slate-900">
              {d.location?.sharingEnabled ? "Enabled (Consented)" : "Disabled"}
            </p>
            <Link href="/donor/location" className="text-xs font-semibold text-blue-700 hover:underline">
              Configure GPS Consent →
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Bell className="h-3.5 w-3.5 text-amber-600" /> Pending Invitations
            </p>
            <p className="text-2xl font-extrabold text-red-800">{pendingInvitations.length}</p>
            <p className="text-xs text-slate-500">{data.unreadCount} unread notifications</p>
          </div>
        </div>

        {/* Pending Invitations + Regional Emergencies */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Hospital Donation Invitations</h2>
              <Link href="/donor/requests" className="text-xs font-semibold text-red-800 hover:underline">
                View All
              </Link>
            </div>

            {data.invitations.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No hospital invitations received yet.</p>
            ) : (
              <div className="space-y-3">
                {data.invitations.slice(0, 4).map((inv) => (
                  <div key={inv.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <BloodGroupBadge bloodGroup={inv.request.requiredBloodGroup} />
                        <EmergencyBadge level={inv.request.emergencyLevel} />
                      </div>
                      <StatusBadge status={inv.invitationStatus} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{inv.request.hospitalBranch}</p>
                      <p className="text-xs text-slate-600">
                        {inv.request.bloodComponent} • {inv.request.requiredUnits} unit(s) • {inv.request.city}
                      </p>
                    </div>
                    {inv.invitationStatus === "INVITED" && (
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => respondInvitation(inv.id, "ACCEPTED")}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle className="h-3.5 w-3.5" /> Accept
                        </button>
                        <button
                          onClick={() => respondInvitation(inv.id, "REJECTED")}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Verified Emergency Blood Alerts</h2>
              <Link href="/donor/notifications" className="text-xs font-semibold text-blue-700 hover:underline">
                Notifications
              </Link>
            </div>
            {data.regionalEmergencies.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No active critical/high emergency alerts right now.</p>
            ) : (
              <div className="space-y-3">
                {data.regionalEmergencies.slice(0, 4).map((em) => (
                  <div key={em.id} className="rounded-xl bg-red-50/50 border border-red-100 p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <BloodGroupBadge bloodGroup={em.requiredBloodGroup} />
                        <EmergencyBadge level={em.emergencyLevel} />
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-slate-900">{em.hospitalBranch}</p>
                      <p className="text-xs text-slate-600">
                        {em.bloodComponent} • {em.requiredUnits} unit(s) • {em.city}
                      </p>
                    </div>
                    <Link
                      href="/donor/requests"
                      className="rounded-lg bg-white border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DonorShell>
  );
}
