"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { audienceWhere, createAnnouncement, replyToConcern, setConcernStatus } from "@/lib/messaging";
import { normalisePhone } from "@/lib/phone";
import type { Audience } from "@/lib/realtime";
import { resolveUnitRef } from "@/lib/unit-ref";

export type MsgState = { error?: string; ok?: string } | undefined;

function refresh() {
  revalidatePath("/monitor", "layout");
}

export async function sendAnnouncement(_: MsgState, form: FormData): Promise<MsgState> {
  const admin = await requireAdmin({ write: true });
  const title = String(form.get("title") ?? "").trim().slice(0, 120);
  const body = String(form.get("body") ?? "").trim().slice(0, 2000);
  const priority = form.get("priority") === "URGENT" ? "URGENT" : "NORMAL";
  const audience = z.enum(["ALL", "WARD", "UNIT"]).catch("ALL").parse(form.get("audience"));
  if (title.length < 3) return { error: "Give the message a short title." };
  if (body.length < 3) return { error: "Write the message." };

  const to: Audience = { audience };
  if (audience === "WARD") {
    const ward = await prisma.ward.findUnique({ where: { id: String(form.get("wardId") ?? "") }, select: { id: true } });
    if (!ward) return { error: "Choose a ward." };
    to.wardId = ward.id;
  } else if (audience === "UNIT") {
    const unit = await resolveUnitRef(String(form.get("unit") ?? ""));
    if (!unit || unit === "invalid") return { error: "Pick a polling unit from the list (e.g. RA01/011)." };
    to.pollingUnitId = unit;
  }
  const reach = await prisma.agent.count({ where: audienceWhere(to) });
  if (!reach) return { error: "No active agents in that group yet." };
  await createAnnouncement({ title, body, priority, to, senderId: admin.id });
  refresh();
  return { ok: `Sent to ${reach} agent${reach === 1 ? "" : "s"}.` };
}

export async function deleteAnnouncement(form: FormData) {
  await requireAdmin({ write: true });
  await prisma.announcement.deleteMany({ where: { id: String(form.get("id") ?? "") } });
  refresh();
}

export async function moveConcern(_: MsgState, form: FormData): Promise<MsgState> {
  const admin = await requireAdmin({ write: true });
  const concernId = String(form.get("concernId") ?? "");
  const step = z.enum(["ACKNOWLEDGED", "ESCALATED", "RESOLVED", "OPEN"]).safeParse(form.get("status"));
  if (!step.success || !(await prisma.concern.findUnique({ where: { id: concernId }, select: { id: true } }))) return { error: "Concern not found." };
  const note = String(form.get("note") ?? "").trim().slice(0, 500) || undefined;
  let escalatedTo: string | undefined;
  if (step.data === "ESCALATED") {
    const authority = await prisma.authority.findUnique({ where: { id: String(form.get("authorityId") ?? "") } });
    escalatedTo = authority ? `${authority.name}` : String(form.get("escalatedTo") ?? "").trim().slice(0, 120);
    if (!escalatedTo) return { error: "Choose who it is escalated to." };
  }
  await setConcernStatus({ concernId, status: step.data, adminId: admin.id, escalatedTo, note });
  refresh();
  return { ok: step.data === "ESCALATED" ? `Escalated to ${escalatedTo}. The agent has been told.` : "Updated. The agent has been told." };
}

export async function replyAsAdmin(concernId: string, body: string): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdmin({ write: true });
  const text = body.trim().slice(0, 1000);
  if (!text) return { ok: false, error: "Type a message." };
  if (!(await prisma.concern.findUnique({ where: { id: concernId }, select: { id: true } }))) return { ok: false, error: "Concern not found." };
  await replyToConcern({ concernId, body: text, fromAdminId: admin.id });
  refresh();
  return { ok: true };
}

export async function addAuthority(_: MsgState, form: FormData): Promise<MsgState> {
  await requireAdmin({ write: true });
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const kind = z.enum(["POLICE", "INEC", "SECURITY", "LEGAL", "MEDICAL", "PARTY", "OTHER"]).catch("OTHER").parse(form.get("kind"));
  const raw = String(form.get("phone") ?? "").trim();
  // Short codes like 112 or 767 are allowed as well as normal numbers.
  const phone = /^\d{3,4}$/.test(raw) ? raw : normalisePhone(raw);
  const wardId = String(form.get("wardId") ?? "") || null;
  if (name.length < 3) return { error: "Enter the name, e.g. Police · Ikeja Division." };
  if (!phone) return { error: "Enter a valid phone number." };
  if (wardId && !(await prisma.ward.findUnique({ where: { id: wardId } }))) return { error: "Choose a ward." };
  await prisma.authority.create({ data: { name, kind, phone, wardId, note: String(form.get("note") ?? "").trim().slice(0, 200) || null } });
  refresh();
  return { ok: "Contact added. Agents see it under emergency contacts." };
}

export async function removeAuthority(form: FormData) {
  await requireAdmin({ write: true });
  await prisma.authority.deleteMany({ where: { id: String(form.get("id") ?? "") } });
  refresh();
}
