import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.hospitalId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const donorId = searchParams.get("donorId");
  const action = searchParams.get("action");

  const logs = await prisma.auditLog.findMany({
    where: {
      hospitalId: session.hospitalId,
      ...(donorId ? { accessedDonorId: donorId } : {}),
      ...(action ? { actionPerformed: { contains: action, mode: "insensitive" } } : {}),
    },
    include: {
      staff: { select: { fullName: true, staffRole: true, licenseNumber: true } },
      accessedDonor: { select: { id: true, fullName: true, bloodGroup: true } },
    },
    orderBy: { timestamp: "desc" },
    take: 100,
  });

  return NextResponse.json({ logs });
}
