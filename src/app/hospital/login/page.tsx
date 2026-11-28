"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { startAuthentication, startRegistration, browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useToast } from "@/components/ToastProvider";
import { Building2, KeyRound, Fingerprint, ShieldCheck, AlertTriangle } from "lucide-react";

export default function HospitalLoginPage() {
  const router = useRouter();
  const { notify } = useToast();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [branchCode, setBranchCode] = useState("HOSP-MUM-01");
  const [email, setEmail] = useState("admin.mumbai@demo-bloodbank.local");
  const [password, setPassword] = useState("DemoPass@2026");
  const [staffInfo, setStaffInfo] = useState<any>(null);
  const [hasCredentials, setHasCredentials] = useState(false);
  const [webAuthnSupported, setWebAuthnSupported] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setWebAuthnSupported(browserSupportsWebAuthn());
  }, []);

  const handleBranchStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchCode.trim()) {
      notify("Enter your Hospital Branch ID.", "error");
      return;
    }
    setStep(2);
  };

  const handlePasswordStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/hospital/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branchCode, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Invalid hospital branch or staff credentials.", "error");
        return;
      }
      setStaffInfo(data.staff);
      setHasCredentials(Boolean(data.hasCredentials));
      setStep(3);
      notify("Branch & password verified. Complete Step 3: WebAuthn verification.", "success");
    } catch {
      notify("Network error during hospital authentication.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleWebAuthnVerify = async () => {
    setLoading(true);
    try {
      const optRes = await fetch("/api/hospital/webauthn/authenticate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "options" }),
      });
      const optData = await optRes.json();
      if (!optRes.ok) {
        notify(optData.error || "Failed to generate WebAuthn challenge.", "error");
        return;
      }

      const assertion = await startAuthentication({ optionsJSON: optData.options });

      const verRes = await fetch("/api/hospital/webauthn/authenticate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", response: assertion }),
      });
      const verData = await verRes.json();
      if (!verRes.ok) {
        notify(verData.error || "Biometric verification failed.", "error");
        return;
      }

      notify("Biometric Passkey verified! Accessing Hospital Dashboard.", "success");
      router.push("/hospital/dashboard");
      router.refresh();
    } catch (err: any) {
      notify(err?.message || "WebAuthn biometric prompt was cancelled or unavailable.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollPasskeyAndEnter = async () => {
    setLoading(true);
    try {
      const optRes = await fetch("/api/hospital/webauthn/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "options" }),
      });
      const optData = await optRes.json();
      if (!optRes.ok) {
        notify(optData.error || "Could not start passkey registration.", "error");
        return;
      }

      const attestation = await startRegistration({ optionsJSON: optData.options });

      const verRes = await fetch("/api/hospital/webauthn/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          response: attestation,
          deviceName: "Primary Hospital Passkey",
        }),
      });
      if (!verRes.ok) {
        notify("Passkey verification failed.", "error");
        return;
      }

      notify("WebAuthn Passkey enrolled! Verifying session...", "success");
      setHasCredentials(true);
      await handleWebAuthnVerify();
    } catch (err: any) {
      notify(err?.message || "Hardware biometric authenticator unavailable on this browser.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDevFallback = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/hospital/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branchCode, email, password, devFallbackConfirm: true }),
      });
      if (res.ok) {
        notify("Entered Hospital Portal via audited development fallback (no biometric hardware).", "info");
        router.push("/hospital/dashboard");
        router.refresh();
      } else {
        const d = await res.json();
        notify(d.error || "Fallback login failed.", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-card space-y-6">
          <div className="text-center space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
              <Building2 className="h-3.5 w-3.5" /> HOSPITAL MANAGEMENT PORTAL
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Multi-Factor Branch & Biometric Login
            </h1>
            <p className="text-xs text-slate-500">
              Step {step} of 3 • Branch Authentication → Password → WebAuthn Passkey
            </p>
          </div>

          {/* Stepper */}
          <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
            <div className={`rounded-lg py-2 ${step >= 1 ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-400"}`}>
              1. Branch ID
            </div>
            <div className={`rounded-lg py-2 ${step >= 2 ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-400"}`}>
              2. Staff Password
            </div>
            <div className={`rounded-lg py-2 ${step >= 3 ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-400"}`}>
              3. WebAuthn
            </div>
          </div>

          {step === 1 && (
            <form onSubmit={handleBranchStep} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hospital Branch ID *
                </label>
                <input
                  required
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
                  placeholder="e.g. HOSP-MUM-01"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Demo Branch IDs: <code>HOSP-MUM-01</code>, <code>HOSP-PUN-01</code>, <code>HOSP-BLR-01</code>
                </p>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800"
              >
                Continue to Staff Authentication
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handlePasswordStep} className="space-y-4">
              <div className="rounded-xl bg-blue-50 px-3.5 py-2 text-xs text-blue-900 font-semibold">
                Branch Selected: {branchCode}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Staff Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-slate-300 px-4 py-3 text-xs font-bold text-slate-700"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  <KeyRound className="h-4 w-4" />
                  {loading ? "Verifying..." : "Verify Password & Proceed"}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  Authenticated: {staffInfo?.fullName}
                </p>
                <p>{staffInfo?.hospitalName} — {staffInfo?.branchName}</p>
              </div>

              {!webAuthnSupported && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    WebAuthn platform authenticator is not supported or available in this browser environment.
                  </span>
                </div>
              )}

              {hasCredentials ? (
                <button
                  onClick={handleWebAuthnVerify}
                  disabled={loading || !webAuthnSupported}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <Fingerprint className="h-5 w-5" />
                  {loading ? "Waiting for Biometric Prompt..." : "Verify Registered WebAuthn Passkey"}
                </button>
              ) : (
                <div className="space-y-3">
                  <button
                    onClick={handleEnrollPasskeyAndEnter}
                    disabled={loading || !webAuthnSupported}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    <Fingerprint className="h-5 w-5" />
                    {loading ? "Enrolling Passkey..." : "Register & Verify WebAuthn Passkey"}
                  </button>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                    <p className="text-xs text-slate-600">
                      <strong>No Biometric Hardware Available (Development Mode)?</strong> If your device lacks Windows Hello / Touch ID / Security Key, you can proceed via an audited development fallback (recorded in Hospital Audit Logs):
                    </p>
                    <button
                      onClick={handleDevFallback}
                      disabled={loading}
                      className="w-full rounded-lg border border-slate-300 bg-white py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
                    >
                      Proceed with Audited Development Fallback
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
