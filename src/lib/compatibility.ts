import type { BloodComponent, BloodGroup } from "@prisma/client";

export const BLOOD_GROUP_LABELS: Record<BloodGroup, string> = {
  A_POS: "A+",
  A_NEG: "A-",
  B_POS: "B+",
  B_NEG: "B-",
  AB_POS: "AB+",
  AB_NEG: "AB-",
  O_POS: "O+",
  O_NEG: "O-",
};

export const LABEL_TO_BLOOD_GROUP: Record<string, BloodGroup> = {
  "A+": "A_POS",
  "A-": "A_NEG",
  "B+": "B_POS",
  "B-": "B_NEG",
  "AB+": "AB_POS",
  "AB-": "AB_NEG",
  "O+": "O_POS",
  "O-": "O_NEG",
  A_POS: "A_POS",
  A_NEG: "A_NEG",
  B_POS: "B_POS",
  B_NEG: "B_NEG",
  AB_POS: "AB_POS",
  AB_NEG: "AB_NEG",
  O_POS: "O_POS",
  O_NEG: "O_NEG",
};

export const COMPONENT_LABELS: Record<BloodComponent, string> = {
  WHOLE_BLOOD: "Whole Blood",
  RBC: "Red Blood Cells (RBC)",
  PLASMA: "Fresh Frozen Plasma (FFP)",
  PLATELETS: "Platelets",
};

// Keys = Recipient BloodGroup; Values = Compatible Donor BloodGroups
export const RBC_COMPATIBILITY: Record<BloodGroup, BloodGroup[]> = {
  O_NEG: ["O_NEG"],
  O_POS: ["O_POS", "O_NEG"],
  A_NEG: ["A_NEG", "O_NEG"],
  A_POS: ["A_POS", "A_NEG", "O_POS", "O_NEG"],
  B_NEG: ["B_NEG", "O_NEG"],
  B_POS: ["B_POS", "B_NEG", "O_POS", "O_NEG"],
  AB_NEG: ["AB_NEG", "A_NEG", "B_NEG", "O_NEG"],
  AB_POS: ["AB_POS", "AB_NEG", "A_POS", "A_NEG", "B_POS", "B_NEG", "O_POS", "O_NEG"],
};

export const PLASMA_COMPATIBILITY: Record<BloodGroup, BloodGroup[]> = {
  O_NEG: ["O_NEG", "O_POS", "A_NEG", "A_POS", "B_NEG", "B_POS", "AB_NEG", "AB_POS"],
  O_POS: ["O_POS", "O_NEG", "A_POS", "A_NEG", "B_POS", "B_NEG", "AB_POS", "AB_NEG"],
  A_NEG: ["A_NEG", "A_POS", "AB_NEG", "AB_POS"],
  A_POS: ["A_POS", "A_NEG", "AB_POS", "AB_NEG"],
  B_NEG: ["B_NEG", "B_POS", "AB_NEG", "AB_POS"],
  B_POS: ["B_POS", "B_NEG", "AB_POS", "AB_NEG"],
  AB_NEG: ["AB_NEG", "AB_POS"],
  AB_POS: ["AB_POS", "AB_NEG"],
};

export const WHOLE_BLOOD_COMPATIBILITY: Record<BloodGroup, BloodGroup[]> = {
  O_NEG: ["O_NEG"],
  O_POS: ["O_POS", "O_NEG"],
  A_NEG: ["A_NEG", "O_NEG"],
  A_POS: ["A_POS", "A_NEG"],
  B_NEG: ["B_NEG", "O_NEG"],
  B_POS: ["B_POS", "B_NEG"],
  AB_NEG: ["AB_NEG", "A_NEG", "B_NEG", "O_NEG"],
  AB_POS: ["AB_POS", "AB_NEG"],
};

export const PLATELET_COMPATIBILITY: Record<BloodGroup, BloodGroup[]> = {
  O_NEG: ["O_NEG", "A_NEG", "B_NEG", "AB_NEG"],
  O_POS: ["O_POS", "O_NEG", "A_POS", "A_NEG", "B_POS", "B_NEG", "AB_POS", "AB_NEG"],
  A_NEG: ["A_NEG", "AB_NEG"],
  A_POS: ["A_POS", "A_NEG", "AB_POS", "AB_NEG"],
  B_NEG: ["B_NEG", "AB_NEG"],
  B_POS: ["B_POS", "B_NEG", "AB_POS", "AB_NEG"],
  AB_NEG: ["AB_NEG"],
  AB_POS: ["AB_POS", "AB_NEG"],
};

const COMPONENT_MATRICES: Record<BloodComponent, Record<BloodGroup, BloodGroup[]>> = {
  RBC: RBC_COMPATIBILITY,
  PLASMA: PLASMA_COMPATIBILITY,
  WHOLE_BLOOD: WHOLE_BLOOD_COMPATIBILITY,
  PLATELETS: PLATELET_COMPATIBILITY,
};

export function checkCompatibility(
  donorGroup: BloodGroup,
  recipientGroup: BloodGroup,
  component: BloodComponent = "RBC"
): { isCompatible: boolean; note: string } {
  const compatibleDonors = COMPONENT_MATRICES[component][recipientGroup] ?? [];
  const isExact = donorGroup === recipientGroup;
  const isCompatible = compatibleDonors.includes(donorGroup);
  const dLabel = BLOOD_GROUP_LABELS[donorGroup];
  const rLabel = BLOOD_GROUP_LABELS[recipientGroup];

  if (!isCompatible) {
    return {
      isCompatible: false,
      note: `Incompatible for ${component}: ${dLabel} donor does not match preliminary ${component} screening rules for ${rLabel} recipient.`,
    };
  }

  return {
    isCompatible: true,
    note: `Preliminary screening passed (${isExact ? "Exact ABO/Rh match" : `Compatible ${component} match`}): ${dLabel} -> ${rLabel} (${component}). Final crossmatching required by hospital blood bank staff.`,
  };
}

export function getCompatibleDonorGroups(
  recipientGroup: BloodGroup,
  component: BloodComponent = "RBC"
): BloodGroup[] {
  return COMPONENT_MATRICES[component][recipientGroup] ?? [];
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

export const MEDICAL_DISCLAIMER =
  "Operational prioritization score only. It does NOT represent transfusion probability or clinical suitability. Blood compatibility, crossmatching, and donor eligibility must be verified by qualified medical professionals.";
