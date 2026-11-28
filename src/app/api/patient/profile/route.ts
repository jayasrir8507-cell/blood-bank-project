import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "PATIENT") {
    return NextResponse.json({ error: "Patient authentication required." }, { status: 401 });
  }

  const patient = await prisma.patient.findUnique({
    where: { userId: session.userId },
    include: {
      user: { select: { email: true, phone: true, createdAt: true } },
    },
  });

  if (!patient) {
    return NextResponse.json({ error: "Patient profile not found." }, { status: 404 });
  }

  return NextResponse.json({ patient });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "PATIENT") {
    return NextResponse.json({ error: "Patient authentication required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const body = await req.json();
  const patient = await prisma.patient.findUnique({ where: { userId: session.userId } });
  if (!patient) {
    return NextResponse.json({ error: "Patient not found." }, { status: 404 });
  }

  const updated = await prisma.patient.update({
    where: { id: patient.id },
    data: {
      fullName: body.fullName ?? patient.fullName,
      age: body.age ? Number(body.age) : patient.age,
      gender: body.gender ?? patient.gender,
      bloodGroup: body.bloodGroup !== undefined ? body.bloodGroup : patient.bloodGroup,
      city: body.city ?? patient.city,
      state: body.state ?? patient.state,
      emergencyContact:
        body.emergencyContact !== undefined ? body.emergencyContact : patient.emergencyContact,
    },
  });

  return NextResponse.json({ message: "Patient profile updated.", patient: updated });
}
