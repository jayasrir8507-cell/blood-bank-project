import { PrismaClient, BloodGroup, BloodComponent, AvailabilityStatus, MedicalClearanceStatus, EmergencyLevel, RequestStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

interface SeedDonorSpec {
  email: string;
  phone: string;
  fullName: string;
  age: number;
  gender: string;
  bloodGroup: BloodGroup;
  city: string;
  state: string;
  pincode: string;
  lat: number;
  lng: number;
  sharingEnabled: boolean;
  availability: AvailabilityStatus;
  clearance: MedicalClearanceStatus;
  daysSinceLastDonation: number | null;
  willingnessScore: number;
  totalInvitations: number;
  acceptedInvitations: number;
  conditions: string;
  medications: string;
}

const DEMO_DONORS: SeedDonorSpec[] = [
  { email: "donor.arjun@demo-bloodbank.local", phone: "+919820000101", fullName: "Arjun Mehta (DEMO)", age: 28, gender: "Male", bloodGroup: "O_POS", city: "Mumbai", state: "Maharashtra", pincode: "400008", lat: 19.0825, lng: 72.8311, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 140, willingnessScore: 0.98, totalInvitations: 5, acceptedInvitations: 5, conditions: "None", medications: "None" },
  { email: "donor.priya@demo-bloodbank.local", phone: "+919820000102", fullName: "Priya Nair (DEMO)", age: 26, gender: "Female", bloodGroup: "O_NEG", city: "Mumbai", state: "Maharashtra", pincode: "400012", lat: 19.0176, lng: 72.8562, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 195, willingnessScore: 0.95, totalInvitations: 4, acceptedInvitations: 4, conditions: "None", medications: "None" },
  { email: "donor.rohan@demo-bloodbank.local", phone: "+919820000103", fullName: "Rohan Kulkarni (DEMO)", age: 32, gender: "Male", bloodGroup: "A_POS", city: "Mumbai", state: "Maharashtra", pincode: "400050", lat: 19.0596, lng: 72.8295, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 120, willingnessScore: 0.92, totalInvitations: 6, acceptedInvitations: 5, conditions: "None", medications: "None" },
  { email: "donor.sneha@demo-bloodbank.local", phone: "+919820000104", fullName: "Sneha Deshmukh (DEMO)", age: 29, gender: "Female", bloodGroup: "A_NEG", city: "Mumbai", state: "Maharashtra", pincode: "400014", lat: 19.0188, lng: 72.8421, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 210, willingnessScore: 0.90, totalInvitations: 3, acceptedInvitations: 3, conditions: "None", medications: "Iron supplement" },
  { email: "donor.vikram@demo-bloodbank.local", phone: "+919820000105", fullName: "Vikram Joshi (DEMO)", age: 35, gender: "Male", bloodGroup: "B_POS", city: "Mumbai", state: "Maharashtra", pincode: "400076", lat: 19.1197, lng: 72.9051, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 165, willingnessScore: 0.88, totalInvitations: 4, acceptedInvitations: 3, conditions: "None", medications: "None" },
  { email: "donor.ananya@demo-bloodbank.local", phone: "+919820000106", fullName: "Ananya Iyer (DEMO)", age: 24, gender: "Female", bloodGroup: "B_NEG", city: "Mumbai", state: "Maharashtra", pincode: "400020", lat: 18.9389, lng: 72.8258, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: null, willingnessScore: 0.94, totalInvitations: 2, acceptedInvitations: 2, conditions: "None", medications: "None" },
  { email: "donor.kabir@demo-bloodbank.local", phone: "+919820000107", fullName: "Kabir Sharma (DEMO)", age: 31, gender: "Male", bloodGroup: "AB_POS", city: "Mumbai", state: "Maharashtra", pincode: "400053", lat: 19.1364, lng: 72.8296, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 180, willingnessScore: 0.91, totalInvitations: 5, acceptedInvitations: 4, conditions: "None", medications: "None" },
  { email: "donor.meera@demo-bloodbank.local", phone: "+919820000108", fullName: "Meera Patil (DEMO)", age: 27, gender: "Female", bloodGroup: "AB_NEG", city: "Thane", state: "Maharashtra", pincode: "400601", lat: 19.1972, lng: 72.9722, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 240, willingnessScore: 0.89, totalInvitations: 3, acceptedInvitations: 2, conditions: "None", medications: "None" },
  { email: "donor.siddharth@demo-bloodbank.local", phone: "+919820000109", fullName: "Siddharth Rao (DEMO)", age: 34, gender: "Male", bloodGroup: "O_POS", city: "Mumbai", state: "Maharashtra", pincode: "400028", lat: 19.0298, lng: 72.8398, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 105, willingnessScore: 0.85, totalInvitations: 7, acceptedInvitations: 5, conditions: "None", medications: "None" },
  { email: "donor.kavya@demo-bloodbank.local", phone: "+919820000110", fullName: "Kavya Menon (DEMO)", age: 25, gender: "Female", bloodGroup: "A_POS", city: "Navi Mumbai", state: "Maharashtra", pincode: "400703", lat: 19.0771, lng: 72.9986, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 150, willingnessScore: 0.93, totalInvitations: 4, acceptedInvitations: 4, conditions: "None", medications: "None" },
  { email: "donor.aditya@demo-bloodbank.local", phone: "+919820000111", fullName: "Aditya Verma (DEMO)", age: 38, gender: "Male", bloodGroup: "O_NEG", city: "Thane", state: "Maharashtra", pincode: "400604", lat: 19.2183, lng: 72.9781, sharingEnabled: false, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 130, willingnessScore: 0.87, totalInvitations: 3, acceptedInvitations: 3, conditions: "None", medications: "None" },
  { email: "donor.divya@demo-bloodbank.local", phone: "+919820000112", fullName: "Divya Kapoor (DEMO)", age: 30, gender: "Female", bloodGroup: "B_POS", city: "Mumbai", state: "Maharashtra", pincode: "400001", lat: 18.9322, lng: 72.8347, sharingEnabled: true, availability: "TEMPORARILY_UNAVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 200, willingnessScore: 0.65, totalInvitations: 4, acceptedInvitations: 2, conditions: "None", medications: "None" },
  { email: "donor.nikhil@demo-bloodbank.local", phone: "+919820000113", fullName: "Nikhil Bansal (DEMO)", age: 23, gender: "Male", bloodGroup: "A_POS", city: "Mumbai", state: "Maharashtra", pincode: "400063", lat: 19.1663, lng: 72.8526, sharingEnabled: true, availability: "NOT_ELIGIBLE_YET", clearance: "CLEARED", daysSinceLastDonation: 32, willingnessScore: 0.90, totalInvitations: 2, acceptedInvitations: 2, conditions: "Recent donation within 90 days", medications: "None" },
  { email: "donor.ishita@demo-bloodbank.local", phone: "+919820000114", fullName: "Ishita Gupta (DEMO)", age: 29, gender: "Female", bloodGroup: "O_POS", city: "Mumbai", state: "Maharashtra", pincode: "400092", lat: 19.2288, lng: 72.8541, sharingEnabled: true, availability: "PENDING_VERIFICATION", clearance: "PENDING", daysSinceLastDonation: null, willingnessScore: 0.95, totalInvitations: 0, acceptedInvitations: 0, conditions: "Seasonal allergy", medications: "Antihistamine (as needed)" },
  { email: "donor.rahul@demo-bloodbank.local", phone: "+919820000115", fullName: "Rahul Chawla (DEMO)", age: 41, gender: "Male", bloodGroup: "B_POS", city: "Mumbai", state: "Maharashtra", pincode: "400018", lat: 19.0014, lng: 72.8185, sharingEnabled: true, availability: "NOT_ELIGIBLE_YET", clearance: "DEFERRED", daysSinceLastDonation: 300, willingnessScore: 0.80, totalInvitations: 2, acceptedInvitations: 1, conditions: "Mild hypertension under review", medications: "Amlodipine 5mg" },
  { email: "donor.tanya@demo-bloodbank.local", phone: "+919820000116", fullName: "Tanya Malhotra (DEMO)", age: 27, gender: "Female", bloodGroup: "AB_POS", city: "Mumbai", state: "Maharashtra", pincode: "400016", lat: 19.0355, lng: 72.8423, sharingEnabled: false, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 145, willingnessScore: 0.86, totalInvitations: 2, acceptedInvitations: 2, conditions: "None", medications: "None" },
  { email: "donor.kiran@demo-bloodbank.local", phone: "+919820000117", fullName: "Kiran Bhosale (DEMO)", age: 33, gender: "Male", bloodGroup: "O_POS", city: "Pune", state: "Maharashtra", pincode: "411004", lat: 18.5204, lng: 73.8567, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 160, willingnessScore: 0.96, totalInvitations: 4, acceptedInvitations: 4, conditions: "None", medications: "None" },
  { email: "donor.pooja@demo-bloodbank.local", phone: "+919820000118", fullName: "Pooja Gokhale (DEMO)", age: 28, gender: "Female", bloodGroup: "A_POS", city: "Pune", state: "Maharashtra", pincode: "411038", lat: 18.5074, lng: 73.8077, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 175, willingnessScore: 0.92, totalInvitations: 3, acceptedInvitations: 3, conditions: "None", medications: "None" },
  { email: "donor.harsh@demo-bloodbank.local", phone: "+919820000119", fullName: "Harshvardhan Kale (DEMO)", age: 36, gender: "Male", bloodGroup: "O_NEG", city: "Pune", state: "Maharashtra", pincode: "411001", lat: 18.5289, lng: 73.8744, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 220, willingnessScore: 0.91, totalInvitations: 5, acceptedInvitations: 4, conditions: "None", medications: "None" },
  { email: "donor.nisha@demo-bloodbank.local", phone: "+919820000120", fullName: "Nisha Hegde (DEMO)", age: 30, gender: "Female", bloodGroup: "B_NEG", city: "Bengaluru", state: "Karnataka", pincode: "560001", lat: 12.9716, lng: 77.5946, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 190, willingnessScore: 0.94, totalInvitations: 3, acceptedInvitations: 3, conditions: "None", medications: "None" },
  { email: "donor.varun@demo-bloodbank.local", phone: "+919820000121", fullName: "Varun Krishnan (DEMO)", age: 29, gender: "Male", bloodGroup: "A_NEG", city: "Bengaluru", state: "Karnataka", pincode: "560034", lat: 12.9352, lng: 77.6245, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 135, willingnessScore: 0.89, totalInvitations: 2, acceptedInvitations: 2, conditions: "None", medications: "None" },
  { email: "donor.zoya@demo-bloodbank.local", phone: "+919820000122", fullName: "Zoya Khan (DEMO)", age: 26, gender: "Female", bloodGroup: "O_POS", city: "Mumbai", state: "Maharashtra", pincode: "400004", lat: 18.9582, lng: 72.8141, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 112, willingnessScore: 0.97, totalInvitations: 6, acceptedInvitations: 6, conditions: "None", medications: "None" },
  { email: "donor.dev@demo-bloodbank.local", phone: "+919820000123", fullName: "Devendra Singh (DEMO)", age: 37, gender: "Male", bloodGroup: "AB_POS", city: "Mumbai", state: "Maharashtra", pincode: "400070", lat: 19.0726, lng: 72.8845, sharingEnabled: false, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 170, willingnessScore: 0.83, totalInvitations: 3, acceptedInvitations: 2, conditions: "None", medications: "None" },
  { email: "donor.ritika@demo-bloodbank.local", phone: "+919820000124", fullName: "Ritika Sen (DEMO)", age: 25, gender: "Female", bloodGroup: "O_NEG", city: "Mumbai", state: "Maharashtra", pincode: "400013", lat: 19.0048, lng: 72.8289, sharingEnabled: true, availability: "AVAILABLE", clearance: "CLEARED", daysSinceLastDonation: 155, willingnessScore: 0.96, totalInvitations: 4, acceptedInvitations: 4, conditions: "None", medications: "None" },
];

async function main() {
  console.log("Seeding PulseAI Blood Bank PostgreSQL database...");
  const passwordHash = await bcrypt.hash("DemoPass@2026", 12);

  // 1. Hospitals & Branches
  const hospital1 = await prisma.hospital.upsert({
    where: { registrationCode: "REG-PULSECARE-2026" },
    update: {},
    create: {
      name: "PulseCare Metro Medical Center (DEMO)",
      registrationCode: "REG-PULSECARE-2026",
      email: "bloodbank@pulsecare.demo-bloodbank.local",
      phone: "+912240001100",
      website: "https://pulsecare-demo.local",
      accreditation: "NABH & NACO Compliant Blood Center (Demo)",
    },
  });

  const hospital2 = await prisma.hospital.upsert({
    where: { registrationCode: "REG-STJUDE-2026" },
    update: {},
    create: {
      name: "St. Jude Regional Blood Institute (DEMO)",
      registrationCode: "REG-STJUDE-2026",
      email: "bloodbank@stjude.demo-bloodbank.local",
      phone: "+918040002200",
      website: "https://stjude-demo.local",
      accreditation: "NABH Accredited Regional Center (Demo)",
    },
  });

  const branchMumbai = await prisma.hospitalBranch.upsert({
    where: { branchCode: "HOSP-MUM-01" },
    update: {},
    create: {
      hospitalId: hospital1.id,
      branchCode: "HOSP-MUM-01",
      branchName: "PulseCare Mumbai Central Blood Bank",
      address: "142 Dr. Annie Besant Road, Worli, Mumbai",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400018",
      latitude: 19.0176,
      longitude: 72.8305,
      phone: "+912240001101",
      donationIntervalDays: 90,
      isActive: true,
    },
  });

  const branchPune = await prisma.hospitalBranch.upsert({
    where: { branchCode: "HOSP-PUN-01" },
    update: {},
    create: {
      hospitalId: hospital1.id,
      branchCode: "HOSP-PUN-01",
      branchName: "PulseCare Pune Deccan Blood Bank",
      address: "88 Fergusson College Road, Deccan Gymkhana, Pune",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411004",
      latitude: 18.5204,
      longitude: 73.8415,
      phone: "+912040001102",
      donationIntervalDays: 90,
      isActive: true,
    },
  });

  const branchBlr = await prisma.hospitalBranch.upsert({
    where: { branchCode: "HOSP-BLR-01" },
    update: {},
    create: {
      hospitalId: hospital2.id,
      branchCode: "HOSP-BLR-01",
      branchName: "St. Jude Bengaluru Central",
      address: "45 Richmond Road, Bengaluru",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560025",
      latitude: 12.9668,
      longitude: 77.6032,
      phone: "+918040002201",
      donationIntervalDays: 90,
      isActive: true,
    },
  });

  // 2. Hospital Staff
  const staffUser1 = await prisma.user.upsert({
    where: { email: "admin.mumbai@demo-bloodbank.local" },
    update: {},
    create: {
      email: "admin.mumbai@demo-bloodbank.local",
      phone: "+919810000001",
      passwordHash,
      role: "HOSPITAL_STAFF",
      hospitalStaff: {
        create: {
          hospitalId: hospital1.id,
          branchId: branchMumbai.id,
          fullName: "Dr. Nandini Deshpande (DEMO Medical Officer)",
          staffRole: "MEDICAL_OFFICER",
          licenseNumber: "MMC-DEMO-44891",
          biometricEnrolled: false,
        },
      },
    },
    include: { hospitalStaff: true },
  });

  const staffUser2 = await prisma.user.upsert({
    where: { email: "admin.pune@demo-bloodbank.local" },
    update: {},
    create: {
      email: "admin.pune@demo-bloodbank.local",
      phone: "+919810000002",
      passwordHash,
      role: "HOSPITAL_STAFF",
      hospitalStaff: {
        create: {
          hospitalId: hospital1.id,
          branchId: branchPune.id,
          fullName: "Dr. Sameer Joshi (DEMO Blood Bank Director)",
          staffRole: "ADMIN",
          licenseNumber: "MMC-DEMO-55210",
          biometricEnrolled: false,
        },
      },
    },
    include: { hospitalStaff: true },
  });

  await prisma.user.upsert({
    where: { email: "tech.blr@demo-bloodbank.local" },
    update: {},
    create: {
      email: "tech.blr@demo-bloodbank.local",
      phone: "+919810000003",
      passwordHash,
      role: "HOSPITAL_STAFF",
      hospitalStaff: {
        create: {
          hospitalId: hospital2.id,
          branchId: branchBlr.id,
          fullName: "Karthik Rao (DEMO Blood Bank Tech)",
          staffRole: "BLOOD_BANK_TECH",
          licenseNumber: "KMC-DEMO-77120",
          biometricEnrolled: false,
        },
      },
    },
  });

  const leadStaffId = staffUser1.hospitalStaff!.id;

  // 3. Seed 24 Donors
  const createdDonors = [];
  for (const d of DEMO_DONORS) {
    const lastDonationDate =
      d.daysSinceLastDonation !== null
        ? new Date(Date.now() - d.daysSinceLastDonation * 86400_000)
        : null;

    const nextEligibleDate =
      lastDonationDate && d.daysSinceLastDonation !== null && d.daysSinceLastDonation < 90
        ? new Date(lastDonationDate.getTime() + 90 * 86400_000)
        : null;

    const existing = await prisma.user.findUnique({
      where: { email: d.email },
      include: { donor: true },
    });

    if (existing?.donor) {
      createdDonors.push({ user: existing, donor: existing.donor });
      continue;
    }

    const user = await prisma.user.create({
      data: {
        email: d.email,
        phone: d.phone,
        passwordHash,
        role: "DONOR",
        consentRecords: {
          create: [
            {
              consentType: "PRIVACY_POLICY",
              granted: true,
              purpose: "Account registration and donor profile management",
            },
            {
              consentType: "LOCATION_SHARING",
              granted: d.sharingEnabled,
              purpose: "Authorized hospital emergency nearby donor matching",
            },
          ],
        },
        donor: {
          create: {
            fullName: d.fullName,
            age: d.age,
            gender: d.gender,
            bloodGroup: d.bloodGroup,
            currentAddress: `${d.city} Sector Central, ${d.state}`,
            permanentAddress: `${d.city} Permanent Residence, ${d.state}`,
            city: d.city,
            state: d.state,
            pincode: d.pincode,
            emergencyContactNumber: "+919800099999",
            lastDonationDate,
            willingnessScore: d.willingnessScore,
            responseRate:
              d.totalInvitations > 0
                ? Math.round((d.acceptedInvitations / d.totalInvitations) * 100) / 100
                : 0.85,
            totalInvitations: d.totalInvitations,
            acceptedInvitations: d.acceptedInvitations,
            eligibilityVerifiedAt: d.clearance === "CLEARED" ? new Date() : null,
            eligibilityVerifiedBy: d.clearance === "CLEARED" ? leadStaffId : null,
            eligibilityNotes:
              d.clearance === "CLEARED"
                ? "Verified by DEMO Medical Officer"
                : d.clearance === "PENDING"
                ? "Awaiting hospital verification"
                : "Temporarily deferred pending medical review",
            medicalHistory: {
              create: {
                medicalHistorySummary:
                  d.conditions === "None"
                    ? "Healthy adult volunteer donor, no chronic illness reported."
                    : `Reported: ${d.conditions}`,
                existingConditions: d.conditions,
                medicationDetails: d.medications,
                personalHabits: "Non-smoker, regular hydration",
                allergies: "None reported",
                hemoglobinLevel: d.gender === "Male" ? 14.6 : 13.1,
                weightKg: d.gender === "Male" ? 72 : 59,
                medicalClearanceStatus: d.clearance,
                lastMedicalReviewDate: d.clearance === "CLEARED" ? new Date() : null,
                reviewedByStaffId: d.clearance === "CLEARED" ? leadStaffId : null,
              },
            },
            location: {
              create: {
                latitude: d.lat,
                longitude: d.lng,
                city: d.city,
                state: d.state,
                pincode: d.pincode,
                sharingEnabled: d.sharingEnabled,
                accuracyMeters: 35,
              },
            },
            availability: {
              create: {
                status: d.availability,
                nextEligibleDate,
                donationIntervalDays: 90,
                willingToDonate: d.availability === "AVAILABLE",
                preferredRadiusKm: 30,
                notes:
                  d.availability === "AVAILABLE"
                    ? "Ready for emergency calls"
                    : "Status set during seed",
              },
            },
          },
        },
      },
      include: { donor: true },
    });

    if (lastDonationDate && user.donor) {
      await prisma.donationHistory.create({
        data: {
          donorId: user.donor.id,
          hospitalId: d.city === "Pune" ? hospital1.id : d.city === "Bengaluru" ? hospital2.id : hospital1.id,
          branchId:
            d.city === "Pune"
              ? branchPune.id
              : d.city === "Bengaluru"
              ? branchBlr.id
              : branchMumbai.id,
          bloodGroup: d.bloodGroup,
          bloodComponent: "WHOLE_BLOOD",
          unitsDonated: 1,
          donationDate: lastDonationDate,
          verifiedByStaffId: leadStaffId,
          notes: "Seeded verified historical donation",
        },
      });
    }

    if (user.donor) {
      createdDonors.push({ user, donor: user.donor });
    }
  }

  // 4. Seed Sample Patients
  const patient1User = await prisma.user.upsert({
    where: { email: "patient.aarav@demo-bloodbank.local" },
    update: {},
    create: {
      email: "patient.aarav@demo-bloodbank.local",
      phone: "+919830000201",
      passwordHash,
      role: "PATIENT",
      patient: {
        create: {
          fullName: "Aarav Deshpande (DEMO Patient)",
          age: 44,
          gender: "Male",
          bloodGroup: "A_POS",
          city: "Mumbai",
          state: "Maharashtra",
          emergencyContact: "+919830000299",
        },
      },
    },
    include: { patient: true },
  });

  const patient2User = await prisma.user.upsert({
    where: { email: "patient.sunita@demo-bloodbank.local" },
    update: {},
    create: {
      email: "patient.sunita@demo-bloodbank.local",
      phone: "+919830000202",
      passwordHash,
      role: "PATIENT",
      patient: {
        create: {
          fullName: "Sunita Rao (DEMO Patient)",
          age: 56,
          gender: "Female",
          bloodGroup: "O_NEG",
          city: "Mumbai",
          state: "Maharashtra",
          emergencyContact: "+919830000298",
        },
      },
    },
    include: { patient: true },
  });

  // 5. Sample Blood Requests (if none exist yet)
  const existingRequests = await prisma.bloodRequest.count();
  if (existingRequests === 0 && patient1User.patient && patient2User.patient) {
    const req1 = await prisma.bloodRequest.create({
      data: {
        patientId: patient1User.patient.id,
        hospitalId: hospital1.id,
        branchId: branchMumbai.id,
        patientName: "Aarav Deshpande (DEMO Patient)",
        requiredBloodGroup: "A_POS",
        bloodComponent: "RBC",
        requiredUnits: 2,
        hospitalName: hospital1.name,
        hospitalBranch: branchMumbai.branchName,
        hospitalAddress: branchMumbai.address,
        city: branchMumbai.city,
        latitude: branchMumbai.latitude,
        longitude: branchMumbai.longitude,
        emergencyLevel: "CRITICAL",
        requiredDate: new Date(Date.now() + 6 * 3600_000),
        contactInfo: "+919830000299",
        additionalNotes: "Scheduled cardiac surgery requiring urgent RBC crossmatch.",
        status: "VERIFIED",
        verifiedByStaffId: leadStaffId,
        verifiedAt: new Date(),
        verificationNotes: "Verified by Dr. Nandini Deshpande. Ready for AI donor matching.",
      },
    });

    const req2 = await prisma.bloodRequest.create({
      data: {
        patientId: patient2User.patient.id,
        hospitalId: hospital1.id,
        branchId: branchMumbai.id,
        patientName: "Sunita Rao (DEMO Patient)",
        requiredBloodGroup: "O_NEG",
        bloodComponent: "RBC",
        requiredUnits: 1,
        hospitalName: hospital1.name,
        hospitalBranch: branchMumbai.branchName,
        hospitalAddress: branchMumbai.address,
        city: branchMumbai.city,
        latitude: branchMumbai.latitude,
        longitude: branchMumbai.longitude,
        emergencyLevel: "HIGH",
        requiredDate: new Date(Date.now() + 24 * 3600_000),
        contactInfo: "+919830000298",
        additionalNotes: "Emergency trauma support.",
        status: "PENDING_HOSPITAL_VERIFICATION",
      },
    });

    const req3 = await prisma.bloodRequest.create({
      data: {
        patientId: patient1User.patient.id,
        hospitalId: hospital1.id,
        branchId: branchMumbai.id,
        patientName: "Aarav Deshpande (DEMO Patient)",
        requiredBloodGroup: "O_POS",
        bloodComponent: "PLASMA",
        requiredUnits: 2,
        hospitalName: hospital1.name,
        hospitalBranch: branchMumbai.branchName,
        hospitalAddress: branchMumbai.address,
        city: branchMumbai.city,
        latitude: branchMumbai.latitude,
        longitude: branchMumbai.longitude,
        emergencyLevel: "NORMAL",
        requiredDate: new Date(Date.now() + 48 * 3600_000),
        contactInfo: "+919830000299",
        additionalNotes: "FFP backup for ICU monitoring.",
        status: "DONORS_INVITED",
        verifiedByStaffId: leadStaffId,
        verifiedAt: new Date(),
      },
    });

    // Seed an invitation for Arjun Mehta on req3
    const arjun = createdDonors.find((d) => d.user.email === "donor.arjun@demo-bloodbank.local");
    if (arjun) {
      await prisma.requestResponse.create({
        data: {
          requestId: req3.id,
          donorId: arjun.donor.id,
          invitedByStaffId: leadStaffId,
          invitationStatus: "INVITED",
        },
      });
      await prisma.notifications.create({
        data: {
          userId: arjun.user.id,
          type: "DONATION_INVITATION",
          title: "Urgent Donation Invitation — PulseCare Mumbai Central",
          message:
            "You have been prioritized for a Plasma (FFP) request at PulseCare Mumbai Central Blood Bank. Please review and respond in your Donor Dashboard.",
          relatedRequestId: req3.id,
        },
      });
    }

    // Seed notifications for hospital staff & patients
    await prisma.notifications.createMany({
      data: [
        {
          userId: staffUser1.id,
          type: "EMERGENCY_BLOOD_REQUEST",
          title: "Critical Emergency Request: A+ RBC (2 units)",
          message: `Patient ${req1.patientName} requires 2 units of A+ RBC. Request verified — run AI Matching to invite donors.`,
          relatedRequestId: req1.id,
        },
        {
          userId: staffUser1.id,
          type: "NEW_BLOOD_REQUEST",
          title: "New Blood Request Pending Verification: O- RBC",
          message: `Patient ${req2.patientName} submitted a HIGH priority O- RBC request awaiting hospital verification.`,
          relatedRequestId: req2.id,
        },
        {
          userId: patient1User.id,
          type: "REQUEST_APPROVED",
          title: "Blood Request Verified by Hospital",
          message: "Your A+ RBC request has been verified by PulseCare Mumbai Central Blood Bank.",
          relatedRequestId: req1.id,
        },
      ],
    });

    // Seed Audit Log entries
    await prisma.auditLog.createMany({
      data: [
        {
          hospitalId: hospital1.id,
          staffId: leadStaffId,
          accessedDonorId: arjun?.donor.id ?? null,
          accessedInformation: "Donor compatibility & availability status",
          actionPerformed: "SEND_DONATION_INVITATION",
          accessReason: `Invited donor for BloodRequest ${req3.id}`,
          ipAddress: "127.0.0.1",
        },
        {
          hospitalId: hospital1.id,
          staffId: leadStaffId,
          accessedDonorId: null,
          accessedInformation: "BloodRequest verification",
          actionPerformed: "VERIFY_BLOOD_REQUEST",
          accessReason: `Verified clinical request ${req1.id}`,
          ipAddress: "127.0.0.1",
        },
      ],
    });
  }

  console.log("Seed completed successfully! Created/verified", createdDonors.length, "DEMO donors.");
  console.log("Demo Login Credentials (password for all: DemoPass@2026):");
  console.log("  Donor:   donor.arjun@demo-bloodbank.local");
  console.log("  Patient: patient.aarav@demo-bloodbank.local");
  console.log("  Hospital Staff: Branch ID = HOSP-MUM-01 | Email = admin.mumbai@demo-bloodbank.local");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
