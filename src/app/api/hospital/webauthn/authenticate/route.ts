import { NextResponse } from "next/server";
import { getSession, setSessionCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuthenticationChallenge, verifyStaffAuthentication } from "@/lib/webauthn";
import { logHospitalAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "HOSPITAL_STAFF" || !session.staffId || !session.hospitalId || !session.branchId) {
      return NextResponse.json({ error: "Complete Branch ID + Password login first." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const origin = req.headers.get("origin");

    if (body.action === "verify" && body.response) {
      await verifyStaffAuthentication({
        userId: session.userId,
        response: body.response,
        requestOrigin: origin,
      });

      const csrfToken = await setSessionCookies({
        userId: session.userId,
        role: "HOSPITAL_STAFF",
        email: session.email,
        hospitalId: session.hospitalId,
        branchId: session.branchId,
        staffId: session.staffId,
        biometricVerified: true,
      });

      await logHospitalAudit({
        hospitalId: session.hospitalId,
        staffId: session.staffId,
        accessedInformation: "Hospital Portal Authentication",
        actionPerformed: "WEBAUTHN_BIOMETRIC_VERIFIED",
        accessReason: "Hospital staff completed multi-factor WebAuthn authentication",
        ipAddress: getClientIp(req),
      });

      return NextResponse.json({ verified: true, biometricVerified: true, csrfToken });
    }

    const staff = await prisma.hospitalStaff.findUnique({ where: { id: session.staffId } });
    if (!staff) {
      return NextResponse.json({ error: "Staff not found." }, { status: 404 });
    }

    const options = await createAuthenticationChallenge({
      userId: session.userId,
      requestOrigin: origin,
    });

    return NextResponse.json({ options });
  } catch (err) {
    console.error("WebAuthn authentication error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "WebAuthn verification failed." },
      { status: 400 }
    );
  }
}
