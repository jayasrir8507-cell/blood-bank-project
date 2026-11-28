"use client";

import React, { Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { HospitalShell } from "@/components/HospitalShell";
import {
  BloodGroupBadge,
  EmergencyBadge,
  MedicalDisclaimerBanner,
  StatusBadge,
} from "@/components/UiBadges";
import { useToast } from "@/components/ToastProvider";
import { BrainCircuit, Send, CheckSquare, Square, Sparkles } from "lucide-react";

const DonorMap = dynamic(() => import("@/components/DonorMap"), { ssr: false });

function AiMatchingInner() {
  const { notify } = useToast();
  const searchParams = useSearchParams();
  const initialRequestId = searchParams.get("requestId") || "";

  const [staff, setStaff] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);
  const [selectedRequestId, setSelectedRequestId] = useState(initialRequestId);
  const [adhocBg, setAdhocBg] = useState("A_POS");
  const [adhocComp, setAdhocComp] = useState("RBC");
  const [radiusKm, setRadiusKm] = useState(50);
  const [matchingData, setMatchingData] = useState<any>(null);
  const [selectedDonors, setSelectedDonors] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/hospital/profile").then((r) => r.json()),
      fetch("/api/hospital/requests").then((r) => r.json()),
    ]).then(([p, rq]) => {
      setStaff(p.staff);
      const list = rq.requests || [];
      setRequests(list);
      if (!initialRequestId) {
        const verified = list.find((x: any) =>
          ["VERIFIED", "MATCHING_IN_PROGRESS", "DONORS_INVITED"].includes(x.status)
        );
        if (verified) setSelectedRequestId(verified.id);
      }
    });
  }, [initialRequestId]);

  const runMatching = async () => {
    setRunning(true);
    setSelectedDonors([]);
    try {
      const payload = selectedRequestId
        ? { requestId: selectedRequestId, maxRadiusKm: radiusKm, topK: 20 }
        : { requiredBloodGroup: adhocBg, bloodComponent: adhocComp, maxRadiusKm: radiusKm, topK: 20 };

      const res = await fetch("/api/hospital/matching", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Matching failed.", "error");
        return;
      }
      setMatchingData(json);
      notify(`AI Matching Engine ranked ${json.rankedDonors.length} compatible & cleared donor(s).`, "success");
    } finally {
      setRunning(false);
    }
  };

  const toggleDonor = (id: string) => {
    setSelectedDonors((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const sendInvitations = async () => {
    if (!selectedRequestId) {
      notify("Select a verified Patient Blood Request before sending invitations.", "error");
      return;
    }
    if (selectedDonors.length === 0) {
      notify("Select at least one ranked donor to invite.", "error");
      return;
    }
    setInviting(true);
    try {
      const res = await fetch("/api/hospital/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: selectedRequestId, donorIds: selectedDonors }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Failed to dispatch invitations.", "error");
        return;
      }
      notify(json.message, "success");
    } finally {
      setInviting(false);
    }
  };

  if (!staff) return <div className="p-8 text-sm text-slate-500">Loading AI Matching Engine...</div>;

  const activeReq = requests.find((r) => r.id === selectedRequestId);
  const mapPins = (matchingData?.rankedDonors || [])
    .filter((r: any) => r.donor?.locationSharingEnabled && r.donor?.latitude)
    .map((r: any) => ({
      id: r.donor.id,
      fullName: r.donor.fullName,
      bloodGroup: r.donor.bloodGroup,
      latitude: r.donor.latitude,
      longitude: r.donor.longitude,
      distanceKm: r.distanceKm,
      matchingScore: r.totalMatchingScore,
      availabilityStatus: r.donor.availabilityStatus,
      city: r.donor.city,
    }));

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-800">
                <BrainCircuit className="h-3.5 w-3.5" /> AI-ASSISTED INTELLIGENT DONOR MATCHING
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
                Prioritize & Invite Verified Compatible Donors
              </h1>
            </div>
            <button
              onClick={runMatching}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-xl bg-red-800 px-6 py-3 text-sm font-bold text-white hover:bg-red-900 shadow-md disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {running ? "Evaluating Donors..." : "Run AI Donor Matching"}
            </button>
          </div>

          <MedicalDisclaimerBanner compact />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Verified Blood Request (or Ad-Hoc Screening)
              </label>
              <select
                value={selectedRequestId}
                onChange={(e) => setSelectedRequestId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                <option value="">-- Ad-Hoc Compatibility & Proximity Screening --</option>
                {requests.map((r) => (
                  <option key={r.id} value={r.id}>
                    [{r.emergencyLevel}] {r.patientName} — {r.requiredBloodGroup.replace("_POS", "+").replace("_NEG", "-")} {r.bloodComponent} ({r.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Max Search Radius (km)</label>
              <input
                type="number"
                min={5}
                max={500}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            {!selectedRequestId && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group</label>
                  <select
                    value={adhocBg}
                    onChange={(e) => setAdhocBg(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    {["A_POS","A_NEG","B_POS","B_NEG","AB_POS","AB_NEG","O_POS","O_NEG"].map((bg) => (
                      <option key={bg} value={bg}>{bg.replace("_POS","+").replace("_NEG","-")}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Component</label>
                  <select
                    value={adhocComp}
                    onChange={(e) => setAdhocComp(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    <option value="RBC">RBC</option>
                    <option value="PLASMA">Plasma (FFP)</option>
                    <option value="PLATELETS">Platelets</option>
                    <option value="WHOLE_BLOOD">Whole Blood</option>
                  </select>
                </div>
              </>
            )}
          </div>

          {activeReq && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <BloodGroupBadge bloodGroup={activeReq.requiredBloodGroup} />
                <EmergencyBadge level={activeReq.emergencyLevel} />
                <StatusBadge status={activeReq.status} />
                <span className="font-bold text-slate-900">{activeReq.patientName}</span>
                <span className="text-slate-600">({activeReq.bloodComponent}, {activeReq.requiredUnits} units)</span>
              </div>
              {activeReq.status === "PENDING_HOSPITAL_VERIFICATION" && (
                <Link href="/hospital/requests" className="font-bold text-red-700 underline">
                  Verify Request First →
                </Link>
              )}
            </div>
          )}
        </div>

        {matchingData && (
          <div className="space-y-6">
            {/* Engine Metadata & Filter Summary */}
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-950">
              <div>
                <p className="font-bold">{matchingData.engineMode}</p>
                <p className="text-blue-800">
                  Evaluated {matchingData.totalCandidatesEvaluated} donors •{" "}
                  <strong>{matchingData.compatibleAndEligibleCount}</strong> passed mandatory compatibility, medical clearance & interval filters
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(matchingData.excludedSummary || {}).map(([k, v]: any) => (
                  <span key={k} className="rounded-lg bg-white px-2.5 py-1 border border-blue-200 font-medium">
                    {k.replace(/_/g, " ")}: {v}
                  </span>
                ))}
              </div>
            </div>

            {/* Action bar for invitations */}
            {selectedRequestId && matchingData.rankedDonors.length > 0 && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
                <p className="text-sm font-semibold text-slate-700">
                  Selected <strong>{selectedDonors.length}</strong> donor(s) for emergency invitation
                </p>
                <button
                  onClick={sendInvitations}
                  disabled={inviting || selectedDonors.length === 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {inviting ? "Dispatching..." : "Send Donation Invitations"}
                </button>
              </div>
            )}

            {/* Ranked Donor Cards */}
            <div className="space-y-4">
              {matchingData.rankedDonors.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No donors passed all mandatory compatibility, clinical clearance, and radius filters. Try expanding the search radius.
                </div>
              ) : (
                matchingData.rankedDonors.map((r: any) => {
                  const checked = selectedDonors.includes(r.donor.id);
                  return (
                    <div
                      key={r.donor.id}
                      className={`rounded-2xl border p-5 bg-white shadow-card transition-all ${
                        checked ? "border-blue-600 ring-2 ring-blue-100" : "border-slate-200"
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => toggleDonor(r.donor.id)}
                            className="mt-1 text-blue-700"
                            aria-label="Select donor"
                          >
                            {checked ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5 text-slate-400" />}
                          </button>
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-lg bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                                Rank #{r.rankPosition}
                              </span>
                              <BloodGroupBadge bloodGroup={r.donor.bloodGroup} />
                              <StatusBadge status={r.donor.availabilityStatus} />
                              <StatusBadge status={r.donor.medicalClearanceStatus} />
                            </div>
                            <Link
                              href={`/hospital/donors/${r.donor.id}`}
                              className="text-base font-extrabold text-slate-900 hover:text-blue-700 hover:underline block"
                            >
                              {r.donor.fullName}
                            </Link>
                            <p className="text-xs text-slate-500">
                              City: {r.donor.city}, {r.donor.state} • Distance:{" "}
                              <strong>
                                {r.distanceKm < 9000 ? `${r.distanceKm.toFixed(1)} km` : "GPS not shared"}
                              </strong>{" "}
                              • Last Donation:{" "}
                              {r.donor.lastDonationDate
                                ? new Date(r.donor.lastDonationDate).toLocaleDateString()
                                : "No prior record"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-[11px] font-semibold uppercase text-slate-500">AI Priority Score</p>
                            <p className="text-3xl font-extrabold text-red-800">{r.totalMatchingScore}%</p>
                          </div>
                        </div>
                      </div>

                      {/* Transparent Weight Breakdown */}
                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                        <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                          <p className="font-bold text-slate-900">{r.availabilityScore}%</p>
                          <p className="text-[11px] text-slate-500">Availability (30%)</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                          <p className="font-bold text-slate-900">{r.distanceScore}%</p>
                          <p className="text-[11px] text-slate-500">Distance (25%)</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                          <p className="font-bold text-slate-900">{r.eligibilityScore}%</p>
                          <p className="text-[11px] text-slate-500">Eligibility (25%)</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                          <p className="font-bold text-slate-900">{r.willingnessScore}%</p>
                          <p className="text-[11px] text-slate-500">Willingness (10%)</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                          <p className="font-bold text-slate-900">{r.responseHistoryScore}%</p>
                          <p className="text-[11px] text-slate-500">Response Hist (10%)</p>
                        </div>
                      </div>

                      {/* Factual AI Recommendation Explanation */}
                      <div className="mt-3 rounded-xl bg-red-50/50 border border-red-100 p-3 text-xs text-slate-700 space-y-1">
                        <p>
                          <strong className="text-red-900">AI Explanation:</strong> {r.recommendationExplanation}
                        </p>
                        <p className="text-slate-500">
                          <strong>Compatibility Screening:</strong> {r.compatibilityNote}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {matchingData.hospitalCoordinates && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-3">
                <h2 className="text-base font-bold text-slate-900">
                  Interactive Map of AI-Ranked Consented Donors ({mapPins.length} with GPS consent)
                </h2>
                <DonorMap
                  centerLat={matchingData.hospitalCoordinates.latitude}
                  centerLng={matchingData.hospitalCoordinates.longitude}
                  hospitalLabel={staff.branch?.branchName}
                  radiusKm={radiusKm}
                  donors={mapPins}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </HospitalShell>
  );
}

export default function HospitalAiMatchingPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading AI Matching Engine...</div>}>
      <AiMatchingInner />
    </Suspense>
  );
}
