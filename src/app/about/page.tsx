import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MedicalDisclaimerBanner } from "@/components/UiBadges";
import { HeartPulse, ShieldCheck, Users, Database } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-4">
          <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-800">
            ABOUT PULSEAI BLOOD BANK
          </span>
          <h1 className="text-4xl font-extrabold text-slate-900">
            Clinical-First AI Coordination for Blood Donation
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            PulseAI Online Blood Bank bridges the gap between volunteer blood donors, patients
            in urgent need, and hospital blood banks. Every workflow is built around medical
            accountability, explicit donor consent, and real-time operational clarity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: <HeartPulse className="h-6 w-6 text-red-800" />,
              title: "Three Dedicated Portals",
              desc: "Tailored workspaces for Donors, Patients/Recipients, and Hospital Management teams.",
            },
            {
              icon: <ShieldCheck className="h-6 w-6 text-blue-700" />,
              title: "Strict Medical Oversight",
              desc: "Only authorized hospital clinicians clear donor eligibility and verify blood requests.",
            },
            {
              icon: <Database className="h-6 w-6 text-red-800" />,
              title: "Full Audit Traceability",
              desc: "PostgreSQL-backed immutable audit logs record every staff access to donor data.",
            },
          ].map((card) => (
            <div key={card.title} className="rounded-2xl border border-slate-200 p-6 bg-slate-50/50">
              <div className="mb-3">{card.icon}</div>
              <h2 className="text-base font-bold text-slate-900">{card.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{card.desc}</p>
            </div>
          ))}
        </div>

        <MedicalDisclaimerBanner />

        <div className="rounded-2xl border border-slate-200 p-6 bg-white shadow-card flex items-start gap-4">
          <Users className="h-6 w-6 text-blue-700 shrink-0 mt-1" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">Privacy & Consent Commitment</h2>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              Donors never experience hidden background tracking. Live geolocation is captured
              strictly when the donor enables consent in the active browser session, and medical
              histories are encrypted and restricted to authenticated, WebAuthn-verified hospital staff.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
