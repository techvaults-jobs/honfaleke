import { prisma } from "@/lib/db";
import { currentAdmin, currentAgent } from "@/lib/auth";
import { readPhoto } from "@/lib/uploads";

// Pictures are private: back-office users see all, an agent sees their own.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = await prisma.photo.findUnique({ where: { id } });
  if (!photo) return new Response("Not found", { status: 404 });
  // Full checks, not just the cookie: a disabled agent or an admin session
  // from before a password change is refused.
  const admin = await currentAdmin();
  const agent = admin ? null : await currentAgent();
  if (!admin && (!agent || agent.id !== photo.agentId)) return new Response("Forbidden", { status: 403 });
  try {
    const bytes = await readPhoto(photo.fileName);
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": photo.mime, "Cache-Control": "private, max-age=86400" },
    });
  } catch {
    return new Response("File missing", { status: 404 });
  }
}
