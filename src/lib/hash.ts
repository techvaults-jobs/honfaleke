import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";

// PINs and passwords are hashed with scrypt, which runs on Node's worker
// threads: a burst of sign-ins on election morning never blocks other
// requests. (bcryptjs, used before, is plain JavaScript on the main thread,
// so 100 sign-ins at once froze the app for seconds.) Older bcrypt hashes
// still verify, and verifySecret says when to store the new kind instead.

const PARAMS = { pin: { N: 2 ** 14, r: 8, p: 1 }, password: { N: 2 ** 15, r: 8, p: 1 } } as const;

function derive(secret: string, salt: Buffer, N: number, r: number, p: number) {
  return new Promise<Buffer>((resolve, reject) =>
    scryptCb(secret, salt, 32, { N, r, p, maxmem: 256 * N * r }, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashSecret(secret: string, kind: keyof typeof PARAMS) {
  const { N, r, p } = PARAMS[kind];
  const salt = randomBytes(16);
  const key = await derive(secret, salt, N, r, p);
  return `scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

/** Checks a secret against a stored hash. `upgrade` is true for an old bcrypt hash that matched. */
export async function verifySecret(secret: string, stored: string): Promise<{ ok: boolean; upgrade: boolean }> {
  if (stored.startsWith("scrypt$")) {
    const [, N, r, p, salt, key] = stored.split("$");
    const want = Buffer.from(key ?? "", "base64");
    const got = await derive(secret, Buffer.from(salt ?? "", "base64"), Number(N), Number(r), Number(p));
    return { ok: want.length === got.length && timingSafeEqual(got, want), upgrade: false };
  }
  const ok = await bcrypt.compare(secret, stored);
  return { ok, upgrade: ok };
}
