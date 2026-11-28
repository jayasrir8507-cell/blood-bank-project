import math
from datetime import datetime, timezone
from typing import List, Optional, Tuple
import numpy as np
import pandas as pd

from compatibility import check_blood_compatibility
from schemas import MatchRequestPayload, MatchResponsePayload, RankedDonorResult

ENGINE_VERSION = "rule-based-v1.0"
ENGINE_MODE = "AI-Assisted Rule-Based Recommendation Engine (No untrained ML model active)"
MEDICAL_DISCLAIMER = (
    "Operational prioritization score only. It does NOT represent transfusion probability "
    "or clinical suitability. Blood compatibility, crossmatching, and donor eligibility "
    "must be verified by qualified medical professionals."
)

# Transparent operational weights (post mandatory compatibility & eligibility filters)
WEIGHT_AVAILABILITY = 0.30
WEIGHT_DISTANCE = 0.25
WEIGHT_ELIGIBILITY = 0.25
WEIGHT_WILLINGNESS = 0.10
WEIGHT_RESPONSE_HISTORY = 0.10


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance in kilometers between two coordinates."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lam = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lam / 2.0) ** 2
    return round(2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a)), 2)


def days_since_donation(last_donation_iso: Optional[str]) -> Optional[int]:
    if not last_donation_iso:
        return None
    try:
        cleaned = last_donation_iso.replace("Z", "+00:00")
        dt = datetime.fromisoformat(cleaned)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        delta = datetime.now(timezone.utc) - dt
        return max(0, delta.days)
    except ValueError:
        return None


def compute_availability_score(status: str) -> float:
    mapping = {
        "AVAILABLE": 1.0,
        "PENDING_VERIFICATION": 0.25,
        "TEMPORARILY_UNAVAILABLE": 0.0,
        "NOT_ELIGIBLE_YET": 0.0,
    }
    return mapping.get(status, 0.0)


def compute_distance_score(distance_km: float, max_radius_km: float) -> float:
    if distance_km < 0:
        return 0.20  # Fallback when donor has not consented to live GPS sharing
    if distance_km <= 2.0:
        return 1.0
    if distance_km >= max_radius_km:
        return 0.05
    # Smooth decay between 2 km and max_radius_km
    ratio = (distance_km - 2.0) / max(1.0, max_radius_km - 2.0)
    return round(max(0.05, 1.0 - 0.90 * ratio), 4)


def compute_response_history_score(
    total_invitations: int,
    accepted_invitations: int,
    stored_rate: float,
) -> float:
    """Laplace-smoothed operational responsiveness score."""
    if total_invitations <= 0:
        return round(min(1.0, max(0.5, stored_rate)), 4)
    smoothed = (accepted_invitations + 2.0) / (total_invitations + 3.0)
    return round(min(1.0, max(0.0, smoothed)), 4)


def build_explanation(
    blood_group: str,
    component: str,
    availability_status: str,
    distance_km: Optional[float],
    location_shared: bool,
    days_ago: Optional[int],
    interval_days: int,
    response_score: float,
    total_invitations: int,
    emergency_level: str,
) -> str:
    reasons: List[str] = [
        f"passes preliminary {component} compatibility screening ({blood_group})",
        "has medical eligibility cleared by authorized hospital staff",
    ]
    if availability_status == "AVAILABLE":
        reasons.append("is currently marked Available")
    else:
        reasons.append(f"has availability status {availability_status.replace('_', ' ').lower()}")

    if location_shared and distance_km is not None and distance_km >= 0:
        reasons.append(f"is located approximately {distance_km:.1f} km from the hospital")
    else:
        reasons.append("has not enabled live GPS sharing (ranked using non-location factors)")

    if days_ago is not None:
        reasons.append(f"last donated {days_ago} days ago (exceeding {interval_days}-day interval)")
    else:
        reasons.append("has no recent donation within the deferral interval")

    if total_invitations > 0:
        reasons.append(f"has a {round(response_score * 100)}% operational response score")

    prefix = "High-priority emergency match: " if emergency_level in ("CRITICAL", "HIGH") else "Recommended: "
    return prefix + "this donor " + ", ".join(reasons[:-1]) + ", and " + reasons[-1] + "."


