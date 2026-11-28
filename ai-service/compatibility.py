from typing import List, Dict, Literal, Tuple

BloodGroup = Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
BloodComponent = Literal["WHOLE_BLOOD", "RBC", "PLASMA", "PLATELETS"]

# Medically reviewed preliminary blood component compatibility rules.
# Keys = Recipient Blood Group; Values = List of compatible Donor Blood Groups.

RBC_COMPATIBILITY: Dict[str, List[str]] = {
    "O-": ["O-"],
    "O+": ["O+", "O-"],
    "A-": ["A-", "O-"],
    "A+": ["A+", "A-", "O+", "O-"],
    "B-": ["B-", "O-"],
    "B+": ["B+", "B-", "O+", "O-"],
    "AB-": ["AB-", "A-", "B-", "O-"],
    "AB+": ["AB+", "AB-", "A+", "A-", "B+", "B-", "O+", "O-"],
}

# For Fresh Frozen Plasma (FFP), compatibility is governed by ABO antibodies in donor plasma
# (reverse of RBC antigens). Group AB plasma has no anti-A or anti-B antibodies.
PLASMA_COMPATIBILITY: Dict[str, List[str]] = {
    "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    "O+": ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"],
    "A-": ["A-", "A+", "AB-", "AB+"],
    "A+": ["A+", "A-", "AB+", "AB-"],
    "B-": ["B-", "B+", "AB-", "AB+"],
    "B+": ["B+", "B-", "AB+", "AB-"],
    "AB-": ["AB-", "AB+"],
    "AB+": ["AB+", "AB-"],
}

# For Whole Blood, strict ABO + Rh compatibility is enforced (same-type preferred,
# with O- emergency exception noted; here we enforce identical or Rh-negative equivalent).
WHOLE_BLOOD_COMPATIBILITY: Dict[str, List[str]] = {
    "O-": ["O-"],
    "O+": ["O+", "O-"],
    "A-": ["A-", "O-"],
    "A+": ["A+", "A-"],
    "B-": ["B-", "O-"],
    "B+": ["B+", "B-"],
    "AB-": ["AB-", "A-", "B-", "O-"],
    "AB+": ["AB+", "AB-"],
}

# For Platelets, ABO-identical or plasma-compatible donors are preferred, and Rh-negative
# recipients should receive Rh-negative platelets when possible to prevent Rh alloimmunization.
PLATELET_COMPATIBILITY: Dict[str, List[str]] = {
    "O-": ["O-", "A-", "B-", "AB-"],
    "O+": ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"],
    "A-": ["A-", "AB-"],
    "A+": ["A+", "A-", "AB+", "AB-"],
    "B-": ["B-", "AB-"],
    "B+": ["B+", "B-", "AB+", "AB-"],
    "AB-": ["AB-"],
    "AB+": ["AB+", "AB-"],
}

COMPONENT_MATRICES: Dict[str, Dict[str, List[str]]] = {
    "RBC": RBC_COMPATIBILITY,
    "PLASMA": PLASMA_COMPATIBILITY,
    "WHOLE_BLOOD": WHOLE_BLOOD_COMPATIBILITY,
    "PLATELETS": PLATELET_COMPATIBILITY,
}


def check_blood_compatibility(
    donor_blood_group: str,
    recipient_blood_group: str,
    component: str = "RBC",
) -> Tuple[bool, str]:
    """
    Preliminary blood compatibility screening across ABO/Rh and blood component rules.
    Final compatibility MUST be confirmed by hospital blood bank crossmatching.
    """
    comp_key = component.upper()
    matrix = COMPONENT_MATRICES.get(comp_key)
    if matrix is None:
        return False, f"Unsupported blood component: {component}"

    compatible_donors = matrix.get(recipient_blood_group)
    if compatible_donors is None:
        return False, f"Unsupported recipient blood group: {recipient_blood_group}"

    is_exact = donor_blood_group == recipient_blood_group
    is_compatible = donor_blood_group in compatible_donors

    if not is_compatible:
        return (
            False,
            f"Incompatible for {comp_key}: {donor_blood_group} donor does not match preliminary {comp_key} screening rules for {recipient_blood_group} recipient.",
        )

    match_kind = "Exact ABO/Rh match" if is_exact else f"Compatible {comp_key} match"
    return (
        True,
        f"Preliminary screening passed ({match_kind}): {donor_blood_group} -> {recipient_blood_group} ({comp_key}). Crossmatching required by blood bank staff.",
    )
