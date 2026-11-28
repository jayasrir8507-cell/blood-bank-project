import React from "react";
import Link from "next/link";
import { HeartPulse, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-white">
              <HeartPulse className="h-6 w-6 text-red-400" />
              <span className="text-lg font-bold">PulseAI Online Blood Bank</span>
            </div>
            <p className="mt-3 max-w-md text-sm text-slate-400 leading-relaxed">
              Connecting Blood Donors, Hospitals and Patients. Saving Lives Together with
              transparent, explainable AI-assisted donor prioritization, consent-first
              location sharing, and WebAuthn-secured hospital operations.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Medical decisions & crossmatching remain strictly with licensed clinicians.
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-white">About Us</Link></li>
              <li><Link href="/how-it-works" className="hover:text-white">How AI Matching Works</Link></li>
              <li><Link href="/register/donor" className="hover:text-white">Donor Registration</Link></li>
              <li><Link href="/register/patient" className="hover:text-white">Patient Registration</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Portals</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/login" className="hover:text-white">Donor & Patient Login</Link></li>
              <li><Link href="/hospital/login" className="hover:text-white">Hospital Biometric Portal</Link></li>
              <li><Link href="/contact" className="hover:text-white">24/7 Support & Contact</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-2">
          <p>© {new Date().getFullYear()} PulseAI Online Blood Bank Application. Demo Healthcare Platform.</p>
          <p>AI-Assisted Rule-Based Prioritization • PostgreSQL + Prisma + FastAPI</p>
        </div>
      </div>
    </footer>
  );
}
