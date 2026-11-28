import unittest
from compatibility import check_blood_compatibility
from matching_engine import rank_donors
from schemas import DonorCandidate, MatchRequestPayload


class TestCompatibilityAndMatching(unittest.TestCase):
    def test_rbc_vs_plasma_compatibility(self):
        # O- is universal RBC donor for AB+, but NOT universal plasma donor for AB+
        rbc_ok, _ = check_blood_compatibility("O-", "AB+", "RBC")
        plasma_ok, _ = check_blood_compatibility("O-", "AB+", "PLASMA")
        ab_plasma_ok, _ = check_blood_compatibility("AB+", "O-", "PLASMA")
        self.assertTrue(rbc_ok)
        self.assertFalse(plasma_ok)
        self.assertTrue(ab_plasma_ok)

    def test_hard_filters_and_ranking(self):
        payload = MatchRequestPayload(
            request_id="req-test-1",
            required_blood_group="A+",
            blood_component="RBC",
            emergency_level="CRITICAL",
            hospital_latitude=19.0760,
            hospital_longitude=72.8777,
            max_radius_km=30.0,
            donors=[
                DonorCandidate(
                    donor_id="d-close",
                    full_name="Close Donor",
                    blood_group="O+",
                    availability_status="AVAILABLE",
                    medical_clearance_status="CLEARED",
                    willing_to_donate=True,
                    location_sharing_enabled=True,
                    latitude=19.0800,
                    longitude=72.8800,
                    total_invitations=4,
                    accepted_invitations=4,
                ),
                DonorCandidate(
                    donor_id="d-far",
                    full_name="Far Donor",
                    blood_group="A+",
                    availability_status="AVAILABLE",
                    medical_clearance_status="CLEARED",
                    willing_to_donate=True,
                    location_sharing_enabled=True,
                    latitude=19.2500,
                    longitude=72.9500,
                    total_invitations=2,
                    accepted_invitations=1,
                ),
                DonorCandidate(
                    donor_id="d-uncleared",
                    full_name="Uncleared Donor",
                    blood_group="A+",
                    availability_status="AVAILABLE",
                    medical_clearance_status="PENDING",
                    willing_to_donate=True,
                    location_sharing_enabled=True,
                    latitude=19.0761,
                    longitude=72.8778,
                ),
                DonorCandidate(
                    donor_id="d-incompat",
                    full_name="Incompatible Donor",
                    blood_group="B+",
                    availability_status="AVAILABLE",
                    medical_clearance_status="CLEARED",
                    willing_to_donate=True,
                    location_sharing_enabled=True,
                    latitude=19.0761,
                    longitude=72.8778,
                ),
            ],
        )
        res = rank_donors(payload)
        self.assertEqual(res.compatible_and_eligible_count, 2)
        self.assertEqual(res.ranked_donors[0].donor_id, "d-close")
        self.assertGreater(res.ranked_donors[0].total_matching_score, res.ranked_donors[1].total_matching_score)
        self.assertEqual(res.excluded_summary["unverified_or_deferred_medical"], 1)
        self.assertEqual(res.excluded_summary["incompatible_blood"], 1)


if __name__ == "__main__":
    unittest.main()
