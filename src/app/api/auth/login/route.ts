import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookies, verifyPassword } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`login:${ip}`, 25, 60_000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "Too many login attempts. Try again shortly." }, { status: 429 });
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid credentials" }, { status: 400 });
    }

    const { email, password, role } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email },
      include: { hospitalStaff: true },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (role && user.role !== role) {
      return NextResponse.json(
        { error: `This account is registered as ${user.role}, not ${role}.` },
        { status: 403 }
      );
    }

    if (user.role === "HOSPITAL_STAFF") {
      return NextResponse.json(
        { error: "Hospital staff must sign in via the Hospital Portal with Branch ID & Biometric verification." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const csrfToken = await setSessionCookies({
      userId: user.id,
      role: user.role,
      email: user.email,
    });

    return NextResponse.json({
      message: "Signed in successfully.",
      user: { id: user.id, email: user.email, role: user.role },
      csrfToken,
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
