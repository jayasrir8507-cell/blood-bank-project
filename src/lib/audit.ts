import { prisma } from "./prisma";

export interface AuditInput {
  hospitalId: string;
  staffId: string;
  accessedDonorId?: string | null;
  accessedInformation: string;
  actionPerformed: string;
  accessReason: string;
  ipAddress?: string | null;
}

export async function logHospitalAudit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        hospitalId: input.hospitalId,
        staffId: input.staffId,
        accessedDonorId: input.accessedDonorId ?? null,
        accessedInformation: input.accessedInformation,
        actionPerformed: input.actionPerformed,
        accessReason: input.accessReason,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to record hospital audit log:", err);
  }
}
