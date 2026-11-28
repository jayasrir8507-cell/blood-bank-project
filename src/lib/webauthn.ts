import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import { prisma } from "./prisma";

type RegistrationResponseJSON = Parameters<typeof verifyRegistrationResponse>[0]["response"];
type AuthenticationResponseJSON = Parameters<typeof verifyAuthenticationResponse>[0]["response"];
type AuthenticatorTransportFuture = NonNullable<
  Parameters<typeof verifyAuthenticationResponse>[0]["credential"]["transports"]
>[number];

export function getWebAuthnConfig(requestOrigin?: string | null) {
  const origin =
    process.env.WEBAUTHN_ORIGIN ||
    requestOrigin ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";

  let rpID = process.env.WEBAUTHN_RP_ID || "localhost";
  try {
    const parsed = new URL(origin);
    if (!process.env.WEBAUTHN_RP_ID) {
      rpID = parsed.hostname;
    }
  } catch {
    // Keep default rpID
  }

  const rpName = process.env.WEBAUTHN_RP_NAME || "PulseAI Blood Bank";
  return { rpName, rpID, origin };
}

export async function createRegistrationChallenge(params: {
  userId: string;
  email: string;
  fullName: string;
  requestOrigin?: string | null;
}) {
  const { rpName, rpID } = getWebAuthnConfig(params.requestOrigin);

  const existingCredentials = await prisma.webAuthnCredential.findMany({
    where: { userId: params.userId },
  });

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userName: params.email,
    userDisplayName: params.fullName,
    userID: new TextEncoder().encode(params.userId),
    attestationType: "none",
    excludeCredentials: existingCredentials.map((cred) => ({
      id: cred.credentialId,
      transports: cred.transports
        ? (cred.transports.split(",") as AuthenticatorTransportFuture[])
        : undefined,
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
    },
  });

  await prisma.webAuthnChallenge.deleteMany({
    where: { userId: params.userId, purpose: "registration" },
  });

  await prisma.webAuthnChallenge.create({
    data: {
      userId: params.userId,
      challenge: options.challenge,
      purpose: "registration",
      expiresAt: new Date(Date.now() + 5 * 60_000),
    },
  });

  return options;
}

export async function verifyAndSaveRegistration(params: {
  userId: string;
  response: RegistrationResponseJSON;
  deviceName?: string;
  requestOrigin?: string | null;
}) {
  const { rpID, origin } = getWebAuthnConfig(params.requestOrigin);

  const challengeRecord = await prisma.webAuthnChallenge.findFirst({
    where: {
      userId: params.userId,
      purpose: "registration",
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!challengeRecord) {
    throw new Error("Registration challenge expired or not found. Please try again.");
  }

  const verification = await verifyRegistrationResponse({
    response: params.response,
    expectedChallenge: challengeRecord.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
  });

  if (!verification.verified || !verification.registrationInfo) {
    throw new Error("WebAuthn credential registration could not be verified.");
  }

  const { credential, credentialDeviceType, credentialBackedUp } =
    verification.registrationInfo;

  await prisma.webAuthnCredential.create({
    data: {
      userId: params.userId,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64"),
      counter: credential.counter,
      transports: credential.transports ? credential.transports.join(",") : null,
      deviceName: params.deviceName || "Hospital Security Passkey",
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
    },
  });

  await prisma.hospitalStaff.updateMany({
    where: { userId: params.userId },
    data: { biometricEnrolled: true },
  });

  await prisma.webAuthnChallenge.deleteMany({
    where: { userId: params.userId, purpose: "registration" },
  });

  return { verified: true, credentialId: credential.id };
}

export async function createAuthenticationChallenge(params: {
  userId: string;
  requestOrigin?: string | null;
}) {
  const { rpID } = getWebAuthnConfig(params.requestOrigin);

  const credentials = await prisma.webAuthnCredential.findMany({
    where: { userId: params.userId },
  });

  if (credentials.length === 0) {
    throw new Error("No WebAuthn biometric credentials registered for this staff account.");
  }

  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "preferred",
    allowCredentials: credentials.map((cred) => ({
      id: cred.credentialId,
      transports: cred.transports
        ? (cred.transports.split(",") as AuthenticatorTransportFuture[])
        : undefined,
    })),
  });

  await prisma.webAuthnChallenge.deleteMany({
    where: { userId: params.userId, purpose: "authentication" },
  });

  await prisma.webAuthnChallenge.create({
    data: {
      userId: params.userId,
      challenge: options.challenge,
      purpose: "authentication",
      expiresAt: new Date(Date.now() + 5 * 60_000),
    },
  });

  return options;
}

export async function verifyStaffAuthentication(params: {
  userId: string;
  response: AuthenticationResponseJSON;
  requestOrigin?: string | null;
}) {
  const { rpID, origin } = getWebAuthnConfig(params.requestOrigin);

  const challengeRecord = await prisma.webAuthnChallenge.findFirst({
    where: {
      userId: params.userId,
      purpose: "authentication",
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!challengeRecord) {
    throw new Error("Authentication challenge expired or missing.");
  }

  const dbCredential = await prisma.webAuthnCredential.findUnique({
    where: { credentialId: params.response.id },
  });

  if (!dbCredential || dbCredential.userId !== params.userId) {
    throw new Error("Registered WebAuthn credential not found for this account.");
  }

  const verification = await verifyAuthenticationResponse({
    response: params.response,
    expectedChallenge: challengeRecord.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: false,
    credential: {
      id: dbCredential.credentialId,
      publicKey: new Uint8Array(Buffer.from(dbCredential.publicKey, "base64")),
      counter: dbCredential.counter,
      transports: dbCredential.transports
        ? (dbCredential.transports.split(",") as AuthenticatorTransportFuture[])
        : undefined,
    },
  });

  if (!verification.verified) {
    throw new Error("WebAuthn biometric signature verification failed.");
  }

  await prisma.webAuthnCredential.update({
    where: { id: dbCredential.id },
    data: {
      counter: verification.authenticationInfo.newCounter,
      lastUsedAt: new Date(),
    },
  });

  await prisma.webAuthnChallenge.deleteMany({
    where: { userId: params.userId, purpose: "authentication" },
  });

  return { verified: true };
}
