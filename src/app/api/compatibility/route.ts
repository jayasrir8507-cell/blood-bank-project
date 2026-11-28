import { NextResponse } from "next/server";
import {
  BLOOD_GROUP_LABELS,
  checkCompatibility,
  LABEL_TO_BLOOD_GROUP,
  MEDICAL_DISCLAIMER,
} from "@/lib/compatibility";
import type { BloodComponent } from "@prisma/client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const donorRaw = searchParams.get("donor") || "O-";
  const recipientRaw = searchParams.get("recipient") || "A+";
  const component = (searchParams.get("component") || "RBC").toUpperCase() as BloodComponent;

  const donorBg = LABEL_TO_BLOOD_GROUP[donorRaw];
  const recipientBg = LABEL_TO_BLOOD_GROUP[recipientRaw];

  if (!donorBg || !recipientBg) {
    return NextResponse.json({ error: "Invalid blood group." }, { status: 400 });
  }

  const result = checkCompatibility(donorBg, recipientBg, component);
  return NextResponse.json({
    donor: BLOOD_GROUP_LABELS[donorBg],
    recipient: BLOOD_GROUP_LABELS[recipientBg],
    component,
    ...result,
    disclaimer: MEDICAL_DISCLAIMER,
  });
}
