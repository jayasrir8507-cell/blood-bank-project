import { NextResponse } from "next/server";
import type { BloodComponent, BloodGroup, EmergencyLevel } from "@prisma/client";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { runDonorMatchingEngine } from "@/lib/matching-client";
import { logHospitalAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.hospitalId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const requestId = searchParams.get("requestId");
  if (!requestId) {
    return NextResponse.json({ error: "requestId is required." }, { status: 400 });
  }

  const results = await prisma.matchingResult.findMany({
    where: { requestId },
    orderBy: { rankPosition: "asc" },
    include: {
      donor: {
        include: {
          availability: true,
          medicalHistory: { select: { medicalClearanceStatus: true, lastMedicalReviewDate: true } },
          location: true,
        },
      },
    },
  });

  const safeResults = results.map((r) => ({
    ...r,
    donor: {
      ...r.donor,
      location: r.donor.location?.sharingEnabled
        ? r.donor.location
        : {
            sharingEnabled: false,
            city: r.donor.city,
            state: r.donor.state,
            latitude: null,
            longitude: null,
          },
    },
  }));

  return NextResponse.json({ results: safeResults });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.hospitalId || !session.staffId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const body = await req.json();
  const maxRadiusKm = Number(body.maxRadiusKm || 50);
  const topK = Number(body.topK || 20);

  let requestId: string = body.requestId || "";
  let requiredBloodGroup: BloodGroup = body.requiredBloodGroup;
  let bloodComponent: BloodComponent = body.bloodComponent || "RBC";
  let emergencyLevel: EmergencyLevel = body.emergencyLevel || "NORMAL";
  let hospitalLat = 19.0176;
  let hospitalLng = 72.8305;

  const branch = session.branchId
    ? await prisma.hospitalBranch.findUnique({ where: { id: session.branchId } })
    : await prisma.hospitalBranch.findFirst({ where: { hospitalId: session.hospitalId } });

  if (branch) {
    hospitalLat = branch.latitude;
    hospitalLng = branch.longitude;
  }

  let bloodRequest = null;
  if (requestId) {
    bloodRequest = await prisma.bloodRequest.findUnique({
      where: { id: requestId },
      include: { branch: true },
    });
    if (!bloodRequest) {
      return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
    }
    if (bloodRequest.status === "PENDING_HOSPITAL_VERIFICATION" || bloodRequest.status === "REJECTED") {
      return NextResponse.json(
        {
          error:
            "Blood request must be verified by hospital management before running AI donor matching.",
        },
        { status: 400 }
      );
    }
    requiredBloodGroup = bloodRequest.requiredBloodGroup;
    bloodComponent = bloodRequest.bloodComponent;
    emergencyLevel = bloodRequest.emergencyLevel;
    if (bloodRequest.branch) {
      hospitalLat = bloodRequest.branch.latitude;
      hospitalLng = bloodRequest.branch.longitude;
    } else if (bloodRequest.latitude != null && bloodRequest.longitude != null) {
      hospitalLat = bloodRequest.latitude;
      hospitalLng = bloodRequest.longitude;
    }
  } else {
    if (!requiredBloodGroup) {
      return NextResponse.json(
        { error: "Provide either a verified requestId or requiredBloodGroup for ad-hoc AI screening." },
        { status: 400 }
      );
    }
    requestId = `adhoc-${Date.now()}`;
  }

  const donors = await prisma.donor.findMany({
    include: {
      availability: true,
      medicalHistory: true,
      location: true,
      user: { select: { phone: true, email: true } },
    },
  });

  const engineResponse = await runDonorMatchingEngine({
    requestId,
    requiredBloodGroup,
    bloodComponent,
    emergencyLevel,
    hospitalLatitude: hospitalLat,
    hospitalLongitude: hospitalLng,
    maxRadiusKm,
    topK,
    donors: donors.map((d) => ({
      donorId: d.id,
      fullName: d.fullName,
      bloodGroup: d.bloodGroup,
      availabilityStatus: d.availability?.status ?? "PENDING_VERIFICATION",
      medicalClearanceStatus: d.medicalHistory?.medicalClearanceStatus ?? "PENDING",
      lastDonationDate: d.lastDonationDate,
      donationIntervalDays: d.availability?.donationIntervalDays ?? 90,
      willingToDonate: d.availability?.willingToDonate ?? true,
      willingnessScore: d.willingnessScore,
      totalInvitations: d.totalInvitations,
      acceptedInvitations: d.acceptedInvitations,
      responseRate: d.responseRate,
      locationSharingEnabled: Boolean(d.location?.sharingEnabled),
      latitude: d.location?.sharingEnabled ? d.location.latitude : null,
      longitude: d.location?.sharingEnabled ? d.location.longitude : null,
      city: d.city,
    })),
  });

  // Persist MatchingResult rows in PostgreSQL when attached to a real BloodRequest
  if (bloodRequest) {
    await prisma.$transaction(async (tx) => {
      await tx.matchingResult.deleteMany({ where: { requestId: bloodRequest.id } });
      if (engineResponse.rankedDonors.length > 0) {
        await tx.matchingResult.createMany({
          data: engineResponse.rankedDonors.map((r) => ({
            requestId: bloodRequest.id,
            donorId: r.donorId,
            isCompatible: r.isCompatible,
            compatibilityNote: r.compatibilityNote,
            availabilityScore: r.availabilityScore,
            distanceScore: r.distanceScore,
            eligibilityScore: r.eligibilityScore,
            willingnessScore: r.willingnessScore,
            responseHistoryScore: r.responseHistoryScore,
            totalMatchingScore: r.totalMatchingScore,
            distanceKm: r.distanceKm,
            rankPosition: r.rankPosition,
            recommendationExplanation: r.recommendationExplanation,
            engineVersion: engineResponse.engineVersion,
          })),
        });
      }
      if (bloodRequest.status === "VERIFIED") {
        await tx.bloodRequest.update({
          where: { id: bloodRequest.id },
          data: { status: "MATCHING_IN_PROGRESS" },
        });
      }
    });
  }

  await logHospitalAudit({
    hospitalId: session.hospitalId,
    staffId: session.staffId,
    accessedDonorId: null,
    accessedInformation: `AI Donor Matching Engine (${engineResponse.rankedDonors.length} ranked donors)`,
    actionPerformed: "RUN_AI_DONOR_MATCHING",
    accessReason: bloodRequest
      ? `AI matching executed for verified BloodRequest ${bloodRequest.id}`
      : `Ad-hoc AI screening for ${requiredBloodGroup} (${bloodComponent})`,
    ipAddress: getClientIp(req),
  });

  const donorMap = new Map(donors.map((d) => [d.id, d]));
  const enrichedRanked = engineResponse.rankedDonors.map((r) => {
    const d = donorMap.get(r.donorId)!;
    const sharing = Boolean(d.location?.sharingEnabled);
    return {
      ...r,
      donor: {
        id: d.id,
        fullName: d.fullName,
        bloodGroup: d.bloodGroup,
        city: d.city,
        state: d.state,
        phone: d.user.phone,
        email: d.user.email,
        lastDonationDate: d.lastDonationDate,
        availabilityStatus: d.availability?.status ?? "PENDING_VERIFICATION",
        medicalClearanceStatus: d.medicalHistory?.medicalClearanceStatus ?? "PENDING",
        locationSharingEnabled: sharing,
        latitude: sharing ? d.location?.latitude ?? null : null,
        longitude: sharing ? d.location?.longitude ?? null : null,
      },
    };
  });

  return NextResponse.json({
    ...engineResponse,
    rankedDonors: enrichedRanked,
    hospitalCoordinates: { latitude: hospitalLat, longitude: hospitalLng },
  });
}
