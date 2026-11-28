import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookies } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { donorRegisterSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`register-donor:${ip}`, 15, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = donorRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid donor registration payload", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: data.email }, { phone: data.phone }],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email or phone number already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(data.password);
    const lastDonation =
      data.lastDonationDate && data.lastDonationDate.trim() !== ""
        ? new Date(data.lastDonationDate)
        : null;

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          phone: data.phone,
          passwordHash,
          role: "DONOR",
        },
      });

      const donor = await tx.donor.create({
        data: {
          userId: user.id,
          fullName: data.fullName,
          age: data.age,
          gender: data.gender,
          bloodGroup: data.bloodGroup,
          currentAddress: data.currentAddress,
          permanentAddress: data.permanentAddress,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          emergencyContactNumber: data.emergencyContactNumber,
          profilePhotoUrl: data.profilePhotoUrl || null,
          lastDonationDate: lastDonation,
        },
      });

      await tx.medicalHistory.create({
        data: {
          donorId: donor.id,
          medicalHistorySummary: data.medicalHistorySummary,
          existingConditions: data.existingConditions,
          medicationDetails: data.medicationDetails,
          personalHabits: data.personalHabits,
          medicalClearanceStatus: "PENDING",
        },
      });

      await tx.donorAvailability.create({
        data: {
          donorId: donor.id,
          status: "PENDING_VERIFICATION",
          donationIntervalDays: 90,
          willingToDonate: true,
          notes: "Awaiting hospital medical clearance verification.",
          updatedByUserId: user.id,
        },
      });

      await tx.donorLocation.create({
        data: {
          donorId: donor.id,
          latitude: data.locationSharingPermission && data.latitude != null ? data.latitude : 0,
          longitude: data.locationSharingPermission && data.longitude != null ? data.longitude : 0,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          sharingEnabled: Boolean(data.locationSharingPermission && data.latitude != null && data.longitude != null),
        },
      });

      await tx.consentRecord.createMany({
        data: [
          {
            userId: user.id,
            consentType: "PRIVACY_POLICY",
            granted: true,
            purpose: "Donor registration and secure medical profile storage",
            ipAddress: ip,
          },
          {
            userId: user.id,
            consentType: "MEDICAL_DATA_PROCESSING",
            granted: true,
            purpose: "Authorized hospital medical eligibility review",
            ipAddress: ip,
          },
          {
            userId: user.id,
            consentType: "LOCATION_SHARING",
            granted: Boolean(data.locationSharingPermission),
            purpose: "Consent-based nearby emergency donor discovery",
            ipAddress: ip,
          },
        ],
      });

      return { user, donor };
    });

    const csrfToken = await setSessionCookies({
      userId: result.user.id,
      role: "DONOR",
      email: result.user.email,
    });

    return NextResponse.json(
      {
        message: "Donor registered successfully. Medical eligibility is pending hospital verification.",
        user: { id: result.user.id, email: result.user.email, role: "DONOR" },
        donorId: result.donor.id,
        csrfToken,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Donor registration error:", err);
    return NextResponse.json({ error: "Failed to register donor account." }, { status: 500 });
  }
}
