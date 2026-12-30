import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

function dir() {
  return path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./uploads");
}

export async function savePhoto(file: File): Promise<{ fileName: string; mime: string; size: number }> {
  const ext = ALLOWED[file.type];
  if (!ext) throw new Error("Only JPEG, PNG or WebP pictures");
  if (file.size > MAX_PHOTO_BYTES) throw new Error("Picture is larger than 10 MB");
  const bytes = Buffer.from(await file.arrayBuffer());
  // Check the real file signature, not just the declared type.
  const sig = bytes.subarray(0, 12);
  const ok =
    (ext === "jpg" && sig[0] === 0xff && sig[1] === 0xd8) ||
    (ext === "png" && sig[0] === 0x89 && sig.toString("ascii", 1, 4) === "PNG") ||
    (ext === "webp" && sig.toString("ascii", 0, 4) === "RIFF" && sig.toString("ascii", 8, 12) === "WEBP");
  if (!ok) throw new Error("That file is not a valid picture");
  return storePhotoBytes(bytes, file.type);
}

/** Writes already-checked picture bytes under a fresh name. */
export async function storePhotoBytes(bytes: Buffer, mime: string) {
  await mkdir(dir(), { recursive: true });
  const fileName = `${randomUUID()}.${ALLOWED[mime]}`;
  await writeFile(path.join(/* turbopackIgnore: true */ dir(), fileName), bytes);
  return { fileName, mime, size: bytes.length };
}

// fileName comes from the database, but guard against traversal anyway.
const SAFE_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export async function readPhoto(fileName: string) {
  if (!SAFE_NAME.test(fileName)) throw new Error("bad name");
  return readFile(path.join(/* turbopackIgnore: true */ dir(), fileName));
}

export async function deletePhotoFile(fileName: string) {
  if (!SAFE_NAME.test(fileName)) return;
  await unlink(path.join(/* turbopackIgnore: true */ dir(), fileName)).catch(() => {});
}
