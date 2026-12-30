import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

// Separate cookies so a phone signed in as an agent is never treated as a
// back-office user, even on the shared Railway URL.
export const AGENT_COOKIE = "fm_session";
export const ADMIN_COOKIE = "mo_session";

type Kind = "agent" | "admin";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 characters");
  return new TextEncoder().encode(s);
}

export async function createSession(kind: Kind, sub: string) {
  // Agents stay signed in through election day; back office for a shift.
  const hours = kind === "agent" ? 48 : 12;
  const token = await new SignJWT({ kind })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime(`${hours}h`)
    .sign(secret());
  (await cookies()).set(kind === "agent" ? AGENT_COOKIE : ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: hours * 3600,
  });
}

/** Subject and issue time (seconds) of a valid session, or null. */
export async function readSessionClaims(kind: Kind): Promise<{ sub: string; iat: number } | null> {
  const token = (await cookies()).get(kind === "agent" ? AGENT_COOKIE : ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.kind === kind && typeof payload.sub === "string" ? { sub: payload.sub, iat: payload.iat ?? 0 } : null;
  } catch {
    return null;
  }
}

export async function readSession(kind: Kind): Promise<string | null> {
  return (await readSessionClaims(kind))?.sub ?? null;
}

export async function clearSession(kind: Kind) {
  (await cookies()).delete(kind === "agent" ? AGENT_COOKIE : ADMIN_COOKIE);
}
