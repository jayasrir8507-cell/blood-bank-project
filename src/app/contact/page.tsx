import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Phone, Mail, MapPin, Clock } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-3">
          <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-800">
            SUPPORT & HOSPITAL ONBOARDING
          </span>
          <h1 className="text-4xl font-extrabold text-slate-900">Contact PulseAI Blood Bank</h1>
          <p className="text-slate-600 max-w-2xl">
            For emergency blood requests, please register or log in as a Patient and submit a
            CRITICAL request directly to your nearest hospital branch for immediate verification.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Demo Network Coordination Desk</h2>
            <div className="space-y-3 text-sm text-slate-600">
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-red-800" /> +91 22 4000 1100 (PulseCare Mumbai Central DEMO)
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-blue-700" /> bloodbank@pulsecare.demo-bloodbank.local
              </p>
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-red-800" /> 142 Dr. Annie Besant Road, Worli, Mumbai 400018
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-emerald-700" /> 24/7 Emergency Blood Bank Triage
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-6 space-y-3">
            <h2 className="text-lg font-bold text-blue-950">Demo Accounts Quick Access</h2>
            <p className="text-sm text-blue-900">
              All seeded accounts use password <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">DemoPass@2026</code>:
            </p>
            <ul className="text-xs text-blue-900 space-y-1.5">
              <li><strong>Donor:</strong> donor.arjun@demo-bloodbank.local</li>
              <li><strong>Patient:</strong> patient.aarav@demo-bloodbank.local</li>
              <li><strong>Hospital Branch ID:</strong> HOSP-MUM-01</li>
              <li><strong>Hospital Staff Email:</strong> admin.mumbai@demo-bloodbank.local</li>
            </ul>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
