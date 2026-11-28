import type {
  AvailabilityStatus,
  BloodComponent,
  BloodGroup,
  EmergencyLevel,
  MedicalClearanceStatus,
} from "@prisma/client";
import {
  BLOOD_GROUP_LABELS,
  checkCompatibility,
  haversineKm,
  MEDICAL_DISCLAIMER,
} from "./compatibility";

export interface MatchDonorInput {
  donorId: string;
  fullName: string;
  bloodGroup: BloodGroup;
  availabilityStatus: AvailabilityStatus;
  medicalClearanceStatus: MedicalClearanceStatus;
  lastDonationDate: Date | null;
  donationIntervalDays: number;
  willingToDonate: boolean;
  willingnessScore: number;
  totalInvitations: number;
  acceptedInvitations: number;
  responseRate: number;
  locationSharingEnabled: boolean;
  latitude: number | null;
  longitude: number | null;
  city: string;
}

export interface RankedMatchOutput {
  donorId: string;
  rankPosition: number;
  isCompatible: boolean;
  compatibilityNote: string;
  availabilityScore: number;
  distanceScore: number;
  eligibilityScore: number;
  willingnessScore: number;
  responseHistoryScore: number;
  totalMatchingScore: number;
  distanceKm: number;
  recommendationExplanation: string;
}

export interface MatchEngineResponse {
  requestId: string;
  engineVersion: string;
  engineMode: string;
  medicalDisclaimer: string;
  totalCandidatesEvaluated: number;
  compatibleAndEligibleCount: number;
  rankedDonors: RankedMatchOutput[];
  excludedSummary: Record<string, number>;
}

function daysSince(date: Date | null): number | null {
  if (!date) return null;
  const ms = Date.now() - date.getTime();
  return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
}

function runLocalFallbackEngine(params: {
  requestId: string;
  requiredBloodGroup: BloodGroup;
  bloodComponent: BloodComponent;
  emergencyLevel: EmergencyLevel;
  hospitalLatitude: number;
  hospitalLongitude: number;
  maxRadiusKm: number;
  topK: number;
  donors: MatchDonorInput[];
}): MatchEngineResponse {
  const excluded: Record<string, number> = {
    incompatible_blood: 0,
    unverified_or_deferred_medical: 0,
    donation_interval_not_met: 0,
    unavailable_status: 0,
    outside_radius: 0,
  };

  const candidates: Array<{
    donorId: string;
    isCompatible: boolean;
    compatibilityNote: string;
    availabilityScore: number;
    distanceScore: number;
    eligibilityScore: number;
    willingnessScore: number;
    responseHistoryScore: number;
    totalMatchingScore: number;
    distanceKm: number;
    recommendationExplanation: string;
  }> = [];

  for (const donor of params.donors) {
    const compat = checkCompatibility(
      donor.bloodGroup,
      params.requiredBloodGroup,
      params.bloodComponent
    );
    if (!compat.isCompatible) {
      excluded.incompatible_blood += 1;
      continue;
    }
    if (donor.medicalClearanceStatus !== "CLEARED") {
      excluded.unverified_or_deferred_medical += 1;
      continue;
    }
    const ago = daysSince(donor.lastDonationDate);
    if (ago !== null && ago < donor.donationIntervalDays) {
      excluded.donation_interval_not_met += 1;
      continue;
    }
    if (
      donor.availabilityStatus === "NOT_ELIGIBLE_YET" ||
      donor.availabilityStatus === "TEMPORARILY_UNAVAILABLE"
    ) {
      excluded.unavailable_status += 1;
      continue;
    }

    let distKm = -1;
    if (
      donor.locationSharingEnabled &&
      donor.latitude !== null &&
      donor.longitude !== null
    ) {
      distKm = haversineKm(
        params.hospitalLatitude,
        params.hospitalLongitude,
        donor.latitude,
        donor.longitude
      );
      if (distKm > params.maxRadiusKm) {
        excluded.outside_radius += 1;
        continue;
      }
    }

    const availScore =
      donor.availabilityStatus === "AVAILABLE"
        ? 1.0
        : donor.availabilityStatus === "PENDING_VERIFICATION"
        ? 0.25
        : 0.0;
    const distScore =
      distKm < 0
        ? 0.2
        : distKm <= 2
        ? 1.0
        : distKm >= params.maxRadiusKm
        ? 0.05
        : Math.max(0.05, 1 - 0.9 * ((distKm - 2) / Math.max(1, params.maxRadiusKm - 2)));
    const eligScore = 1.0;
    const willScore = donor.willingToDonate ? donor.willingnessScore : 0.1;
    const respScore =
      donor.totalInvitations > 0
        ? Math.min(1, Math.max(0, (donor.acceptedInvitations + 2) / (donor.totalInvitations + 3)))
        : Math.min(1, Math.max(0.5, donor.responseRate));

    const total =
      Math.round(
        (0.3 * availScore +
          0.25 * distScore +
          0.25 * eligScore +
          0.1 * willScore +
          0.1 * respScore) *
          10000
      ) / 100;

    const bLabel = BLOOD_GROUP_LABELS[donor.bloodGroup];
    const distText =
      distKm >= 0
        ? `is located approximately ${distKm.toFixed(1)} km from the hospital`
        : "has not enabled live GPS sharing (ranked using non-location factors)";
    const agoText =
      ago !== null
        ? `last donated ${ago} days ago (exceeding ${donor.donationIntervalDays}-day interval)`
        : "has no recent donation within the deferral interval";
    const prefix =
      params.emergencyLevel === "CRITICAL" || params.emergencyLevel === "HIGH"
        ? "High-priority emergency match: "
        : "Recommended: ";

    candidates.push({
      donorId: donor.donorId,
      isCompatible: true,
      compatibilityNote: compat.note,
      availabilityScore: Math.round(availScore * 10000) / 100,
      distanceScore: Math.round(distScore * 10000) / 100,
      eligibilityScore: 100,
      willingnessScore: Math.round(willScore * 10000) / 100,
      responseHistoryScore: Math.round(respScore * 10000) / 100,
      totalMatchingScore: total,
      distanceKm: distKm >= 0 ? distKm : 9999,
      recommendationExplanation: `${prefix}this donor passes preliminary ${params.bloodComponent} compatibility screening (${bLabel}), has medical eligibility cleared by authorized hospital staff, is ${donor.availabilityStatus === "AVAILABLE" ? "currently marked Available" : donor.availabilityStatus.toLowerCase().replace(/_/g, " ")}, ${distText}, and ${agoText}.`,
    });
  }

  candidates.sort(
    (a, b) =>
      b.totalMatchingScore - a.totalMatchingScore ||
      a.distanceKm - b.distanceKm ||
      b.responseHistoryScore - a.responseHistoryScore
  );

  return {
    requestId: params.requestId,
    engineVersion: "rule-based-v1.0-ts-fallback",
    engineMode:
      "AI-Assisted Rule-Based Recommendation Engine (FastAPI fallback active; no untrained ML model active)",
    medicalDisclaimer: MEDICAL_DISCLAIMER,
    totalCandidatesEvaluated: params.donors.length,
    compatibleAndEligibleCount: candidates.length,
    rankedDonors: candidates.slice(0, params.topK).map((c, idx) => ({
      ...c,
      rankPosition: idx + 1,
    })),
    excludedSummary: excluded,
  };
}

