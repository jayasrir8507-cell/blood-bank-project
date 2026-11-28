import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookies, verifyPassword } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { hospitalLoginSchema } from "@/lib/validators";
import { logHospitalAudit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`hospital-login:${ip}`, 20, 60_000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "Too many hospital login attempts." }, { status: 429 });
    }

    const body = await req.json();
    const parsed = hospitalLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid hospital login credentials" },
        { status: 400 }
      );
    }

    const { branchCode, email, password } = parsed.data;

    const branch = await prisma.hospitalBranch.findUnique({
      where: { branchCode: branchCode.toUpperCase() },
      include: { hospital: true },
    });

    if (!branch || !branch.isActive) {
      return NextResponse.json({ error: "Invalid or inactive Hospital Branch ID." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        hospitalStaff: true,
        webAuthnCredentials: true,
      },
    });

    if (!user || !user.isActive || user.role !== "HOSPITAL_STAFF" || !user.hospitalStaff) {
      return NextResponse.json({ error: "Unauthorized hospital staff account." }, { status: 401 });
    }

    if (user.hospitalStaff.branchId !== branch.id) {
      return NextResponse.json(
        { error: `Staff account is not assigned to branch ${branch.branchCode}.` },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid staff password." }, { status: 401 });
    }

    const hasCredentials = user.webAuthnCredentials.length > 0;
    const isDevBypass = Boolean(body.devFallbackConfirm === true && !hasCredentials);

    // If credentials exist, require Step 3 (real WebAuthn verification) before granting full biometricVerified=true
    const csrfToken = await setSessionCookies({
      userId: user.id,
      role: "HOSPITAL_STAFF",
      email: user.email,
      hospitalId: branch.hospitalId,
      branchId: branch.id,
      staffId: user.hospitalStaff.id,
      biometricVerified: isDevBypass,
    });

    if (isDevBypass) {
      await logHospitalAudit({
        hospitalId: branch.hospitalId,
        staffId: user.hospitalStaff.id,
        accessedInformation: "Hospital portal session (Development fallback without passkey hardware)",
        actionPerformed: "HOSPITAL_LOGIN_DEV_FALLBACK",
        accessReason: "Authenticated with Branch ID + Password; WebAuthn passkey not yet enrolled on device",
        ipAddress: ip,
      });
    }

    return NextResponse.json({
      message: hasCredentials
        ? "Branch & password verified. Proceed with WebAuthn biometric verification."
        : "Branch & password verified. Register a WebAuthn Passkey or use the development fallback.",
      requiresBiometric: hasCredentials,
      hasCredentials,
      biometricVerified: isDevBypass,
      staff: {
        id: user.hospitalStaff.id,
        fullName: user.hospitalStaff.fullName,
        staffRole: user.hospitalStaff.staffRole,
        hospitalName: branch.hospital.name,
        branchName: branch.branchName,
        branchCode: branch.branchCode,
      },
      csrfToken,
    });
  } catch (err) {
    console.error("Hospital login error:", err);
    return NextResponse.json({ error: "Hospital authentication failed." }, { status: 500 });
  }
}
