import { z } from "zod";

const bloodGroupValues = [
  "A_POS",
  "A_NEG",
  "B_POS",
  "B_NEG",
  "AB_POS",
  "AB_NEG",
  "O_POS",
  "O_NEG",
] as const;

const componentValues = ["WHOLE_BLOOD", "RBC", "PLASMA", "PLATELETS"] as const;
const availabilityValues = [
  "AVAILABLE",
  "TEMPORARILY_UNAVAILABLE",
  "NOT_ELIGIBLE_YET",
  "PENDING_VERIFICATION",
] as const;
const emergencyValues = ["CRITICAL", "HIGH", "NORMAL"] as const;

export const donorRegisterSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  age: z.coerce.number().int().min(18, "Minimum donor age is 18").max(65, "Maximum donor age is 65"),
  gender: z.enum(["Male", "Female", "Other", "Prefer not to say"]),
  phone: z.string().trim().min(7, "Valid phone number is required").max(20),
  email: z.string().trim().email("Valid email address is required").toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  bloodGroup: z.enum(bloodGroupValues),
  currentAddress: z.string().trim().min(4, "Current address is required").max(250),
  permanentAddress: z.string().trim().min(4, "Permanent address is required").max(250),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  pincode: z.string().trim().min(4, "Pincode is required").max(12),
  medicalHistorySummary: z.string().trim().min(2, "Medical history summary is required").max(1000),
  existingConditions: z.string().trim().max(500).default("None reported"),
  medicationDetails: z.string().trim().max(500).default("None reported"),
  personalHabits: z.string().trim().max(500).default("Non-smoker"),
  lastDonationDate: z.string().optional().nullable(),
  emergencyContactNumber: z.string().trim().min(7, "Emergency contact number is required").max(20),
  profilePhotoUrl: z.string().trim().max(500).optional().nullable(),
  locationSharingPermission: z.boolean().default(false),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  privacyConsent: z.literal(true, {
    errorMap: () => ({ message: "Privacy consent is mandatory to register." }),
  }),
});

export const patientRegisterSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  age: z.coerce.number().int().min(1).max(120),
  gender: z.enum(["Male", "Female", "Other", "Prefer not to say"]),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(100),
  bloodGroup: z.enum(bloodGroupValues).optional().nullable(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  emergencyContact: z.string().trim().max(20).optional().nullable(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1, "Password is required"),
  role: z.enum(["DONOR", "PATIENT", "HOSPITAL_STAFF"]).optional(),
});

export const hospitalLoginSchema = z.object({
  branchCode: z.string().trim().min(3, "Hospital Branch ID is required"),
  email: z.string().trim().email("Staff email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const bloodRequestCreateSchema = z.object({
  patientName: z.string().trim().min(2).max(120),
  requiredBloodGroup: z.enum(bloodGroupValues),
  bloodComponent: z.enum(componentValues).default("RBC"),
  requiredUnits: z.coerce.number().int().min(1).max(20),
  hospitalId: z.string().trim().min(1),
  branchId: z.string().trim().optional().nullable(),
  hospitalName: z.string().trim().min(2),
  hospitalBranch: z.string().trim().min(2),
  hospitalAddress: z.string().trim().min(4),
  city: z.string().trim().min(2),
  emergencyLevel: z.enum(emergencyValues).default("NORMAL"),
  requiredDate: z.string().min(4),
  contactInfo: z.string().trim().min(6),
  additionalNotes: z.string().trim().max(1000).optional().nullable(),
});

export const donorAvailabilitySchema = z.object({
  status: z.enum(availabilityValues),
  willingToDonate: z.boolean().optional(),
  preferredRadiusKm: z.coerce.number().min(1).max(500).optional(),
  notes: z.string().max(400).optional().nullable(),
});

export const donorLocationSchema = z.object({
  sharingEnabled: z.boolean(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  accuracyMeters: z.number().min(0).optional().nullable(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  pincode: z.string().trim().max(12).optional(),
});
