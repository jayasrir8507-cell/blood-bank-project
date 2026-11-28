import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MedicalDisclaimerBanner } from "@/components/UiBadges";
import { BrainCircuit, Filter, MapPin, CheckCircle } from "lucide-react";

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
        <div className="space-y-4">
          <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            ARCHITECTURE & WORKFLOW
          </span>
          <h1 className="text-4xl font-extrabold text-slate-900">
            How the AI-Assisted Donor Matching Engine Works
          </h1>
          <p className="text-lg text-slate-600">
            Our matching service pairs deterministic, medically reviewed compatibility rules with
            transparent operational ranking—never fabricating predictions or bypassing clinical checks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex items-center gap-2 text-red-800 font-bold">
              <Filter className="h-5 w-5" />
              Stage 1: Mandatory Clinical Hard Filters
            </div>
            <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
              <li>Component-specific blood group screening (RBC, Fresh Frozen Plasma, Platelets, Whole Blood).</li>
              <li>Medical clearance verified by an authorized hospital staff member (CLEARED only).</li>
              <li>Minimum donation interval enforced (default 90 days since last donation).</li>
              <li>Unavailable or deferred donors are excluded before scoring.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex items-center gap-2 text-blue-700 font-bold">
              <BrainCircuit className="h-5 w-5" />
              Stage 2: Transparent Weighted Ranking
            </div>
            <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
              <li><strong>Availability (30%)</strong>: Prioritizes donors marked Available right now.</li>
              <li><strong>Distance (25%)</strong>: Haversine proximity when donor GPS consent is active.</li>
              <li><strong>Eligibility Status (25%)</strong>: Verified clearance and interval compliance.</li>
              <li><strong>Willingness (10%) & Response History (10%)</strong>: Operational reliability.</li>
            </ul>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="h-5 w-5 text-red-800" />
            Stage 3: Hospital Review, Invitation & Donor Response
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-slate-700">
            <div className="rounded-xl bg-white p-4 border border-slate-200">
              <CheckCircle className="h-4 w-4 text-emerald-600 mb-2" />
              Hospital staff inspect ranked matches and database-grounded explanations.
            </div>
            <div className="rounded-xl bg-white p-4 border border-slate-200">
              <CheckCircle className="h-4 w-4 text-emerald-600 mb-2" />
              Selected donors receive instant in-app alerts (plus SMTP email if configured).
            </div>
            <div className="rounded-xl bg-white p-4 border border-slate-200">
              <CheckCircle className="h-4 w-4 text-emerald-600 mb-2" />
              Patients see live status updates as hospital staff coordinate collection.
            </div>
          </div>
        </div>

        <MedicalDisclaimerBanner />
      </main>
      <Footer />
    </div>
  );
}
