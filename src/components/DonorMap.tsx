"use client";

import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import { formatBloodGroup } from "./UiBadges";

export interface MapDonorPin {
  id: string;
  fullName: string;
  bloodGroup: string;
  latitude: number;
  longitude: number;
  distanceKm?: number | null;
  availabilityStatus?: string;
  matchingScore?: number;
  city?: string;
}

interface DonorMapProps {
  centerLat: number;
  centerLng: number;
  hospitalLabel?: string;
  radiusKm?: number;
  donors: MapDonorPin[];
  heightClass?: string;
}

export default function DonorMap({
  centerLat,
  centerLng,
  hospitalLabel = "Hospital Blood Bank",
  radiusKm = 25,
  donors,
  heightClass = "h-[420px]",
}: DonorMapProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={`${heightClass} w-full rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center text-sm text-slate-500`}
      >
        Loading OpenStreetMap...
      </div>
    );
  }

  const hospitalIcon = L.divIcon({
    className: "",
    html: `<div style="background:#1D4ED8;color:white;border:2px solid white;border-radius:9999px;width:30px;height:30px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 2px 6px rgba(0,0,0,0.3);">H</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

  const makeDonorIcon = (bg: string, score?: number) =>
    L.divIcon({
      className: "",
      html: `<div style="background:${
        score && score >= 85 ? "#991B1B" : "#DC2626"
      };color:white;border:2px solid white;border-radius:9999px;padding:2px 6px;min-width:30px;height:26px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;box-shadow:0 2px 6px rgba(0,0,0,0.28);">${formatBloodGroup(
        bg
      )}</div>`,
      iconSize: [34, 26],
      iconAnchor: [17, 13],
    });

  return (
    <div className={`${heightClass} w-full overflow-hidden rounded-2xl border border-slate-200 shadow-card`}>
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={11}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {radiusKm > 0 && (
          <Circle
            center={[centerLat, centerLng]}
            radius={radiusKm * 1000}
            pathOptions={{ color: "#1D4ED8", fillColor: "#DBEAFE", fillOpacity: 0.14, weight: 1.5 }}
          />
        )}

        <Marker position={[centerLat, centerLng]} icon={hospitalIcon}>
          <Popup>
            <div className="text-xs">
              <p className="font-bold text-blue-800">{hospitalLabel}</p>
              <p className="text-slate-600">Search radius: {radiusKm} km</p>
            </div>
          </Popup>
        </Marker>

        {donors.map((d) => (
          <Marker
            key={d.id}
            position={[d.latitude, d.longitude]}
            icon={makeDonorIcon(d.bloodGroup, d.matchingScore)}
          >
            <Popup>
              <div className="text-xs space-y-1 min-w-[160px]">
                <p className="font-bold text-slate-900">{d.fullName}</p>
                <p className="text-red-800 font-semibold">
                  Blood Group: {formatBloodGroup(d.bloodGroup)}
                </p>
                {d.matchingScore !== undefined && (
                  <p className="text-blue-700 font-semibold">
                    AI Priority Score: {d.matchingScore}%
                  </p>
                )}
                {d.distanceKm !== undefined && d.distanceKm !== null && d.distanceKm < 9000 && (
                  <p className="text-slate-600">Approx. Distance: {d.distanceKm.toFixed(1)} km</p>
                )}
                {d.availabilityStatus && (
                  <p className="text-slate-600">
                    Status: {d.availabilityStatus.replace(/_/g, " ")}
                  </p>
                )}
                {d.city && <p className="text-slate-500">City: {d.city}</p>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
