import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookies } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { patientRegisterSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`register-patient:${ip}`, 15, 60_000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "Too many registration attempts." }, { status: 429 });
    }

    const body = await req.json();
    const parsed = patientRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid patient registration data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: data.email }, { phone: data.phone }] },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email or phone number already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(data.password);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          phone: data.phone,
          passwordHash,
          role: "PATIENT",
        },
      });

      const patient = await tx.patient.create({
        data: {
          userId: user.id,
          fullName: data.fullName,
          age: data.age,
          gender: data.gender,
          bloodGroup: data.bloodGroup ?? null,
          city: data.city,
          state: data.state,
          emergencyContact: data.emergencyContact ?? null,
        },
      });

      await tx.consentRecord.create({
        data: {
          userId: user.id,
          consentType: "PRIVACY_POLICY",
          granted: true,
          purpose: "Patient registration and blood request processing",
          ipAddress: ip,
        },
      });

      return { user, patient };
    });

    const csrfToken = await setSessionCookies({
      userId: result.user.id,
      role: "PATIENT",
      email: result.user.email,
    });

    return NextResponse.json(
      {
        message: "Patient registered successfully.",
        user: { id: result.user.id, email: result.user.email, role: "PATIENT" },
        patientId: result.patient.id,
        csrfToken,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Patient registration error:", err);
    return NextResponse.json({ error: "Failed to register patient account." }, { status: 500 });
  }
}
