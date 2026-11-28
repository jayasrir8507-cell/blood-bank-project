import type { NotificationType } from "@prisma/client";
import { prisma } from "./prisma";
import { sendEmailNotification } from "./email";

export async function createNotification(params: {
  userId: string;
  userEmail?: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedRequestId?: string | null;
  sendEmail?: boolean;
}) {
  let emailSent = false;
  if (params.sendEmail && params.userEmail) {
    emailSent = await sendEmailNotification({
      to: params.userEmail,
      subject: `[PulseAI Blood Bank] ${params.title}`,
      text: params.message,
    });
  }

  return prisma.notifications.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      relatedRequestId: params.relatedRequestId ?? null,
      emailSent,
    },
  });
}
