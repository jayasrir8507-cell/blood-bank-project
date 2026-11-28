import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logHospitalAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.hospitalId || !session.staffId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const reason =
    searchParams.get("reason")?.trim() ||
    "Clinical donor evaluation and eligibility verification";

  const donor = await prisma.donor.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, phone: true, createdAt: true } },
      medicalHistory: true,
      availability: true,
      location: true,
      donationHistories: {
        include: {
          hospital: { select: { name: true } },
          branch: { select: { branchName: true } },
        },
        orderBy: { donationDate: "desc" },
      },
      requestResponses: {
        include: {
          request: {
            select: {
              id: true,
              requiredBloodGroup: true,
              bloodComponent: true,
              emergencyLevel: true,
              hospitalBranch: true,
              createdAt: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!donor) {
    return NextResponse.json({ error: "Donor not found." }, { status: 404 });
  }

  await logHospitalAudit({
    hospitalId: session.hospitalId,
    staffId: session.staffId,
    accessedDonorId: donor.id,
    accessedInformation: "Full Donor Profile, Medical History, and Consented Location",
    actionPerformed: "VIEW_DONOR_MEDICAL_PROFILE",
    accessReason: reason,
    ipAddress: getClientIp(req),
  });

  const safeDonor = {
    ...donor,
    location: donor.location?.sharingEnabled
      ? donor.location
      : {
          sharingEnabled: false,
          city: donor.city,
          state: donor.state,
          pincode: donor.pincode,
          latitude: null,
          longitude: null,
          lastUpdatedAt: null,
        },
  };

  return NextResponse.json({ donor: safeDonor });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.hospitalId || !session.staffId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();

  const donor = await prisma.donor.findUnique({
    where: { id },
    include: { medicalHistory: true, availability: true },
  });
  if (!donor) {
    return NextResponse.json({ error: "Donor not found." }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    if (body.medicalClearanceStatus || body.reviewNotes !== undefined || body.hemoglobinLevel !== undefined || body.weightKg !== undefined) {
      await tx.medicalHistory.update({
        where: { donorId: donor.id },
        data: {
          medicalClearanceStatus:
            body.medicalClearanceStatus ?? donor.medicalHistory?.medicalClearanceStatus ?? "PENDING",
          reviewNotes: body.reviewNotes !== undefined ? body.reviewNotes : donor.medicalHistory?.reviewNotes,
          hemoglobinLevel:
            body.hemoglobinLevel !== undefined
              ? Number(body.hemoglobinLevel)
              : donor.medicalHistory?.hemoglobinLevel,
          weightKg:
            body.weightKg !== undefined ? Number(body.weightKg) : donor.medicalHistory?.weightKg,
          lastMedicalReviewDate: new Date(),
          reviewedByStaffId: session.staffId,
        },
      });
    }

    if (body.medicalClearanceStatus === "CLEARED") {
      await tx.donor.update({
        where: { id: donor.id },
        data: {
          eligibilityVerifiedAt: new Date(),
          eligibilityVerifiedBy: session.staffId,
          eligibilityNotes: body.reviewNotes || "Cleared by authorized medical staff",
        },
      });
    }

    if (body.availabilityStatus || body.donationIntervalDays) {
      const targetAvail =
        body.availabilityStatus ??
        (body.medicalClearanceStatus === "DEFERRED"
          ? "NOT_ELIGIBLE_YET"
          : body.medicalClearanceStatus === "CLEARED" &&
            donor.availability?.status === "PENDING_VERIFICATION"
          ? "AVAILABLE"
          : donor.availability?.status ?? "PENDING_VERIFICATION");

      await tx.donorAvailability.update({
        where: { donorId: donor.id },
        data: {
          status: targetAvail,
          donationIntervalDays: body.donationIntervalDays
            ? Number(body.donationIntervalDays)
            : donor.availability?.donationIntervalDays ?? 90,
          notes: body.reviewNotes ?? donor.availability?.notes,
          updatedByUserId: session.userId,
        },
      });
    }
  });

  await logHospitalAudit({
    hospitalId: session.hospitalId,
    staffId: session.staffId,
    accessedDonorId: donor.id,
    accessedInformation: "Donor Medical Clearance & Availability Status",
    actionPerformed: "UPDATE_DONOR_ELIGIBILITY",
    accessReason: body.reviewNotes || "Hospital medical eligibility review",
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ message: "Donor medical eligibility & availability updated." });
}
