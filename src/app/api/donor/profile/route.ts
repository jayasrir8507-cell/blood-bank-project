import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "DONOR") {
    return NextResponse.json({ error: "Donor authentication required." }, { status: 401 });
  }

  const donor = await prisma.donor.findUnique({
    where: { userId: session.userId },
    include: {
      user: { select: { email: true, phone: true, createdAt: true } },
      medicalHistory: true,
      availability: true,
      location: true,
    },
  });

  if (!donor) {
    return NextResponse.json({ error: "Donor profile not found." }, { status: 404 });
  }

  return NextResponse.json({ donor });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "DONOR") {
    return NextResponse.json({ error: "Donor authentication required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const donor = await prisma.donor.findUnique({
      where: { userId: session.userId },
      include: { medicalHistory: true },
    });
    if (!donor) {
      return NextResponse.json({ error: "Donor profile not found." }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const donorUpdate = await tx.donor.update({
        where: { id: donor.id },
        data: {
          fullName: body.fullName ?? donor.fullName,
          age: body.age ? Number(body.age) : donor.age,
          gender: body.gender ?? donor.gender,
          currentAddress: body.currentAddress ?? donor.currentAddress,
          permanentAddress: body.permanentAddress ?? donor.permanentAddress,
          city: body.city ?? donor.city,
          state: body.state ?? donor.state,
          pincode: body.pincode ?? donor.pincode,
          emergencyContactNumber: body.emergencyContactNumber ?? donor.emergencyContactNumber,
          profilePhotoUrl:
            body.profilePhotoUrl !== undefined ? body.profilePhotoUrl : donor.profilePhotoUrl,
          lastDonationDate:
            body.lastDonationDate !== undefined
              ? body.lastDonationDate
                ? new Date(body.lastDonationDate)
                : null
              : donor.lastDonationDate,
        },
      });

      if (
        body.medicalHistorySummary !== undefined ||
        body.existingConditions !== undefined ||
        body.medicationDetails !== undefined ||
        body.personalHabits !== undefined ||
        body.allergies !== undefined
      ) {
        await tx.medicalHistory.update({
          where: { donorId: donor.id },
          data: {
            medicalHistorySummary:
              body.medicalHistorySummary ?? donor.medicalHistory?.medicalHistorySummary ?? "",
            existingConditions:
              body.existingConditions ?? donor.medicalHistory?.existingConditions ?? "None",
            medicationDetails:
              body.medicationDetails ?? donor.medicalHistory?.medicationDetails ?? "None",
            personalHabits:
              body.personalHabits ?? donor.medicalHistory?.personalHabits ?? "Non-smoker",
            allergies: body.allergies ?? donor.medicalHistory?.allergies ?? null,
          },
        });
      }

      return donorUpdate;
    });

    return NextResponse.json({ message: "Donor profile updated.", donor: updated });
  } catch (err) {
    console.error("Donor profile update error:", err);
    return NextResponse.json({ error: "Failed to update donor profile." }, { status: 500 });
  }
}
