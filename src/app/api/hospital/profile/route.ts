import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.staffId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }

  const staff = await prisma.hospitalStaff.findUnique({
    where: { id: session.staffId },
    include: {
      hospital: true,
      branch: true,
      user: {
        select: {
          email: true,
          phone: true,
          webAuthnCredentials: {
            select: {
              id: true,
              credentialId: true,
              deviceName: true,
              deviceType: true,
              createdAt: true,
              lastUsedAt: true,
            },
          },
        },
      },
    },
  });

  if (!staff) {
    return NextResponse.json({ error: "Staff profile not found." }, { status: 404 });
  }

  return NextResponse.json({ staff, biometricVerified: session.biometricVerified });
}
