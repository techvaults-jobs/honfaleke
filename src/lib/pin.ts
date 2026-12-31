import { hashSecret } from "./hash";
import { suggestPin } from "./pin-rules";

/** A random PIN that avoids easy guesses such as 123456 or 111111. */
export function generatePin(phone?: string | null): string {
  return suggestPin(phone);
}

// A 6-digit PIN has only a million values, so hashing cost adds little; the
// 5-miss lockout is what protects it.
export function hashPin(pin: string) {
  return hashSecret(pin, "pin");
}