def rank_donors(payload: MatchRequestPayload) -> MatchResponsePayload:
    rows = []
    excluded = {
        "incompatible_blood": 0,
        "unverified_or_deferred_medical": 0,
        "donation_interval_not_met": 0,
        "unavailable_status": 0,
        "outside_radius": 0,
    }

    for donor in payload.donors:
        # Hard Filter 1: Medically reviewed blood & component compatibility
        is_compat, compat_note = check_blood_compatibility(
            donor.blood_group,
            payload.required_blood_group,
            payload.blood_component,
        )
        if not is_compat:
            excluded["incompatible_blood"] += 1
            continue

        # Hard Filter 2: Authorized clinical clearance
        if donor.medical_clearance_status != "CLEARED":
            excluded["unverified_or_deferred_medical"] += 1
            continue

        # Hard Filter 3: Donation interval rule
        days_ago = days_since_donation(donor.last_donation_date)
        if days_ago is not None and days_ago < donor.donation_interval_days:
            excluded["donation_interval_not_met"] += 1
            continue

        # Hard Filter 4: Availability must not be explicitly ineligible or unavailable
        if donor.availability_status in ("NOT_ELIGIBLE_YET", "TEMPORARILY_UNAVAILABLE"):
            excluded["unavailable_status"] += 1
            continue

        # Distance calculation ONLY if donor consented to live location sharing
        if (
            donor.location_sharing_enabled
            and donor.latitude is not None
            and donor.longitude is not None
        ):
            dist_km = haversine_km(
                payload.hospital_latitude,
                payload.hospital_longitude,
                donor.latitude,
                donor.longitude,
            )
            if dist_km > payload.max_radius_km:
                excluded["outside_radius"] += 1
                continue
        else:
            dist_km = -1.0  # Sentinel for location not shared

        avail_score = compute_availability_score(donor.availability_status)
        dist_score = compute_distance_score(dist_km, payload.max_radius_km)
        elig_score = 1.0  # Cleared + interval satisfied
        will_score = round(donor.willingness_score if donor.willing_to_donate else 0.1, 4)
        resp_score = compute_response_history_score(
            donor.total_invitations,
            donor.accepted_invitations,
            donor.response_rate,
        )

        explanation = build_explanation(
            blood_group=donor.blood_group,
            component=payload.blood_component,
            availability_status=donor.availability_status,
            distance_km=dist_km if dist_km >= 0 else None,
            location_shared=donor.location_sharing_enabled and dist_km >= 0,
            days_ago=days_ago,
            interval_days=donor.donation_interval_days,
            response_score=resp_score,
            total_invitations=donor.total_invitations,
            emergency_level=payload.emergency_level,
        )

        rows.append(
            {
                "donor_id": donor.donor_id,
                "is_compatible": True,
                "compatibility_note": compat_note,
                "availability_score": avail_score,
                "distance_score": dist_score,
                "eligibility_score": elig_score,
                "willingness_score": will_score,
                "response_history_score": resp_score,
                "distance_km": dist_km if dist_km >= 0 else 9999.0,
                "recommendation_explanation": explanation,
            }
        )

    if not rows:
        return MatchResponsePayload(
            request_id=payload.request_id,
            engine_version=ENGINE_VERSION,
            engine_mode=ENGINE_MODE,
            medical_disclaimer=MEDICAL_DISCLAIMER,
            total_candidates_evaluated=len(payload.donors),
            compatible_and_eligible_count=0,
            ranked_donors=[],
            excluded_summary=excluded,
        )

    df = pd.DataFrame(rows)
    weights = np.array(
        [
            WEIGHT_AVAILABILITY,
            WEIGHT_DISTANCE,
            WEIGHT_ELIGIBILITY,
            WEIGHT_WILLINGNESS,
            WEIGHT_RESPONSE_HISTORY,
        ]
    )
    feature_matrix = df[
        [
            "availability_score",
            "distance_score",
            "eligibility_score",
            "willingness_score",
            "response_history_score",
        ]
    ].to_numpy(dtype=float)

    df["total_matching_score"] = np.round((feature_matrix @ weights) * 100.0, 2)
    df = df.sort_values(
        by=["total_matching_score", "distance_km", "response_history_score"],
        ascending=[False, True, False],
    ).reset_index(drop=True)

    df_top = df.head(payload.top_k)
    ranked: List[RankedDonorResult] = []
    for idx, row in df_top.iterrows():
        ranked.append(
            RankedDonorResult(
                donor_id=str(row["donor_id"]),
                rank_position=int(idx) + 1,
                is_compatible=bool(row["is_compatible"]),
                compatibility_note=str(row["compatibility_note"]),
                availability_score=round(float(row["availability_score"]) * 100.0, 2),
                distance_score=round(float(row["distance_score"]) * 100.0, 2),
                eligibility_score=round(float(row["eligibility_score"]) * 100.0, 2),
                willingness_score=round(float(row["willingness_score"]) * 100.0, 2),
                response_history_score=round(float(row["response_history_score"]) * 100.0, 2),
                total_matching_score=float(row["total_matching_score"]),
                distance_km=float(row["distance_km"]),
                recommendation_explanation=str(row["recommendation_explanation"]),
            )
        )

    return MatchResponsePayload(
        request_id=payload.request_id,
        engine_version=ENGINE_VERSION,
        engine_mode=ENGINE_MODE,
        medical_disclaimer=MEDICAL_DISCLAIMER,
        total_candidates_evaluated=len(payload.donors),
        compatible_and_eligible_count=len(df),
        ranked_donors=ranked,
        excluded_summary=excluded,
    )
