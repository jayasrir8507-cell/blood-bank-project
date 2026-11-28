from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from compatibility import check_blood_compatibility
from matching_engine import ENGINE_MODE, ENGINE_VERSION, MEDICAL_DISCLAIMER, rank_donors
from schemas import MatchRequestPayload, MatchResponsePayload

app = FastAPI(
    title="PulseAI Blood Donor Matching Engine",
    version="1.0.0",
    description=(
        "AI-assisted rule-based donor prioritization microservice. "
        "Does not replace clinical crossmatching or medical eligibility clearance."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


class CompatibilityCheckRequest(BaseModel):
    donor_blood_group: str
    recipient_blood_group: str
    component: str = "RBC"


@app.get("/health")
def health():
    return {
        "status": "ok",
        "engine_version": ENGINE_VERSION,
        "engine_mode": ENGINE_MODE,
        "ml_model_active": False,
        "ml_note": (
            "No machine-learning classifier trained on synthetic data is active. "
            "Using transparent weighted operational ranking post mandatory clinical filters."
        ),
    }


@app.post("/compatibility")
def compatibility_check(req: CompatibilityCheckRequest):
    compatible, note = check_blood_compatibility(
        req.donor_blood_group,
        req.recipient_blood_group,
        req.component,
    )
    return {
        "is_compatible": compatible,
        "note": note,
        "disclaimer": MEDICAL_DISCLAIMER,
    }


@app.post("/match", response_model=MatchResponsePayload)
def match_donors(payload: MatchRequestPayload):
    return rank_donors(payload)
