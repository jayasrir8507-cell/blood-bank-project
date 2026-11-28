import { NextResponse } from "next/server";
import type { AvailabilityStatus, BloodGroup, MedicalClearanceStatus } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { haversineKm } from "@/lib/compatibility";
import { logHospitalAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.hospitalId || !session.staffId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const bloodGroup = searchParams.get("bloodGroup") as BloodGroup | null;
  const city = searchParams.get("city");
  const availability = searchParams.get("availability") as AvailabilityStatus | null;
  const clearance = searchParams.get("clearance") as MedicalClearanceStatus | null;
  const query = searchParams.get("q")?.trim();
  const radiusKmParam = searchParams.get("radiusKm");
  const maxRadiusKm = radiusKmParam ? Number(radiusKmParam) : null;

  const branch = session.branchId
    ? await prisma.hospitalBranch.findUnique({ where: { id: session.branchId } })
    : await prisma.hospitalBranch.findFirst({ where: { hospitalId: session.hospitalId } });

  const donors = await prisma.donor.findMany({
    where: {
      ...(bloodGroup ? { bloodGroup } : {}),
      ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
      ...(query
        ? {
            OR: [
              { fullName: { contains: query, mode: "insensitive" } },
              { city: { contains: query, mode: "insensitive" } },
              { pincode: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(availability ? { availability: { status: availability } } : {}),
      ...(clearance ? { medicalHistory: { medicalClearanceStatus: clearance } } : {}),
    },
    include: {
      user: { select: { email: true, phone: true } },
      availability: true,
      medicalHistory: {
        select: {
          medicalClearanceStatus: true,
          lastMedicalReviewDate: true,
        },
      },
      location: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const enriched = donors
    .map((d) => {
      const sharing = Boolean(d.location?.sharingEnabled);
      const distanceKm =
        sharing && d.location && branch
          ? haversineKm(branch.latitude, branch.longitude, d.location.latitude, d.location.longitude)
          : null;

      return {
        id: d.id,
        fullName: d.fullName,
        age: d.age,
        gender: d.gender,
        bloodGroup: d.bloodGroup,
        city: d.city,
        state: d.state,
        pincode: d.pincode,
        phone: d.user.phone,
        email: d.user.email,
        lastDonationDate: d.lastDonationDate,
        willingnessScore: d.willingnessScore,
        responseRate: d.responseRate,
        availability: d.availability,
        medicalClearanceStatus: d.medicalHistory?.medicalClearanceStatus ?? "PENDING",
        lastMedicalReviewDate: d.medicalHistory?.lastMedicalReviewDate ?? null,
        // Never expose coordinates when location sharing consent is false
        location: sharing && d.location
          ? {
              sharingEnabled: true,
              latitude: d.location.latitude,
              longitude: d.location.longitude,
              lastUpdatedAt: d.location.lastUpdatedAt,
            }
          : {
              sharingEnabled: false,
              latitude: null,
              longitude: null,
              lastUpdatedAt: null,
            },
        distanceKm,
      };
    })
    .filter((d) => {
      if (maxRadiusKm !== null && !Number.isNaN(maxRadiusKm) && maxRadiusKm > 0) {
        return d.distanceKm !== null && d.distanceKm <= maxRadiusKm;
      }
      return true;
    });

  await logHospitalAudit({
    hospitalId: session.hospitalId,
    staffId: session.staffId,
    accessedDonorId: null,
    accessedInformation: `Donor directory search (${enriched.length} records)`,
    actionPerformed: "SEARCH_DONORS",
    accessReason: `Hospital staff donor lookup (filters: bg=${bloodGroup || "all"}, city=${city || "all"})`,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ donors: enriched, branch });
}
