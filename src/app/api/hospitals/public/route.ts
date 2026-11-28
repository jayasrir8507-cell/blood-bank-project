import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const hospitals = await prisma.hospital.findMany({
      include: {
        branches: {
          where: { isActive: true },
          orderBy: { branchName: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ hospitals });
  } catch (err) {
    console.error("Failed to fetch hospitals:", err);
    return NextResponse.json({ error: "Failed to load hospitals." }, { status: 500 });
  }
}
