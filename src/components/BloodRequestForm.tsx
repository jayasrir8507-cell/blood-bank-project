"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "./ToastProvider";
import { Siren, Send } from "lucide-react";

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

export function BloodRequestForm({ defaultEmergency = "NORMAL" }: { defaultEmergency?: "CRITICAL" | "HIGH" | "NORMAL" }) {
  const router = useRouter();
  const { notify } = useToast();
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    patientName: "",
    requiredBloodGroup: "A_POS",
    bloodComponent: "RBC",
    requiredUnits: "2",
    hospitalId: "",
    branchId: "",
    hospitalName: "",
    hospitalBranch: "",
    hospitalAddress: "",
    city: "",
    emergencyLevel: defaultEmergency,
    requiredDate: new Date(Date.now() + 86400_000).toISOString().slice(0, 16),
    contactInfo: "",
    additionalNotes: "",
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/patient/profile").then((r) => r.json()),
      fetch("/api/hospitals/public").then((r) => r.json()),
    ]).then(([pJson, hJson]) => {
      const list = hJson.hospitals || [];
      setHospitals(list);
      const firstHosp = list[0];
      const firstBranch = firstHosp?.branches?.[0];
      setForm((prev) => ({
        ...prev,
        patientName: pJson.patient?.fullName || "",
        requiredBloodGroup: pJson.patient?.bloodGroup || "A_POS",
        contactInfo: pJson.patient?.emergencyContact || pJson.patient?.user?.phone || "",
        hospitalId: firstHosp?.id || "",
        branchId: firstBranch?.id || "",
        hospitalName: firstHosp?.name || "",
        hospitalBranch: firstBranch?.branchName || "",
        hospitalAddress: firstBranch?.address || "",
        city: firstBranch?.city || "",
      }));
    });
  }, []);

  const handleBranchChange = (branchId: string) => {
    for (const h of hospitals) {
      const b = h.branches?.find((x: any) => x.id === branchId);
      if (b) {
        setForm((prev) => ({
          ...prev,
          hospitalId: h.id,
          branchId: b.id,
          hospitalName: h.name,
          hospitalBranch: b.branchName,
          hospitalAddress: b.address,
          city: b.city,
        }));
        break;
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/patient/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          requiredUnits: Number(form.requiredUnits),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Could not submit request.", "error");
        return;
      }
      notify("Blood request submitted! Awaiting hospital verification.", "success");
      router.push("/patient/requests");
      router.refresh();
    } catch {
      notify("Network error submitting blood request.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {form.emergencyLevel === "CRITICAL" && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-center gap-3 text-red-900">
          <Siren className="h-5 w-5 text-red-700 shrink-0" />
          <p className="text-xs font-semibold">
            CRITICAL Emergency Request: Hospital management will receive a priority alert to verify clinical urgency and trigger immediate AI donor matching.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Name *</label>
          <input
            required
            value={form.patientName}
            onChange={(e) => setForm({ ...form, patientName: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Level *</label>
          <select
            value={form.emergencyLevel}
            onChange={(e) => setForm({ ...form, emergencyLevel: e.target.value as any })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white font-semibold"
          >
            <option value="CRITICAL">CRITICAL (Immediate Life Threat)</option>
            <option value="HIGH">HIGH (Urgent Within Hours)</option>
            <option value="NORMAL">NORMAL (Scheduled Procedure)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Required Blood Group *</label>
          <select
            value={form.requiredBloodGroup}
            onChange={(e) => setForm({ ...form, requiredBloodGroup: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white font-bold text-red-800"
          >
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg.value} value={bg.value}>{bg.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Component *</label>
          <select
            value={form.bloodComponent}
            onChange={(e) => setForm({ ...form, bloodComponent: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
          >
            <option value="RBC">Red Blood Cells (RBC)</option>
            <option value="PLASMA">Fresh Frozen Plasma (FFP)</option>
            <option value="PLATELETS">Platelets</option>
            <option value="WHOLE_BLOOD">Whole Blood</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Required Units (1-20) *</label>
          <input
            type="number"
            min={1}
            max={20}
            required
            value={form.requiredUnits}
            onChange={(e) => setForm({ ...form, requiredUnits: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Required Date & Time *</label>
          <input
            type="datetime-local"
            required
            value={form.requiredDate}
            onChange={(e) => setForm({ ...form, requiredDate: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Hospital & Branch *</label>
          <select
            required
            value={form.branchId}
            onChange={(e) => handleBranchChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
          >
            {hospitals.map((h) =>
              h.branches?.map((b: any) => (
                <option key={b.id} value={b.id}>
                  {h.name} — {b.branchName} ({b.city})
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Hospital Address</label>
          <input
            required
            value={form.hospitalAddress}
            onChange={(e) => setForm({ ...form, hospitalAddress: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-slate-50"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
          <input
            required
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-slate-50"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Information *</label>
          <input
            required
            value={form.contactInfo}
            onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
            placeholder="+919830000299"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Clinical Notes</label>
          <textarea
            rows={3}
            value={form.additionalNotes}
            onChange={(e) => setForm({ ...form, additionalNotes: e.target.value })}
            placeholder="Ward/ICU details, attending doctor reference, urgency context..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white shadow-sm disabled:opacity-60 ${
          form.emergencyLevel === "CRITICAL"
            ? "bg-red-800 hover:bg-red-900"
            : "bg-blue-700 hover:bg-blue-800"
        }`}
      >
        <Send className="h-4 w-4" />
        {submitting ? "Submitting Request..." : "Submit Blood Request for Hospital Verification"}
      </button>
    </form>
  );
}
