import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { donorAvailabilitySchema } from "@/lib/validators";

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "DONOR") {
    return NextResponse.json({ error: "Donor authentication required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = donorAvailabilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const donor = await prisma.donor.findUnique({
    where: { userId: session.userId },
    include: { medicalHistory: true, availability: true },
  });
  if (!donor) {
    return NextResponse.json({ error: "Donor not found." }, { status: 404 });
  }

  const data = parsed.data;
  const intervalDays = donor.availability?.donationIntervalDays ?? 90;

  if (data.status === "AVAILABLE") {
    if (donor.medicalHistory?.medicalClearanceStatus !== "CLEARED") {
      return NextResponse.json(
        {
          error:
            "Cannot mark status as Available until a qualified hospital medical officer verifies and clears your eligibility.",
        },
        { status: 400 }
      );
    }

    if (donor.lastDonationDate) {
      const daysSince = Math.floor(
        (Date.now() - donor.lastDonationDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSince < intervalDays) {
        return NextResponse.json(
          {
            error: `Donation interval rule: you donated ${daysSince} days ago. Minimum interval is ${intervalDays} days.`,
          },
          { status: 400 }
        );
      }
    }
  }

  // Donors cannot manually override NOT_ELIGIBLE_YET or grant themselves clearance
  const updated = await prisma.donorAvailability.update({
    where: { donorId: donor.id },
    data: {
      status: data.status,
      willingToDonate:
        data.willingToDonate !== undefined
          ? data.willingToDonate
          : data.status === "AVAILABLE",
      preferredRadiusKm: data.preferredRadiusKm ?? donor.availability?.preferredRadiusKm ?? 25,
      notes: data.notes !== undefined ? data.notes : donor.availability?.notes,
      updatedByUserId: session.userId,
    },
  });

  if (data.willingToDonate !== undefined) {
    await prisma.donor.update({
      where: { id: donor.id },
      data: { willingnessScore: data.willingToDonate ? 0.95 : 0.2 },
    });
  }

  return NextResponse.json({ message: "Availability updated.", availability: updated });
}
