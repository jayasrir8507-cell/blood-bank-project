import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { donorLocationSchema } from "@/lib/validators";
import { getClientIp } from "@/lib/rate-limit";

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "DONOR") {
    return NextResponse.json({ error: "Donor authentication required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = donorLocationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid location payload" }, { status: 400 });
  }

  const donor = await prisma.donor.findUnique({
    where: { userId: session.userId },
    include: { location: true },
  });
  if (!donor) {
    return NextResponse.json({ error: "Donor not found." }, { status: 404 });
  }

  const data = parsed.data;
  if (data.sharingEnabled && (data.latitude === undefined || data.longitude === undefined)) {
    return NextResponse.json(
      { error: "Explicit coordinates are required when enabling live location sharing." },
      { status: 400 }
    );
  }

  const location = await prisma.donorLocation.upsert({
    where: { donorId: donor.id },
    update: {
      sharingEnabled: data.sharingEnabled,
      latitude: data.sharingEnabled && data.latitude !== undefined ? data.latitude : donor.location?.latitude ?? 0,
      longitude: data.sharingEnabled && data.longitude !== undefined ? data.longitude : donor.location?.longitude ?? 0,
      accuracyMeters: data.accuracyMeters ?? donor.location?.accuracyMeters ?? null,
      city: data.city ?? donor.city,
      state: data.state ?? donor.state,
      pincode: data.pincode ?? donor.pincode,
      lastUpdatedAt: new Date(),
    },
    create: {
      donorId: donor.id,
      sharingEnabled: data.sharingEnabled,
      latitude: data.latitude ?? 0,
      longitude: data.longitude ?? 0,
      accuracyMeters: data.accuracyMeters ?? null,
      city: data.city ?? donor.city,
      state: data.state ?? donor.state,
      pincode: data.pincode ?? donor.pincode,
      lastUpdatedAt: new Date(),
    },
  });

  await prisma.consentRecord.create({
    data: {
      userId: session.userId,
      consentType: "LOCATION_SHARING",
      granted: data.sharingEnabled,
      purpose: data.sharingEnabled
        ? "Donor explicitly enabled live location sharing for authorized emergency matching"
        : "Donor disabled live location sharing",
      ipAddress: getClientIp(req),
      revokedAt: data.sharingEnabled ? null : new Date(),
    },
  });

  return NextResponse.json({
    message: data.sharingEnabled
      ? "Live location updated and shared with authorized hospitals."
      : "Location sharing disabled.",
    location,
  });
}
