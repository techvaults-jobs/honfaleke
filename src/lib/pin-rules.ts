// Shared by the server and the admin's browser, so no Node-only imports here.

/** PINs that are easy to guess: one digit, runs like 123456, or repeats like 121212 / 123123. */
export function isWeakPin(pin: string, phone?: string | null): boolean {
  if (!/^\d{6}$/.test(pin)) return true;
  if (/^(\d)\1+$/.test(pin)) return true;
  const steps = new Set([...pin].slice(1).map((d, i) => (Number(d) - Number(pin[i]) + 10) % 10));
  if (steps.size === 1) return true; // 123456, 987654, 890123…
  if (pin.slice(0, 2).repeat(3) === pin || pin.slice(0, 3).repeat(2) === pin) return true;
  if (["000000", "112233", "121212", "123321", "654321", "696969", "102030", "202020"].includes(pin)) return true;
  const digits = phone?.replace(/\D/g, "") ?? "";
  if (digits.length >= 6 && digits.includes(pin)) return true;
  return false;
}

// Largest multiple of a million below 2^32, so every PIN is equally likely.
const LIMIT = Math.floor(2 ** 32 / 1_000_000) * 1_000_000;

/** A random 6-digit PIN that passes isWeakPin (Web Crypto: works in the browser and on the server). */
export function suggestPin(phone?: string | null): string {
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] >= LIMIT) continue;
    const pin = String(buf[0] % 1_000_000).padStart(6, "0");
    if (!isWeakPin(pin, phone)) return pin;
  }
}
