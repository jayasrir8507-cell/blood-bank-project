"use client";

import React, { useEffect, useState } from "react";
import { startRegistration, browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { HospitalShell } from "@/components/HospitalShell";
import { useToast } from "@/components/ToastProvider";
import { Fingerprint, ShieldCheck, AlertTriangle } from "lucide-react";

export default function HospitalBiometricPage() {
  const { notify } = useToast();
  const [staff, setStaff] = useState<any>(null);
  const [biometricVerified, setBiometricVerified] = useState(false);
  const [deviceName, setDeviceName] = useState("Hospital Workstation Passkey");
  const [supported, setSupported] = useState(false);

  const load = () =>
    fetch("/api/hospital/profile")
      .then((r) => r.json())
      .then((j) => {
        setStaff(j.staff);
        setBiometricVerified(Boolean(j.biometricVerified));
      });

  useEffect(() => {
    setSupported(browserSupportsWebAuthn());
    load();
  }, []);

  const enrollPasskey = async () => {
    try {
      const optRes = await fetch("/api/hospital/webauthn/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "options" }),
      });
      const optJson = await optRes.json();
      if (!optRes.ok) {
        notify(optJson.error || "Failed to generate WebAuthn options.", "error");
        return;
      }

      const attestation = await startRegistration({ optionsJSON: optJson.options });
      const verRes = await fetch("/api/hospital/webauthn/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", response: attestation, deviceName }),
      });
      const verJson = await verRes.json();
      if (!verRes.ok) {
        notify(verJson.error || "Verification failed.", "error");
        return;
      }
      notify("WebAuthn Passkey registered in PostgreSQL!", "success");
      load();
    } catch (err: any) {
      notify(err?.message || "Biometric hardware unavailable or prompt cancelled.", "error");
    }
  };

  if (!staff) return <div className="p-8 text-sm text-slate-500">Loading biometric settings...</div>;

  const creds = staff.user?.webAuthnCredentials || [];

  return (
    <HospitalShell staffName={staff.fullName} branchLabel={staff.branch?.branchName}>
      <div className="max-w-3xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Fingerprint className="h-6 w-6 text-blue-700" />
              <h1 className="text-2xl font-extrabold text-slate-900">WebAuthn Biometric Passkeys</h1>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                biometricVerified ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"
              }`}
            >
              {biometricVerified ? "Session Verified" : "Dev Fallback Session"}
            </span>
          </div>

          {!supported && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
              Browser WebAuthn API is unavailable in this context. Use HTTPS or localhost with a platform authenticator.
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder="Passkey Label"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <button
              onClick={enrollPasskey}
              disabled={!supported}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <Fingerprint className="h-4 w-4" /> Register New Passkey
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-3">
          <h2 className="text-base font-bold text-slate-900">Registered Credentials ({creds.length})</h2>
          {creds.length === 0 ? (
            <p className="text-sm text-slate-500">No WebAuthn passkeys registered yet for this account.</p>
          ) : (
            <div className="space-y-2.5">
              {creds.map((c: any) => (
                <div key={c.id} className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      {c.deviceName || "Passkey"}
                    </p>
                    <p className="text-slate-500 font-mono">ID: {c.credentialId.slice(0, 24)}...</p>
                  </div>
                  <div className="text-right text-slate-500">
                    <p>Type: {c.deviceType || "singleDevice"}</p>
                    <p>Added: {new Date(c.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </HospitalShell>
  );
}
