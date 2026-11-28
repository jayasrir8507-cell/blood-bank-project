"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useToast } from "@/components/ToastProvider";
import { LogIn, HeartHandshake, UserCheck, Building2, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [role, setRole] = useState<"DONOR" | "PATIENT">("DONOR");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Sign in failed", "error");
        return;
      }
      notify("Signed in successfully", "success");
      router.push(role === "DONOR" ? "/donor/dashboard" : "/patient/dashboard");
      router.refresh();
    } catch {
      notify("Network error while signing in.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (targetRole: "DONOR" | "PATIENT") => {
    setRole(targetRole);
    setEmail(
      targetRole === "DONOR"
        ? "donor.arjun@demo-bloodbank.local"
        : "patient.aarav@demo-bloodbank.local"
    );
    setPassword("DemoPass@2026");
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-card space-y-6">
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl font-extrabold text-slate-900">Sign In to PulseAI</h1>
            <p className="text-sm text-slate-500">Access your Donor or Patient portal</p>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setRole("DONOR")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                role === "DONOR" ? "bg-white text-red-800 shadow-sm" : "text-slate-600"
              }`}
            >
              <HeartHandshake className="h-4 w-4" />
              Blood Donor
            </button>
            <button
              type="button"
              onClick={() => setRole("PATIENT")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                role === "PATIENT" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"
              }`}
            >
              <UserCheck className="h-4 w-4" />
              Patient / Recipient
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-red-800 focus:outline-none focus:ring-1 focus:ring-red-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-red-800 focus:outline-none focus:ring-1 focus:ring-red-800"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-800 py-3 text-sm font-bold text-white hover:bg-red-900 disabled:opacity-60 transition-colors"
            >
              <LogIn className="h-4 w-4" />
              {loading ? "Signing in..." : `Sign In as ${role === "DONOR" ? "Donor" : "Patient"}`}
            </button>
          </form>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Quick Demo Credentials
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fillDemo("DONOR")}
                className="flex-1 rounded-lg border border-red-200 bg-red-50 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
              >
                Fill Demo Donor
              </button>
              <button
                type="button"
                onClick={() => fillDemo("PATIENT")}
                className="flex-1 rounded-lg border border-blue-200 bg-blue-50 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100"
              >
                Fill Demo Patient
              </button>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2 text-center text-xs text-slate-600">
            <p>
              New here?{" "}
              <Link href="/register/donor" className="font-bold text-red-800 hover:underline">
                Register as Donor
              </Link>{" "}
              or{" "}
              <Link href="/register/patient" className="font-bold text-blue-700 hover:underline">
                Register as Patient
              </Link>
            </p>
            <Link
              href="/hospital/login"
              className="inline-flex items-center gap-1.5 font-bold text-blue-700 hover:underline pt-1"
            >
              <Building2 className="h-3.5 w-3.5" />
              Hospital Management Biometric Portal
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
