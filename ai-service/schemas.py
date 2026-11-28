from typing import List, Optional, Literal
from pydantic import BaseModel, Field


class DonorCandidate(BaseModel):
    donor_id: str
    full_name: str
    blood_group: str
    availability_status: Literal[
        "AVAILABLE",
        "TEMPORARILY_UNAVAILABLE",
        "NOT_ELIGIBLE_YET",
        "PENDING_VERIFICATION",
    ]
    medical_clearance_status: Literal["PENDING", "CLEARED", "DEFERRED"]
    last_donation_date: Optional[str] = None
    donation_interval_days: int = 90
    willing_to_donate: bool = True
    willingness_score: float = Field(default=1.0, ge=0.0, le=1.0)
    total_invitations: int = 0
    accepted_invitations: int = 0
    response_rate: float = Field(default=0.8, ge=0.0, le=1.0)
    location_sharing_enabled: bool = False
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    city: str = ""


class MatchRequestPayload(BaseModel):
    request_id: str
    required_blood_group: str
    blood_component: Literal["WHOLE_BLOOD", "RBC", "PLASMA", "PLATELETS"] = "RBC"
    emergency_level: Literal["CRITICAL", "HIGH", "NORMAL"] = "NORMAL"
    hospital_latitude: float
    hospital_longitude: float
    max_radius_km: float = Field(default=50.0, gt=0.0)
    top_k: int = Field(default=20, ge=1, le=100)
    donors: List[DonorCandidate]


class RankedDonorResult(BaseModel):
    donor_id: str
    rank_position: int
    is_compatible: bool
    compatibility_note: str
    availability_score: float
    distance_score: float
    eligibility_score: float
    willingness_score: float
    response_history_score: float
    total_matching_score: float
    distance_km: float
    recommendation_explanation: str


class MatchResponsePayload(BaseModel):
    request_id: str
    engine_version: str
    engine_mode: str
    medical_disclaimer: str
    total_candidates_evaluated: int
    compatible_and_eligible_count: int
    ranked_donors: List[RankedDonorResult]
    excluded_summary: dict
