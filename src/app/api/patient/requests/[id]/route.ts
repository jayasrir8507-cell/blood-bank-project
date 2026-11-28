import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "PATIENT") {
    return NextResponse.json({ error: "Patient authentication required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const { id } = await context.params;
  const patient = await prisma.patient.findUnique({ where: { userId: session.userId } });
  if (!patient) {
    return NextResponse.json({ error: "Patient not found." }, { status: 404 });
  }

  const existing = await prisma.bloodRequest.findFirst({
    where: { id, patientId: patient.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
  }

  if (existing.status === "COMPLETED" || existing.status === "CANCELLED") {
    return NextResponse.json({ error: "Request is already closed." }, { status: 400 });
  }

  const updated = await prisma.bloodRequest.update({
    where: { id: existing.id },
    data: { status: "CANCELLED" },
  });

  const staffList = await prisma.hospitalStaff.findMany({
    where: { hospitalId: existing.hospitalId },
    include: { user: true },
  });
  for (const s of staffList) {
    await createNotification({
      userId: s.userId,
      type: "REQUEST_CANCELLED",
      title: "Patient Cancelled Blood Request",
      message: `Blood request for ${existing.patientName} has been cancelled by the patient.`,
      relatedRequestId: existing.id,
    });
  }

  return NextResponse.json({ message: "Blood request cancelled.", request: updated });
}
