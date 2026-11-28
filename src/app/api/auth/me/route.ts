import { NextResponse } from "next/server";
import { getCurrentUserWithProfile } from "@/lib/auth";

export async function GET() {
  const ctx = await getCurrentUserWithProfile();
  if (!ctx) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    user: ctx.user,
    session: {
      role: ctx.session.role,
      hospitalId: ctx.session.hospitalId,
      branchId: ctx.session.branchId,
      staffId: ctx.session.staffId,
      biometricVerified: ctx.session.biometricVerified,
      csrfToken: ctx.session.csrfToken,
    },
  });
}