export async function runDonorMatchingEngine(params: {
  requestId: string;
  requiredBloodGroup: BloodGroup;
  bloodComponent: BloodComponent;
  emergencyLevel: EmergencyLevel;
  hospitalLatitude: number;
  hospitalLongitude: number;
  maxRadiusKm: number;
  topK: number;
  donors: MatchDonorInput[];
}): Promise<MatchEngineResponse> {
  const aiUrl = process.env.AI_SERVICE_URL || "http://127.0.0.1:8001";
  const timeoutMs = Number(process.env.AI_SERVICE_TIMEOUT_MS || 4000);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const payload = {
      request_id: params.requestId,
      required_blood_group: BLOOD_GROUP_LABELS[params.requiredBloodGroup],
      blood_component: params.bloodComponent,
      emergency_level: params.emergencyLevel,
      hospital_latitude: params.hospitalLatitude,
      hospital_longitude: params.hospitalLongitude,
      max_radius_km: params.maxRadiusKm,
      top_k: params.topK,
      donors: params.donors.map((d) => ({
        donor_id: d.donorId,
        full_name: d.fullName,
        blood_group: BLOOD_GROUP_LABELS[d.bloodGroup],
        availability_status: d.availabilityStatus,
        medical_clearance_status: d.medicalClearanceStatus,
        last_donation_date: d.lastDonationDate ? d.lastDonationDate.toISOString() : null,
        donation_interval_days: d.donationIntervalDays,
        willing_to_donate: d.willingToDonate,
        willingness_score: d.willingnessScore,
        total_invitations: d.totalInvitations,
        accepted_invitations: d.acceptedInvitations,
        response_rate: d.responseRate,
        location_sharing_enabled: d.locationSharingEnabled,
        latitude: d.locationSharingEnabled ? d.latitude : null,
        longitude: d.locationSharingEnabled ? d.longitude : null,
        city: d.city,
      })),
    };

    const res = await fetch(`${aiUrl}/match`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`AI service HTTP ${res.status}`);
    }

    const data = await res.json();
    return {
      requestId: data.request_id,
      engineVersion: data.engine_version,
      engineMode: data.engine_mode,
      medicalDisclaimer: data.medical_disclaimer,
      totalCandidatesEvaluated: data.total_candidates_evaluated,
      compatibleAndEligibleCount: data.compatible_and_eligible_count,
      excludedSummary: data.excluded_summary,
      rankedDonors: (data.ranked_donors || []).map(
        (r: {
          donor_id: string;
          rank_position: number;
          is_compatible: boolean;
          compatibility_note: string;
          availability_score: number;
          distance_score: number;
          eligibility_score: number;
          willingness_score: number;
          response_history_score: number;
          total_matching_score: number;
          distance_km: number;
          recommendation_explanation: string;
        }) => ({
          donorId: r.donor_id,
          rankPosition: r.rank_position,
          isCompatible: r.is_compatible,
          compatibilityNote: r.compatibility_note,
          availabilityScore: r.availability_score,
          distanceScore: r.distance_score,
          eligibilityScore: r.eligibility_score,
          willingnessScore: r.willingness_score,
          responseHistoryScore: r.response_history_score,
          totalMatchingScore: r.total_matching_score,
          distanceKm: r.distance_km,
          recommendationExplanation: r.recommendation_explanation,
        })
      ),
    };
  } catch {
    return runLocalFallbackEngine(params);
  }
}
