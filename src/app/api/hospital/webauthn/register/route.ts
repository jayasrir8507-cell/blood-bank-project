import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createRegistrationChallenge, verifyAndSaveRegistration } from "@/lib/webauthn";
import { logHospitalAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "HOSPITAL_STAFF" || !session.staffId) {
      return NextResponse.json({ error: "Hospital staff authentication required." }, { status: 401 });
    }

    const staff = await prisma.hospitalStaff.findUnique({
      where: { id: session.staffId },
      include: { user: true },
    });
    if (!staff) {
      return NextResponse.json({ error: "Staff record not found." }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const origin = req.headers.get("origin");

    if (body.action === "verify" && body.response) {
      const verified = await verifyAndSaveRegistration({
        userId: session.userId,
        response: body.response,
        deviceName: body.deviceName || "Hospital Biometric Passkey",
        requestOrigin: origin,
      });

      await logHospitalAudit({
        hospitalId: staff.hospitalId,
        staffId: staff.id,
        accessedInformation: "WebAuthn Credential Registry",
        actionPerformed: "WEBAUTHN_PASSKEY_REGISTERED",
        accessReason: "Hospital staff registered real WebAuthn passkey",
        ipAddress: getClientIp(req),
      });

      return NextResponse.json({ verified: true, credentialId: verified.credentialId });
    }

    const options = await createRegistrationChallenge({
      userId: session.userId,
      email: staff.user.email,
      fullName: staff.fullName,
      requestOrigin: origin,
    });

    return NextResponse.json({ options });
  } catch (err) {
    console.error("WebAuthn registration error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "WebAuthn registration failed." },
      { status: 400 }
    );
  }
}
