import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bloodRequestCreateSchema } from "@/lib/validators";
import { createNotification } from "@/lib/notifications";
import { BLOOD_GROUP_LABELS } from "@/lib/compatibility";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "PATIENT") {
    return NextResponse.json({ error: "Patient authentication required." }, { status: 401 });
  }

  const patient = await prisma.patient.findUnique({ where: { userId: session.userId } });
  if (!patient) {
    return NextResponse.json({ error: "Patient profile not found." }, { status: 404 });
  }

  const requests = await prisma.bloodRequest.findMany({
    where: { patientId: patient.id },
    include: {
      hospital: { select: { name: true, phone: true, email: true } },
      branch: { select: { branchName: true, branchCode: true, address: true, city: true, phone: true } },
      responses: {
        select: { id: true, invitationStatus: true, respondedAt: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ requests });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "PATIENT") {
    return NextResponse.json({ error: "Patient authentication required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = bloodRequestCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid blood request payload" },
      { status: 400 }
    );
  }

  const patient = await prisma.patient.findUnique({ where: { userId: session.userId } });
  if (!patient) {
    return NextResponse.json({ error: "Patient profile not found." }, { status: 404 });
  }

  const data = parsed.data;
  const branch = data.branchId
    ? await prisma.hospitalBranch.findUnique({ where: { id: data.branchId } })
    : await prisma.hospitalBranch.findFirst({ where: { hospitalId: data.hospitalId } });

  const created = await prisma.bloodRequest.create({
    data: {
      patientId: patient.id,
      hospitalId: data.hospitalId,
      branchId: branch?.id ?? null,
      patientName: data.patientName,
      requiredBloodGroup: data.requiredBloodGroup,
      bloodComponent: data.bloodComponent,
      requiredUnits: data.requiredUnits,
      hospitalName: data.hospitalName,
      hospitalBranch: branch?.branchName || data.hospitalBranch,
      hospitalAddress: branch?.address || data.hospitalAddress,
      city: branch?.city || data.city,
      latitude: branch?.latitude ?? null,
      longitude: branch?.longitude ?? null,
      emergencyLevel: data.emergencyLevel,
      requiredDate: new Date(data.requiredDate),
      contactInfo: data.contactInfo,
      additionalNotes: data.additionalNotes ?? null,
      status: "PENDING_HOSPITAL_VERIFICATION",
    },
  });

  // Notify hospital staff in that hospital/branch
  const staffMembers = await prisma.hospitalStaff.findMany({
    where: {
      hospitalId: data.hospitalId,
      ...(branch ? { branchId: branch.id } : {}),
    },
    include: { user: true },
  });

  const isEmergency = data.emergencyLevel === "CRITICAL" || data.emergencyLevel === "HIGH";
  const bLabel = BLOOD_GROUP_LABELS[data.requiredBloodGroup];
  for (const staff of staffMembers) {
    await createNotification({
      userId: staff.userId,
      userEmail: staff.user.email,
      type: isEmergency ? "EMERGENCY_BLOOD_REQUEST" : "NEW_BLOOD_REQUEST",
      title: `${data.emergencyLevel} Blood Request: ${bLabel} ${data.bloodComponent} (${data.requiredUnits} units)`,
      message: `Patient ${data.patientName} submitted a ${data.emergencyLevel} blood request for ${bLabel} (${data.bloodComponent}) awaiting hospital verification before donor matching.`,
      relatedRequestId: created.id,
      sendEmail: isEmergency,
    });
  }

  return NextResponse.json(
    {
      message: "Blood request submitted. Awaiting hospital management verification before donors are contacted.",
      request: created,
    },
    { status: 201 }
  );
}
