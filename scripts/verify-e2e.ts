import assert from "node:assert/strict";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const AI_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8001";

class CookieClient {
  private cookies = new Map<string, string>();

  async request(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (this.cookies.size > 0) {
      headers.set(
        "Cookie",
        Array.from(this.cookies.entries())
          .map(([k, v]) => `${k}=${v}`)
          .join("; ")
      );
    }
    const csrf = this.cookies.get("bloodbank_csrf");
    if (csrf && init.method && init.method !== "GET") {
      headers.set("x-csrf-token", csrf);
    }

    const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
    const setCookies = res.headers.getSetCookie?.() || [];
    for (const sc of setCookies) {
      const [pair] = sc.split(";");
      const idx = pair.indexOf("=");
      if (idx > 0) {
        this.cookies.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
      }
    }
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }
}

async function run() {
  console.log("0. Checking Public Pages Render (HTTP 200)...");
  for (const route of [
    "/",
    "/about",
    "/how-it-works",
    "/contact",
    "/login",
    "/register/donor",
    "/register/patient",
    "/hospital/login",
  ]) {
    const r = await fetch(`${BASE_URL}${route}`);
    assert.equal(r.status, 200, `Expected 200 for ${route}, got ${r.status}`);
  }

  console.log("1. Checking Python FastAPI AI Matching Service...");
  const aiHealth = await fetch(`${AI_URL}/health`).then((r) => r.json());
  assert.equal(aiHealth.status, "ok");
  assert.equal(aiHealth.ml_model_active, false);

  const compat = await fetch(`${AI_URL}/compatibility`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      donor_blood_group: "O-",
      recipient_blood_group: "AB+",
      component: "PLASMA",
    }),
  }).then((r) => r.json());
  assert.equal(compat.is_compatible, false, "O- plasma must not match AB+ recipient");

  console.log("2. Testing Donor Registration, Login, Location & Privacy Controls...");
  const uniqueSuffix = Date.now();
  const donorClient = new CookieClient();
  const regDonor = await donorClient.request("/api/auth/register/donor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "E2E Test Donor",
      age: 29,
      gender: "Female",
      phone: `+9199${String(uniqueSuffix).slice(-8)}`,
      email: `e2e.donor.${uniqueSuffix}@demo-bloodbank.local`,
      password: "TestPassword@123",
      bloodGroup: "O_NEG",
      currentAddress: "12 Marine Drive",
      permanentAddress: "12 Marine Drive",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400020",
      medicalHistorySummary: "Healthy adult, no conditions",
      existingConditions: "None",
      medicationDetails: "None",
      personalHabits: "Non-smoker",
      emergencyContactNumber: "+919800011223",
      locationSharingPermission: false,
      privacyConsent: true,
    }),
  });
  assert.equal(regDonor.status, 201, `Donor register failed: ${JSON.stringify(regDonor.data)}`);
  const registeredDonorId = regDonor.data.donorId;

  // Newly registered donor cannot set AVAILABLE until cleared by medical officer
  const selfAvail = await donorClient.request("/api/donor/availability", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "AVAILABLE" }),
  });
  assert.equal(selfAvail.status, 400, "Uncleared donor must not self-certify as AVAILABLE");

  // Donor updates live location with explicit consent, then toggles off
  const locOn = await donorClient.request("/api/donor/location", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sharingEnabled: true, latitude: 19.015, longitude: 72.831 }),
  });
  assert.equal(locOn.status, 200);
  const locOff = await donorClient.request("/api/donor/location", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sharingEnabled: false }),
  });
  assert.equal(locOff.status, 200);

  // Donor logout
  const logoutRes = await donorClient.request("/api/auth/logout", { method: "POST" });
  assert.equal(logoutRes.status, 200);

  console.log("3. Testing Patient Registration & Blood Request Workflow...");
  const patientClient = new CookieClient();
  const pLogin = await patientClient.request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "patient.aarav@demo-bloodbank.local",
      password: "DemoPass@2026",
      role: "PATIENT",
    }),
  });
  assert.equal(pLogin.status, 200);

  const hospPublic = await fetch(`${BASE_URL}/api/hospitals/public`).then((r) => r.json());
  const firstHospital = hospPublic.hospitals[0];
  const firstBranch = firstHospital.branches[0];

  const createReq = await patientClient.request("/api/patient/requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      patientName: "Aarav Deshpande (E2E Test)",
      requiredBloodGroup: "A_POS",
      bloodComponent: "RBC",
      requiredUnits: 2,
      hospitalId: firstHospital.id,
      branchId: firstBranch.id,
      hospitalName: firstHospital.name,
      hospitalBranch: firstBranch.branchName,
      hospitalAddress: firstBranch.address,
      city: firstBranch.city,
      emergencyLevel: "CRITICAL",
      requiredDate: new Date(Date.now() + 3600_000).toISOString(),
      contactInfo: "+919830000299",
      additionalNotes: "E2E automated verification test",
    }),
  });
  assert.equal(createReq.status, 201);
  const requestId = createReq.data.request.id;
  assert.equal(createReq.data.request.status, "PENDING_HOSPITAL_VERIFICATION");

  console.log("4. Testing Hospital Auth, WebAuthn Challenge, RBAC, Verification & AI Matching...");
  const forbiddenMatch = await patientClient.request("/api/hospital/matching", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId }),
  });
  assert.equal(forbiddenMatch.status, 401);

  const hospClient = new CookieClient();
  const hLogin = await hospClient.request("/api/hospital/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      branchCode: "HOSP-MUM-01",
      email: "admin.mumbai@demo-bloodbank.local",
      password: "DemoPass@2026",
      devFallbackConfirm: true,
    }),
  });
  assert.equal(hLogin.status, 200);

  // Test WebAuthn registration challenge generation
  const webAuthnOpt = await hospClient.request("/api/hospital/webauthn/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "options" }),
  });
  assert.equal(webAuthnOpt.status, 200);
  assert.ok(webAuthnOpt.data.options?.challenge, "WebAuthn challenge must be generated");

  // Hospital views donor clinical details & verifies clearance (creates AuditLog)
  const donorDetail = await hospClient.request(
    `/api/hospital/donors/${registeredDonorId}?reason=E2E%20Audit%20Check`
  );
  assert.equal(donorDetail.status, 200);
  assert.equal(donorDetail.data.donor.location.sharingEnabled, false);
  assert.equal(donorDetail.data.donor.location.latitude, null);

  const clearDonor = await hospClient.request(`/api/hospital/donors/${registeredDonorId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      medicalClearanceStatus: "CLEARED",
      availabilityStatus: "AVAILABLE",
      reviewNotes: "Cleared during E2E clinical check",
    }),
  });
  assert.equal(clearDonor.status, 200);

  // Matching before verification must be rejected
  const unverifiedMatch = await hospClient.request("/api/hospital/matching", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId }),
  });
  assert.equal(unverifiedMatch.status, 400);

  // Verify the request
  const verifyReq = await hospClient.request("/api/hospital/requests", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      requestId,
      action: "VERIFY",
      verificationNotes: "Verified during E2E test",
    }),
  });
  assert.equal(verifyReq.status, 200);

  // Run AI Matching Engine
  const matchRes = await hospClient.request("/api/hospital/matching", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId, maxRadiusKm: 60, topK: 10 }),
  });
  assert.equal(matchRes.status, 200);
  assert.ok(matchRes.data.rankedDonors.length > 0, "Expected at least 1 ranked donor");
  assert.equal(matchRes.data.engineVersion, "rule-based-v1.0", "Expected FastAPI rule-based-v1.0");

  // Send invitation to top matched donor
  const topDonorId = matchRes.data.rankedDonors[0].donor.id;
  const inviteRes = await hospClient.request("/api/hospital/invitations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId, donorIds: [topDonorId] }),
  });
  assert.equal(inviteRes.status, 200);

  // Check Notifications for Hospital & Patient
  const pNotifs = await patientClient.request("/api/notifications");
  assert.equal(pNotifs.status, 200);
  assert.ok(pNotifs.data.notifications.length > 0);

  // Check Audit Logs recorded all sensitive actions
  const auditRes = await hospClient.request("/api/hospital/audit-logs");
  assert.equal(auditRes.status, 200);
  assert.ok(auditRes.data.logs.some((l: any) => l.actionPerformed === "VIEW_DONOR_MEDICAL_PROFILE"));
  assert.ok(auditRes.data.logs.some((l: any) => l.actionPerformed === "UPDATE_DONOR_ELIGIBILITY"));
  assert.ok(auditRes.data.logs.some((l: any) => l.actionPerformed === "RUN_AI_DONOR_MATCHING"));
  assert.ok(auditRes.data.logs.some((l: any) => l.actionPerformed === "SEND_DONATION_INVITATION"));

  // Clean up test request by cancelling via patient
  const cancelRes = await patientClient.request(`/api/patient/requests/${requestId}`, {
    method: "PATCH",
  });
  assert.equal(cancelRes.status, 200);

  console.log("ALL END-TO-END TESTS PASSED!");
}

run().catch((err) => {
  console.error("E2E TEST FAILED:", err);
  process.exit(1);
});
