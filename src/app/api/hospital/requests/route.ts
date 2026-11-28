import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";
import { logHospitalAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.hospitalId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }

  const requests = await prisma.bloodRequest.findMany({
    orderBy: [{ emergencyLevel: "asc" }, { createdAt: "desc" }],
    include: {
      patient: { select: { fullName: true, age: true, gender: true, city: true } },
      branch: { select: { branchName: true, branchCode: true, latitude: true, longitude: true } },
      responses: {
        include: {
          donor: {
            select: {
              id: true,
              fullName: true,
              bloodGroup: true,
              city: true,
              user: { select: { phone: true } },
            },
          },
        },
      },
      matchingResults: {
        orderBy: { rankPosition: "asc" },
        include: {
          donor: {
            select: {
              id: true,
              fullName: true,
              bloodGroup: true,
              city: true,
              availability: { select: { status: true } },
              lastDonationDate: true,
              medicalHistory: { select: { medicalClearanceStatus: true } },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({ requests });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.hospitalId || !session.staffId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const body = await req.json();
  const { requestId, action, verificationNotes, completedDonorId } = body;

  if (!requestId || !action) {
    return NextResponse.json({ error: "requestId and action are required." }, { status: 400 });
  }

  const bloodRequest = await prisma.bloodRequest.findUnique({
    where: { id: requestId },
    include: {
      patient: { include: { user: true } },
    },
  });

  if (!bloodRequest) {
    return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
  }

  let nextStatus = bloodRequest.status;
  let notifType: "REQUEST_APPROVED" | "REQUEST_COMPLETED" | "REQUEST_CANCELLED" | null = null;
  let notifTitle = "";
  let notifMsg = "";

  if (action === "VERIFY") {
    nextStatus = "VERIFIED";
    notifType = "REQUEST_APPROVED";
    notifTitle = "Blood Request Verified by Hospital";
    notifMsg = `Your blood request at ${bloodRequest.hospitalBranch} has been verified. AI donor matching can now begin.`;
  } else if (action === "REJECT") {
    nextStatus = "REJECTED";
    notifType = "REQUEST_CANCELLED";
    notifTitle = "Blood Request Rejected";
    notifMsg = `Your blood request at ${bloodRequest.hospitalBranch} was not approved. Note: ${verificationNotes || "Contact hospital blood bank."}`;
  } else if (action === "COMPLETE") {
    nextStatus = "COMPLETED";
    notifType = "REQUEST_COMPLETED";
    notifTitle = "Blood Request Completed";
    notifMsg = `Your blood request (${bloodRequest.requiredUnits} units) has been marked completed by ${bloodRequest.hospitalBranch}.`;
  } else if (action === "FULFILL") {
    nextStatus = "FULFILLED";
  } else {
    return NextResponse.json({ error: "Unsupported request action." }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const reqUpdated = await tx.bloodRequest.update({
      where: { id: bloodRequest.id },
      data: {
        status: nextStatus,
        verifiedByStaffId: action === "VERIFY" ? session.staffId : bloodRequest.verifiedByStaffId,
        verifiedAt: action === "VERIFY" ? new Date() : bloodRequest.verifiedAt,
        verificationNotes: verificationNotes ?? bloodRequest.verificationNotes,
      },
    });

    if (action === "COMPLETE" && completedDonorId) {
      const donor = await tx.donor.findUnique({ where: { id: completedDonorId } });
      if (donor) {
        await tx.donationHistory.create({
          data: {
            donorId: donor.id,
            hospitalId: bloodRequest.hospitalId,
            branchId: bloodRequest.branchId,
            requestId: bloodRequest.id,
            bloodGroup: donor.bloodGroup,
            bloodComponent: bloodRequest.bloodComponent,
            unitsDonated: 1,
            donationDate: new Date(),
            verifiedByStaffId: session.staffId,
            notes: `Completed donation for BloodRequest ${bloodRequest.id}`,
          },
        });
        await tx.donor.update({
          where: { id: donor.id },
          data: { lastDonationDate: new Date() },
        });
        await tx.donorAvailability.updateMany({
          where: { donorId: donor.id },
          data: {
            status: "NOT_ELIGIBLE_YET",
            nextEligibleDate: new Date(Date.now() + 90 * 86400_000),
            notes: "Recent verified donation recorded (90-day recovery interval).",
          },
        });
        await tx.requestResponse.updateMany({
          where: { requestId: bloodRequest.id, donorId: donor.id },
          data: { invitationStatus: "COMPLETED" },
        });
      }
    }

    return reqUpdated;
  });

  if (notifType) {
    await createNotification({
      userId: bloodRequest.patient.userId,
      userEmail: bloodRequest.patient.user.email,
      type: notifType,
      title: notifTitle,
      message: notifMsg,
      relatedRequestId: bloodRequest.id,
      sendEmail: true,
    });
  }

  await logHospitalAudit({
    hospitalId: session.hospitalId,
    staffId: session.staffId,
    accessedDonorId: completedDonorId ?? null,
    accessedInformation: "Blood Request Status & Clinical Verification",
    actionPerformed: `BLOOD_REQUEST_${action}`,
    accessReason: verificationNotes || `Updated BloodRequest ${bloodRequest.id} to ${nextStatus}`,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ message: `Request updated to ${nextStatus}.`, request: updated });
}
