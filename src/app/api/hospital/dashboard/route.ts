import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BLOOD_GROUP_LABELS } from "@/lib/compatibility";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "HOSPITAL_STAFF" || !session.hospitalId) {
    return NextResponse.json({ error: "Hospital staff authorization required." }, { status: 401 });
  }

  const [
    totalDonors,
    availableDonors,
    activeRequests,
    emergencyRequests,
    donorResponsesAccepted,
    donorResponsesTotal,
    completedRequests,
    bloodGroupCounts,
    availabilityCounts,
    recentRequests,
    recentAuditLogs,
    branch,
  ] = await Promise.all([
    prisma.donor.count(),
    prisma.donorAvailability.count({ where: { status: "AVAILABLE" } }),
    prisma.bloodRequest.count({
      where: {
        status: {
          in: [
            "PENDING_HOSPITAL_VERIFICATION",
            "VERIFIED",
            "MATCHING_IN_PROGRESS",
            "DONORS_INVITED",
          ],
        },
      },
    }),
    prisma.bloodRequest.count({
      where: {
        emergencyLevel: { in: ["CRITICAL", "HIGH"] },
        status: { notIn: ["COMPLETED", "CANCELLED", "REJECTED"] },
      },
    }),
    prisma.requestResponse.count({ where: { invitationStatus: "ACCEPTED" } }),
    prisma.requestResponse.count(),
    prisma.bloodRequest.count({ where: { status: "COMPLETED" } }),
    prisma.donor.groupBy({
      by: ["bloodGroup"],
      _count: { _all: true },
    }),
    prisma.donorAvailability.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.bloodRequest.findMany({
      orderBy: [{ emergencyLevel: "asc" }, { createdAt: "desc" }],
      take: 6,
      include: {
        responses: true,
        matchingResults: {
          orderBy: { rankPosition: "asc" },
          take: 3,
          include: { donor: { select: { id: true, fullName: true, bloodGroup: true } } },
        },
      },
    }),
    prisma.auditLog.findMany({
      where: { hospitalId: session.hospitalId },
      orderBy: { timestamp: "desc" },
      take: 8,
      include: {
        staff: { select: { fullName: true, staffRole: true } },
        accessedDonor: { select: { fullName: true, bloodGroup: true } },
      },
    }),
    session.branchId
      ? prisma.hospitalBranch.findUnique({ where: { id: session.branchId } })
      : prisma.hospitalBranch.findFirst({ where: { hospitalId: session.hospitalId } }),
  ]);

  const bloodGroupDistribution = bloodGroupCounts.map((item) => ({
    bloodGroup: BLOOD_GROUP_LABELS[item.bloodGroup],
    count: item._count._all,
  }));

  const availabilityDistribution = availabilityCounts.map((item) => ({
    status: item.status.replace(/_/g, " "),
    rawStatus: item.status,
    count: item._count._all,
  }));

  return NextResponse.json({
    stats: {
      totalDonors,
      availableDonors,
      activeRequests,
      emergencyRequests,
      donorResponsesAccepted,
      donorResponsesTotal,
      completedRequests,
    },
    charts: {
      bloodGroupDistribution,
      availabilityDistribution,
    },
    recentRequests,
    recentAuditLogs,
    branch,
  });
}
