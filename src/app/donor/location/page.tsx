"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { DonorShell } from "@/components/DonorShell";
import { formatBloodGroup } from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { MapPin, ShieldCheck, RefreshCw } from "lucide-react";

const DonorMap = dynamic(() => import("@/components/DonorMap"), { ssr: false });

export default function DonorLocationPage() {
  const { notify } = useToast();
  const [donor, setDonor] = useState<any>(null);
  const [updating, setUpdating] = useState(false);

  const load = () =>
    fetch("/api/donor/profile")
      .then((r) => r.json())
      .then((j) => setDonor(j.donor));

  useEffect(() => {
    load();
  }, []);

  const updateBrowserLocation = (enableSharing: boolean) => {
    if (!enableSharing) {
      setUpdating(true);
      fetch("/api/donor/location", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sharingEnabled: false }),
      })
        .then((r) => r.json())
        .then((j) => {
          notify(j.message || "Location sharing disabled.", "info");
          load();
        })
        .finally(() => setUpdating(false));
      return;
    }

    if (!navigator.geolocation) {
      notify("Browser Geolocation API is unavailable in this browser.", "error");
      return;
    }

    setUpdating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const res = await fetch("/api/donor/location", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sharingEnabled: true,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracyMeters: pos.coords.accuracy,
          }),
        });
        const j = await res.json();
        setUpdating(false);
        if (res.ok) {
          notify("Live GPS coordinates updated with explicit consent.", "success");
          load();
        } else {
          notify(j.error || "Failed to update location.", "error");
        }
      },
      (err) => {
        setUpdating(false);
        notify(`Location permission denied or unavailable (${err.message}).`, "error");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  if (!donor) return <div className="p-8 text-sm text-slate-500">Loading location settings...</div>;

  const loc = donor.location;
  const hasCoords = loc && loc.latitude !== 0 && loc.longitude !== 0;

  return (
    <DonorShell donorName={donor.fullName} bloodGroupLabel={formatBloodGroup(donor.bloodGroup)}>
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Live Location & GPS Consent</h1>
              <p className="text-sm text-slate-500">
                Your location is shared ONLY while enabled and only while you actively use this portal. Never tracked in the background when closed.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                disabled={updating}
                onClick={() => updateBrowserLocation(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <RefreshCw className="h-4 w-4" />
                {loc?.sharingEnabled ? "Refresh Live Location" : "Enable & Share Current Location"}
              </button>
              {loc?.sharingEnabled && (
                <button
                  disabled={updating}
                  onClick={() => updateBrowserLocation(false)}
                  className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-800 hover:bg-red-100"
                >
                  Disable Sharing
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200">
              <p className="text-xs text-slate-500">Consent Status</p>
              <p className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                {loc?.sharingEnabled ? "Sharing Enabled" : "Sharing Disabled"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200">
              <p className="text-xs text-slate-500">Saved Coordinates</p>
              <p className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-red-700" />
                {hasCoords ? `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}` : "Not captured"}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200">
              <p className="text-xs text-slate-500">Last Updated</p>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {loc?.lastUpdatedAt ? new Date(loc.lastUpdatedAt).toLocaleString() : "—"}
              </p>
            </div>
          </div>
        </div>

        {hasCoords && loc.sharingEnabled && (
          <DonorMap
            centerLat={loc.latitude}
            centerLng={loc.longitude}
            hospitalLabel="Your Shared Donor Location"
            radiusKm={donor.availability?.preferredRadiusKm || 25}
            donors={[
              {
                id: donor.id,
                fullName: donor.fullName,
                bloodGroup: donor.bloodGroup,
                latitude: loc.latitude,
                longitude: loc.longitude,
                availabilityStatus: donor.availability?.status,
                city: donor.city,
              },
            ]}
          />
        )}
      </div>
    </DonorShell>
  );
}
