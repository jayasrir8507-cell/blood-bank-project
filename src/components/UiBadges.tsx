import React from "react";
import { ShieldAlert } from "lucide-react";

const BG_MAP: Record<string, string> = {
  A_POS: "A+",
  A_NEG: "A-",
  B_POS: "B+",
  B_NEG: "B-",
  AB_POS: "AB+",
  AB_NEG: "AB-",
  O_POS: "O+",
  O_NEG: "O-",
};

export function formatBloodGroup(bg: string): string {
  return BG_MAP[bg] || bg;
}

export function BloodGroupBadge({ bloodGroup }: { bloodGroup: string }) {
  return (
    <span className="inline-flex items-center justify-center rounded-lg bg-red-50 px-2.5 py-1 text-xs font-bold text-red-800 ring-1 ring-inset ring-red-200">
      {formatBloodGroup(bloodGroup)}
    </span>
  );
}

export function EmergencyBadge({ level }: { level: string }) {
  const styles: Record<string, string> = {
    CRITICAL: "bg-red-600 text-white ring-red-700",
    HIGH: "bg-amber-100 text-amber-900 ring-amber-300",
    NORMAL: "bg-blue-50 text-blue-800 ring-blue-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        styles[level] || styles.NORMAL
      }`}
    >
      {level}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    AVAILABLE: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    CLEARED: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    VERIFIED: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    ACCEPTED: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    COMPLETED: "bg-blue-50 text-blue-800 ring-blue-200",
    DONORS_INVITED: "bg-indigo-50 text-indigo-800 ring-indigo-200",
    MATCHING_IN_PROGRESS: "bg-purple-50 text-purple-800 ring-purple-200",
    PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
    PENDING_VERIFICATION: "bg-amber-50 text-amber-800 ring-amber-200",
    PENDING_HOSPITAL_VERIFICATION: "bg-amber-50 text-amber-800 ring-amber-200",
    INVITED: "bg-blue-50 text-blue-800 ring-blue-200",
    TEMPORARILY_UNAVAILABLE: "bg-slate-100 text-slate-700 ring-slate-300",
    NOT_ELIGIBLE_YET: "bg-red-50 text-red-800 ring-red-200",
    DEFERRED: "bg-red-50 text-red-800 ring-red-200",
    REJECTED: "bg-red-50 text-red-800 ring-red-200",
    CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        styles[status] || "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function MedicalDisclaimerBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`rounded-xl border border-blue-200 bg-blue-50/80 text-blue-950 ${
        compact ? "p-3 text-xs" : "p-4 text-sm"
      } flex items-start gap-3`}
    >
      <ShieldAlert className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold text-blue-900">Clinical Verification & AI Advisory Notice</p>
        <p className="mt-0.5 text-blue-800/90 leading-relaxed">
          AI donor matching scores represent operational prioritization only—not transfusion
          probability or clinical clearance. All blood compatibility screening, crossmatching,
          and donor medical eligibility decisions must be verified and approved by qualified
          hospital blood bank professionals.
        </p>
      </div>
    </div>
  );
}
