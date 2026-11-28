import React from "react";
import Link from "next/link";
import {
  HeartPulse,
  ShieldCheck,
  BrainCircuit,
  MapPin,
  BellRing,
  Fingerprint,
  Activity,
  CheckCircle2,
  ArrowRight,
  Building2,
  UserPlus,
  Droplets,
  Clock,
  Lock,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MedicalDisclaimerBanner } from "@/components/UiBadges";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-red-50 via-white to-blue-50 border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-red-100/90 px-4 py-1.5 text-xs font-semibold text-red-900 ring-1 ring-red-200">
                <BrainCircuit className="h-4 w-4 text-red-700" />
                AI-Powered Online Blood Bank & Intelligent Donor Matching
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Connecting Blood Donors, Hospitals and Patients.{" "}
                <span className="text-red-800">Saving Lives Together.</span>
              </h1>

              <p className="text-lg text-slate-600 max-w-2xl leading-relaxed">
                A clinical-grade healthcare platform empowering hospitals to locate, prioritize,
                and alert compatible, medically cleared blood donors in real time using
                explainable AI matching, consent-first GPS mapping, and WebAuthn biometric security.
              </p>

              <div className="flex flex-wrap gap-3.5 pt-2">
                <Link
                  href="/register/donor"
                  className="inline-flex items-center gap-2 rounded-xl bg-red-800 px-6 py-3.5 text-sm font-bold text-white shadow-md hover:bg-red-900 transition-all"
                >
                  <UserPlus className="h-4 w-4" />
                  Become a Donor
                </Link>
                <Link
                  href="/register/patient"
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-red-800 bg-white px-6 py-3.5 text-sm font-bold text-red-800 hover:bg-red-50 transition-all"
                >
                  <Droplets className="h-4 w-4" />
                  Request Blood
                </Link>
                <Link
                  href="/hospital/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3.5 text-sm font-bold text-white shadow-md hover:bg-blue-800 transition-all"
                >
                  <Building2 className="h-4 w-4" />
                  Hospital Login
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg">
                <div className="rounded-xl bg-white/90 border border-slate-200 p-3 shadow-sm">
                  <p className="text-xl font-extrabold text-red-800">8 Types</p>
                  <p className="text-xs text-slate-500">RBC, Plasma, Platelets</p>
                </div>
                <div className="rounded-xl bg-white/90 border border-slate-200 p-3 shadow-sm">
                  <p className="text-xl font-extrabold text-blue-700">Explainable</p>
                  <p className="text-xs text-slate-500">Transparent AI Scores</p>
                </div>
                <div className="rounded-xl bg-white/90 border border-slate-200 p-3 shadow-sm">
                  <p className="text-xl font-extrabold text-emerald-700">WebAuthn</p>
                  <p className="text-xs text-slate-500">Biometric Hospital Auth</p>
                </div>
              </div>
            </div>

            {/* Live AI Match Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-blue-50 flex items-center justify-center text-blue-700">
                      <BrainCircuit className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">AI Donor Matching Preview</p>
                      <p className="text-xs text-slate-500">Post Mandatory Clinical Screening</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-800">
                    CRITICAL • A+ RBC
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl border border-red-100 bg-red-50/40 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="h-7 w-7 rounded-lg bg-red-800 text-white text-xs font-bold flex items-center justify-center">
                          O+
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-900">Rank #1 • Verified Donor</p>
                          <p className="text-xs text-slate-500">2.4 km away • Cleared • Available</p>
                        </div>
                      </div>
                      <span className="text-lg font-extrabold text-red-800">94.8%</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Recommended because donor passes preliminary RBC compatibility screening,
                      has medical eligibility cleared by staff, is marked Available, and is 2.4 km from the hospital.
                    </p>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 text-center text-[11px]">
                    <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                      <p className="font-bold text-slate-800">30%</p>
                      <p className="text-slate-500">Avail.</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                      <p className="font-bold text-slate-800">25%</p>
                      <p className="text-slate-500">Dist.</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                      <p className="font-bold text-slate-800">25%</p>
                      <p className="text-slate-500">Elig.</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                      <p className="font-bold text-slate-800">10%</p>
                      <p className="text-slate-500">Will.</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                      <p className="font-bold text-slate-800">10%</p>
                      <p className="text-slate-500">Resp.</p>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
                  Operational ranking only. Crossmatching and final transfusion decisions remain strictly with hospital clinicians.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT THE APPLICATION */}
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 className="text-sm font-bold uppercase tracking-wider text-red-800">
              About the Application
            </h2>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              Built for Rapid, Verified Emergency Blood Coordination
            </p>
            <p className="mt-4 text-slate-600 leading-relaxed">
              During medical emergencies, searching through static spreadsheets or unverified
              lists wastes critical minutes. PulseAI Blood Bank unifies voluntary donors,
              patients, and hospital blood banks into one audited workflow—verifying every
              request clinically before alerting eligible nearby donors.
            </p>
          </div>
          <div className="mt-8">
            <MedicalDisclaimerBanner />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-16 bg-slate-50 border-y border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-sm font-bold uppercase tracking-wider text-blue-700">How It Works</h2>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              Clinician-Verified Workflow from Request to Donation
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: "01",
                title: "Patient Submits Request",
                desc: "Patients submit blood group, component (RBC, Plasma, Platelets), units, and emergency severity.",
                icon: <Droplets className="h-6 w-6 text-red-800" />,
              },
              {
                step: "02",
                title: "Hospital Verifies Request",
                desc: "Authenticated hospital staff verify clinical need before any donor is notified.",
                icon: <ShieldCheck className="h-6 w-6 text-blue-700" />,
              },
              {
                step: "03",
                title: "AI Ranks Eligible Donors",
                desc: "Compatibility & eligibility hard filters run first; transparent weights rank nearby available donors.",
                icon: <BrainCircuit className="h-6 w-6 text-red-800" />,
              },
              {
                step: "04",
                title: "Alert & Live Response",
                desc: "Hospitals dispatch invitations; donors accept or decline in real time with full audit logging.",
                icon: <BellRing className="h-6 w-6 text-blue-700" />,
              },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                <div className="flex items-center justify-between mb-4">
                  <div className="h-11 w-11 rounded-xl bg-red-50 flex items-center justify-center">
                    {item.icon}
                  </div>
                  <span className="text-xs font-extrabold text-slate-400">STEP {item.step}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI-BASED DONOR MATCHING & KEY FEATURES */}
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-red-800">
                AI-Based Donor Matching
              </h2>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                Transparent Rule-Based Prioritization, Zero Black Boxes
              </p>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Our FastAPI + Scikit-learn/Pandas/NumPy engine strictly separates mandatory
                clinical filters from operational scoring. Blood compatibility and medical
                clearance are never overridden by AI weights.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                {[
                  "Mandatory Hard Filters: Component-specific ABO/Rh screening (RBC, Plasma, Platelets, Whole Blood) + Staff Medical Clearance + 90-day donation interval.",
                  "Transparent Weighted Score: Availability (30%), Proximity (25%), Eligibility Verification (25%), Willingness (10%), Response History (10%).",
                  "Database-Grounded Explanations: Every recommended donor displays the exact factual reason for their rank.",
                ].map((txt) => (
                  <li key={txt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  title: "Consent-First Live Maps",
                  desc: "Leaflet + OpenStreetMap radius search that reveals coordinates only when donors grant explicit consent.",
                  icon: <MapPin className="h-5 w-5 text-red-800" />,
                },
                {
                  title: "WebAuthn Biometrics",
                  desc: "Real FIDO2/Passkey cryptographic verification for hospital management portals alongside Branch ID + Password.",
                  icon: <Fingerprint className="h-5 w-5 text-blue-700" />,
                },
                {
                  title: "Immutable Audit Logs",
                  desc: "Every hospital view of donor medical history, AI matching run, and invitation is logged with staff & reason.",
                  icon: <Lock className="h-5 w-5 text-red-800" />,
                },
                {
                  title: "Real-Time Analytics",
                  desc: "Live blood group inventory distribution, donor readiness charts, and emergency response tracking.",
                  icon: <Activity className="h-5 w-5 text-blue-700" />,
                },
              ].map((feat) => (
                <div key={feat.title} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
                  <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center mb-3">
                    {feat.icon}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{feat.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* EMERGENCY BLOOD DONATION + WHY CHOOSE US */}
      <section className="py-16 bg-red-900 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-red-800 px-3 py-1 text-xs font-semibold text-red-100">
                <Clock className="h-3.5 w-3.5" />
                Emergency Blood Donation Coordination
              </div>
              <h2 className="text-3xl font-extrabold">
                Why Choose PulseAI Blood Bank?
              </h2>
              <p className="text-red-100 max-w-2xl leading-relaxed">
                Designed around clinical safety, donor privacy, and high-speed emergency
                response. Hospitals get audited operational intelligence; donors retain full
                control over availability and location sharing; patients track every step transparently.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
              <Link
                href="/register/donor"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-red-900 hover:bg-red-50 transition-colors"
              >
                Register as Volunteer Donor
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/how-it-works"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-400 px-5 py-3 text-sm font-bold text-white hover:bg-red-800 transition-colors"
              >
                Explore Clinical Safeguards
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
