import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import crypto from "crypto";
import type { UserRole } from "@prisma/client";
import { prisma } from "./prisma";

export interface SessionPayload {
  userId: string;
  role: UserRole;
  email: string;
  hospitalId?: string;
  branchId?: string;
  staffId?: string;
  biometricVerified?: boolean;
  csrfToken: string;
}

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || "bloodbank_session";
const CSRF_COOKIE = "bloodbank_csrf";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "pulseai_dev_fallback_secret_change_me";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.userId || !payload.role || !payload.email) return null;
    return {
      userId: String(payload.userId),
      role: payload.role as UserRole,
      email: String(payload.email),
      hospitalId: payload.hospitalId ? String(payload.hospitalId) : undefined,
      branchId: payload.branchId ? String(payload.branchId) : undefined,
      staffId: payload.staffId ? String(payload.staffId) : undefined,
      biometricVerified: Boolean(payload.biometricVerified),
      csrfToken: String(payload.csrfToken || ""),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookies(payload: Omit<SessionPayload, "csrfToken">): Promise<string> {
  const csrfToken = generateCsrfToken();
  const token = await signSessionToken({ ...payload, csrfToken });
  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";

  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  cookieStore.set(CSRF_COOKIE, csrfToken, {
    httpOnly: false,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return csrfToken;
}

export async function clearSessionCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete(CSRF_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getCurrentUserWithProfile() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
      donor: {
        include: {
          availability: true,
          location: true,
          medicalHistory: true,
        },
      },
      patient: true,
      hospitalStaff: {
        include: {
          hospital: true,
          branch: true,
        },
      },
      webAuthnCredentials: {
        select: {
          id: true,
          credentialId: true,
          deviceName: true,
          deviceType: true,
          createdAt: true,
          lastUsedAt: true,
        },
      },
    },
  });

  if (!user || !user.isActive) return null;
  return { user, session };
}

export function verifyCsrfHeader(req: Request, session: SessionPayload): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const headerToken = req.headers.get("x-csrf-token");
  // Allow API clients without browser CSRF cookie only if header matches session token when sent
  if (!headerToken) {
    const origin = req.headers.get("origin");
    const appOrigin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    // Same-origin fetch from app browser must include CSRF or match origin
    if (origin && origin !== appOrigin && origin !== "http://127.0.0.1:3000") {
      return false;
    }
    return true;
  }
  return headerToken === session.csrfToken;
}
