import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";
import { logHospitalAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { BLOOD_GROUP_LABELS } from "@/lib/compatibility";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.hospitalId || !session.staffId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const body = await req.json();
  const { requestId, donorIds } = body as { requestId?: string; donorIds?: string[] };

  if (!requestId || !Array.isArray(donorIds) || donorIds.length === 0) {
    return NextResponse.json(
      { error: "requestId and at least one donorId are required." },
      { status: 400 }
    );
  }

  const bloodRequest = await prisma.bloodRequest.findUnique({ where: { id: requestId } });
  if (!bloodRequest) {
    return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
  }
  if (bloodRequest.status === "PENDING_HOSPITAL_VERIFICATION" || bloodRequest.status === "REJECTED") {
    return NextResponse.json(
      { error: "Verify the blood request before sending donor invitations." },
      { status: 400 }
    );
  }

  const donors = await prisma.donor.findMany({
    where: { id: { in: donorIds } },
    include: { user: true },
  });

  const invitedIds: string[] = [];
  const bgLabel = BLOOD_GROUP_LABELS[bloodRequest.requiredBloodGroup];
  const isEmergency =
    bloodRequest.emergencyLevel === "CRITICAL" || bloodRequest.emergencyLevel === "HIGH";

  for (const donor of donors) {
    await prisma.requestResponse.upsert({
      where: {
        requestId_donorId: {
          requestId: bloodRequest.id,
          donorId: donor.id,
        },
      },
      update: {},
      create: {
        requestId: bloodRequest.id,
        donorId: donor.id,
        invitedByStaffId: session.staffId,
        invitationStatus: "INVITED",
      },
    });

    await createNotification({
      userId: donor.userId,
      userEmail: donor.user.email,
      type: "DONATION_INVITATION",
      title: `${isEmergency ? "URGENT " : ""}Donation Invitation — ${bloodRequest.hospitalBranch}`,
      message: `${bloodRequest.hospitalName} (${bloodRequest.hospitalBranch}) requests ${bgLabel} ${bloodRequest.bloodComponent} (${bloodRequest.requiredUnits} unit(s)). Please review and respond in your Donor Dashboard.`,
      relatedRequestId: bloodRequest.id,
      sendEmail: isEmergency,
    });

    await logHospitalAudit({
      hospitalId: session.hospitalId,
      staffId: session.staffId,
      accessedDonorId: donor.id,
      accessedInformation: "Donor contact & donation invitation dispatch",
      actionPerformed: "SEND_DONATION_INVITATION",
      accessReason: `Invited donor for verified BloodRequest ${bloodRequest.id}`,
      ipAddress: getClientIp(req),
    });

    invitedIds.push(donor.id);
  }

  await prisma.bloodRequest.update({
    where: { id: bloodRequest.id },
    data: { status: "DONORS_INVITED" },
  });

  return NextResponse.json({
    message: `Sent donation invitations to ${invitedIds.length} donor(s).`,
    invitedDonorIds: invitedIds,
  });
}
