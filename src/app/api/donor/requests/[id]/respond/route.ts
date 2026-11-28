import { NextResponse } from "next/server";
import { getSession, verifyCsrfHeader } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "DONOR") {
    return NextResponse.json({ error: "Donor authentication required." }, { status: 401 });
  }
  if (!verifyCsrfHeader(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const decision = body.decision === "ACCEPTED" ? "ACCEPTED" : body.decision === "REJECTED" ? "REJECTED" : null;
  if (!decision) {
    return NextResponse.json({ error: "Decision must be ACCEPTED or REJECTED." }, { status: 400 });
  }

  const donor = await prisma.donor.findUnique({ where: { userId: session.userId } });
  if (!donor) {
    return NextResponse.json({ error: "Donor not found." }, { status: 404 });
  }

  const invitation = await prisma.requestResponse.findFirst({
    where: {
      OR: [{ id }, { requestId: id }],
      donorId: donor.id,
    },
    include: {
      request: {
        include: {
          hospital: {
            include: {
              staff: { include: { user: true } },
            },
          },
        },
      },
    },
  });

  if (!invitation) {
    return NextResponse.json({ error: "Donation invitation not found." }, { status: 404 });
  }

  const wasAlreadyResponded = invitation.invitationStatus !== "INVITED";

  const updated = await prisma.requestResponse.update({
    where: { id: invitation.id },
    data: {
      invitationStatus: decision,
      donorNotes: body.notes ?? null,
      respondedAt: new Date(),
    },
  });

  if (!wasAlreadyResponded) {
    const newTotal = donor.totalInvitations + 1;
    const newAccepted = donor.acceptedInvitations + (decision === "ACCEPTED" ? 1 : 0);
    await prisma.donor.update({
      where: { id: donor.id },
      data: {
        totalInvitations: newTotal,
        acceptedInvitations: newAccepted,
        responseRate: Math.round((newAccepted / Math.max(1, newTotal)) * 100) / 100,
      },
    });
  }

  // Notify hospital staff
  const branchStaff = invitation.request.hospital.staff.filter((s) =>
    invitation.request.branchId ? s.branchId === invitation.request.branchId : true
  );
  for (const staff of branchStaff) {
    await createNotification({
      userId: staff.userId,
      userEmail: staff.user.email,
      type: decision === "ACCEPTED" ? "DONOR_ACCEPTED" : "DONOR_REJECTED",
      title: `Donor ${decision === "ACCEPTED" ? "Accepted" : "Declined"} Invitation`,
      message: `${donor.fullName} (${donor.bloodGroup.replace("_POS", "+").replace("_NEG", "-")}) ${decision === "ACCEPTED" ? "accepted" : "declined"} the donation invitation for ${invitation.request.hospitalBranch}.`,
      relatedRequestId: invitation.requestId,
      sendEmail: decision === "ACCEPTED",
    });
  }

  return NextResponse.json({ message: `Invitation ${decision.toLowerCase()}.`, response: updated });
}
