"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { HospitalShell } from "@/components/HospitalShell";
import { HospitalCharts } from "@/components/HospitalCharts";
import { BloodGroupBadge, EmergencyBadge, StatusBadge } from "@/components/UiBadges";
import { Users, UserCheck, ClipboardList, Siren, CheckCircle2, BrainCircuit, ArrowRight } from "lucide-react";

const DonorMap = dynamic(() => import("@/components/DonorMap"), { ssr: false });

export default function HospitalDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [donors, setDonors] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/hospital/dashboard"),
      fetch("/api/hospital/donors"),
      fetch("/api/hospital/profile"),
    ]).then(async ([dRes, dnRes, pRes]) => {
      if (dRes.status === 401) {
        window.location.href = "/hospital/login";
        return;
      }
      setData(await dRes.json());
      const dn = await dnRes.json();
      setDonors(dn.donors || []);
      const pr = await pRes.json();
      setProfile(pr.staff);
    });
  }, []);

  if (!data || !profile) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading Hospital Dashboard...</div>;
  }

  const stats = data.stats;
  const branch = data.branch;
  const mapDonors = donors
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

  const cards = [
    { label: "Total Registered Donors", value: stats.totalDonors, icon: <Users className="h-5 w-5 text-blue-700" /> },
    { label: "Available Donors", value: stats.availableDonors, icon: <UserCheck className="h-5 w-5 text-emerald-700" /> },
    { label: "Active Blood Requests", value: stats.activeRequests, icon: <ClipboardList className="h-5 w-5 text-indigo-700" /> },
    { label: "Emergency Requests", value: stats.emergencyRequests, icon: <Siren className="h-5 w-5 text-red-700" /> },
    { label: "Donor Acceptances", value: `${stats.donorResponsesAccepted}/${stats.donorResponsesTotal}`, icon: <CheckCircle2 className="h-5 w-5 text-emerald-700" /> },
    { label: "Completed Requests", value: stats.completedRequests, icon: <CheckCircle2 className="h-5 w-5 text-blue-700" /> },
  ];

  return (
    <HospitalShell staffName={profile.fullName} branchLabel={branch?.branchName}>
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-blue-900 to-blue-800 p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-200">
              {profile.hospital?.name} • Branch {branch?.branchCode}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold">Hospital Blood Bank Command Center</h1>
            <p className="text-sm text-blue-100 mt-0.5">
              {profile.fullName} ({profile.staffRole.replace(/_/g, " ")})
            </p>
          </div>
          <Link
            href="/hospital/ai-matching"
            className="inline-flex items-center gap-2 rounded-xl bg-red-700 px-5 py-3 text-xs font-bold text-white hover:bg-red-800 shadow-sm"
          >
            <BrainCircuit className="h-4 w-4" />
            Launch AI Donor Matching
          </Link>
        </div>

        {/* 6 Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {cards.map((c) => (
            <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between mb-2">
                {c.icon}
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{c.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{c.label}</p>
            </div>
          ))}
        </div>

        {/* Recharts */}
        <HospitalCharts
          bloodGroupDistribution={data.charts.bloodGroupDistribution}
          availabilityDistribution={data.charts.availabilityDistribution}
        />

        {/* Recent Requests + Nearby Donor Map */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Recent Blood & Emergency Requests</h2>
              <Link href="/hospital/requests" className="text-xs font-bold text-blue-700 hover:underline">
                Manage All
              </Link>
            </div>
            <div className="space-y-3">
              {data.recentRequests.map((req: any) => (
                <div key={req.id} className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <BloodGroupBadge bloodGroup={req.requiredBloodGroup} />
                      <EmergencyBadge level={req.emergencyLevel} />
                      <StatusBadge status={req.status} />
                    </div>
                    <p className="text-sm font-bold text-slate-900">{req.patientName}</p>
                    <p className="text-xs text-slate-500">
                      {req.bloodComponent} • {req.requiredUnits} unit(s) • AI Matches: {req.matchingResults?.length || 0}
                    </p>
                  </div>
                  <Link
                    href={`/hospital/ai-matching?requestId=${req.id}`}
                    className="rounded-lg bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
                    title="Run AI Donor Matching"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Consented Nearby Donors Map</h2>
                <p className="text-xs text-slate-500">Showing only donors with explicit location sharing enabled</p>
              </div>
              <Link href="/hospital/map" className="text-xs font-bold text-blue-700 hover:underline">
                Full Map
              </Link>
            </div>
            {branch && (
              <DonorMap
                centerLat={branch.latitude}
                centerLng={branch.longitude}
                hospitalLabel={branch.branchName}
                radiusKm={35}
                donors={mapDonors}
                heightClass="h-[340px]"
              />
            )}
          </div>
        </div>

        {/* Recent Audit Activities */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Audited Hospital Activities</h2>
            <Link href="/hospital/audit-logs" className="text-xs font-bold text-blue-700 hover:underline">
              Full Audit Log
            </Link>
          </div>
          <div className="space-y-2">
            {data.recentAuditLogs.map((log: any) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between border-b border-slate-100 py-2 text-xs gap-2">
                <div>
                  <span className="font-bold text-slate-900">{log.actionPerformed}</span>
                  <span className="text-slate-500"> — {log.staff?.fullName}</span>
                  {log.accessedDonor && (
                    <span className="text-red-800 font-semibold"> ({log.accessedDonor.fullName})</span>
                  )}
                </div>
                <span className="text-slate-400">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </HospitalShell>
  );
}
