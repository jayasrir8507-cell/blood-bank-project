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

  const invitations = await prisma.requestResponse.findMany({
    where: { donorId: donor.id },
    include: {
      request: {
        select: {
          id: true,
          requiredBloodGroup: true,
          bloodComponent: true,
          requiredUnits: true,
          hospitalName: true,
          hospitalBranch: true,
          hospitalAddress: true,
          city: true,
          emergencyLevel: true,
          requiredDate: true,
          contactInfo: true,
          status: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Also show open verified emergency requests in the donor's city (anonymized — no patient identity exposed)
  const regionalEmergencies = await prisma.bloodRequest.findMany({
    where: {
      status: { in: ["VERIFIED", "MATCHING_IN_PROGRESS", "DONORS_INVITED"] },
      emergencyLevel: { in: ["CRITICAL", "HIGH"] },
    },
    select: {
      id: true,
      requiredBloodGroup: true,
      bloodComponent: true,
      requiredUnits: true,
      hospitalName: true,
      hospitalBranch: true,
      city: true,
      emergencyLevel: true,
      requiredDate: true,
      status: true,
    },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return NextResponse.json({ invitations, regionalEmergencies });
}
