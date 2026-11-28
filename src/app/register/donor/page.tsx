"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useToast } from "@/components/ToastProvider";
import { UserPlus, MapPin, ShieldCheck } from "lucide-react";

const BLOOD_GROUPS = [
  { value: "A_POS", label: "A+" },
  { value: "A_NEG", label: "A-" },
  { value: "B_POS", label: "B+" },
  { value: "B_NEG", label: "B-" },
  { value: "AB_POS", label: "AB+" },
  { value: "AB_NEG", label: "AB-" },
  { value: "O_POS", label: "O+" },
  { value: "O_NEG", label: "O-" },
];

export default function DonorRegisterPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    age: "25",
    gender: "Male",
    phone: "",
    email: "",
    password: "",
    bloodGroup: "O_POS",
    currentAddress: "",
    permanentAddress: "",
    city: "",
    state: "",
    pincode: "",
    medicalHistorySummary: "No major chronic illness or recent surgeries",
    existingConditions: "None",
    medicationDetails: "None",
    personalHabits: "Non-smoker",
    lastDonationDate: "",
    emergencyContactNumber: "",
    profilePhotoUrl: "",
    locationSharingPermission: false,
    privacyConsent: false,
  });

  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);

  const handleToggleLocation = (checked: boolean) => {
    setForm((prev) => ({ ...prev, locationSharingPermission: checked }));
    if (checked && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
          notify("Browser GPS location captured with your explicit consent.", "success");
        },
        () => {
          notify("Could not read browser GPS location. You can update it later in your dashboard.", "info");
        }
      );
    } else if (!checked) {
      setCoords(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.privacyConsent) {
      notify("You must accept the privacy consent to register.", "error");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register/donor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          age: Number(form.age),
          latitude: coords?.latitude ?? null,
          longitude: coords?.longitude ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Registration failed.", "error");
        return;
      }
      notify("Donor account created! Redirecting to your Donor Dashboard.", "success");
      router.push("/donor/dashboard");
      router.refresh();
    } catch {
      notify("Network error during registration.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card">
          <div className="border-b border-slate-100 pb-5 mb-6">
            <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-800">
              VOLUNTEER BLOOD DONOR
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">
              Donor Registration
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Complete your personal, medical, and consent details. Medical eligibility will be verified by an authorized hospital clinician.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Personal & Account Info */}
            <section className="space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                1. Personal & Account Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    placeholder="e.g. Arjun Mehta"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Age (18-65) *</label>
                    <input
                      type="number"
                      min={18}
                      max={65}
                      required
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    placeholder="donor@example.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    placeholder="+919820000000"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 8 chars) *</label>
                  <input
                    type="password"
                    minLength={8}
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group *</label>
                  <select
                    value={form.bloodGroup}
                    onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white font-semibold text-red-900"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg.value} value={bg.value}>
                        {bg.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact Number *</label>
                  <input
                    required
                    value={form.emergencyContactNumber}
                    onChange={(e) => setForm({ ...form, emergencyContactNumber: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    placeholder="+919800000000"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Profile Photo URL (optional)</label>
                  <input
                    value={form.profilePhotoUrl}
                    onChange={(e) => setForm({ ...form, profilePhotoUrl: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    placeholder="https://..."
                  />
                </div>
              </div>
            </section>

            {/* Addresses */}
            <section className="space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                2. Current & Permanent Address
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Current Address *</label>
                  <input
                    required
                    value={form.currentAddress}
                    onChange={(e) => setForm({ ...form, currentAddress: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Permanent Address *</label>
                  <input
                    required
                    value={form.permanentAddress}
                    onChange={(e) => setForm({ ...form, permanentAddress: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                    <input
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                      placeholder="Mumbai"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                    <input
                      required
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                      placeholder="Maharashtra"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode *</label>
                    <input
                      required
                      value={form.pincode}
                      onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                      placeholder="400018"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Medical History */}
            <section className="space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                3. Confidential Medical Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Medical History Summary *</label>
                  <textarea
                    rows={2}
                    required
                    value={form.medicalHistorySummary}
                    onChange={(e) => setForm({ ...form, medicalHistorySummary: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Existing Medical Conditions</label>
                  <input
                    value={form.existingConditions}
                    onChange={(e) => setForm({ ...form, existingConditions: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Medication Details</label>
                  <input
                    value={form.medicationDetails}
                    onChange={(e) => setForm({ ...form, medicationDetails: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Personal Habits</label>
                  <input
                    value={form.personalHabits}
                    onChange={(e) => setForm({ ...form, personalHabits: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last Blood Donation Date (optional)</label>
                  <input
                    type="date"
                    value={form.lastDonationDate}
                    onChange={(e) => setForm({ ...form, lastDonationDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </section>

            {/* Consents */}
            <section className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-3">
              <label className="flex items-start gap-3 text-sm text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.locationSharingPermission}
                  onChange={(e) => handleToggleLocation(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-red-800"
                />
                <span>
                  <strong className="flex items-center gap-1.5 text-slate-900">
                    <MapPin className="h-4 w-4 text-blue-700" />
                    Enable Live Location Sharing (Optional, Consent-Based)
                  </strong>
                  <span className="text-xs text-slate-600">
                    Only shared with authorized hospital staff while you have sharing enabled. Never tracked secretly in the background.
                    {coords && (
                      <span className="ml-1 font-semibold text-emerald-700">
                        (Captured: {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)})
                      </span>
                    )}
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 text-sm text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.privacyConsent}
                  onChange={(e) => setForm({ ...form, privacyConsent: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-red-800"
                />
                <span>
                  <strong className="flex items-center gap-1.5 text-slate-900">
                    <ShieldCheck className="h-4 w-4 text-red-800" />
                    Mandatory Privacy & Medical Data Consent *
                  </strong>
                  <span className="text-xs text-slate-600">
                    I consent to secure storage of my medical and contact details for verified hospital blood donation matching. Final eligibility requires clinician review.
                  </span>
                </span>
              </label>
            </section>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <p className="text-xs text-slate-500">
                Already registered?{" "}
                <Link href="/login" className="font-bold text-red-800 hover:underline">
                  Sign in here
                </Link>
              </p>
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-red-800 px-8 py-3 text-sm font-bold text-white hover:bg-red-900 disabled:opacity-60 shadow-md"
              >
                <UserPlus className="h-4 w-4" />
                {loading ? "Registering..." : "Complete Donor Registration"}
              </button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
