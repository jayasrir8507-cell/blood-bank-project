import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "DONOR") {
    return NextResponse.json({ error: "Donor authentication required." }, { status: 401 });
  }

  const donor = await prisma.donor.findUnique({ where: { userId: session.userId } });
  if (!donor) {
    return NextResponse.json({ error: "Donor not found." }, { status: 404 });
  }

  const history = await prisma.donationHistory.findMany({
    where: { donorId: donor.id },
    include: {
      hospital: { select: { name: true } },
      branch: { select: { branchName: true, city: true } },
    },
    orderBy: { donationDate: "desc" },
  });

  return NextResponse.json({ history });
}
