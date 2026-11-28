import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "DONOR") {
    return NextResponse.json({ error: "Donor authentication required." }, { status: 401 });
  }

  const donor = await prisma.donor.findUnique({
    where: { userId: session.userId },
    include: { location: true },
  });
  const consents = await prisma.consentRecord.findMany({
    where: { userId: session.userId },
    orderBy: { grantedAt: "desc" },
    take: 25,
  });

  return NextResponse.json({
    locationSharingEnabled: donor?.location?.sharingEnabled ?? false,
    consents,
  });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "DONOR") {
    return NextResponse.json({ error: "Donor authentication required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const body = await req.json();
  const consentType = body.consentType;
  const granted = Boolean(body.granted);

  if (!["LOCATION_SHARING", "EMERGENCY_CONTACT", "MEDICAL_DATA_PROCESSING"].includes(consentType)) {
    return NextResponse.json({ error: "Unsupported consent type." }, { status: 400 });
  }

  if (consentType === "LOCATION_SHARING") {
    const donor = await prisma.donor.findUnique({ where: { userId: session.userId } });
    if (donor) {
      await prisma.donorLocation.updateMany({
        where: { donorId: donor.id },
        data: { sharingEnabled: granted },
      });
    }
  }

  const record = await prisma.consentRecord.create({
    data: {
      userId: session.userId,
      consentType,
      granted,
      purpose: body.purpose || `Donor updated ${consentType} preference`,
      ipAddress: getClientIp(req),
      revokedAt: granted ? null : new Date(),
    },
  });

  return NextResponse.json({ message: "Privacy preference saved.", record });
}
