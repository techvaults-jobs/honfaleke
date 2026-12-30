// Demo data so the client can watch the system work before election day.
// Everything it creates is marked (agent and recruit phones start with
// DEMO_PHONE_PREFIX, reports and photos carry a "demo-" clientId), so
// removeDemo() takes out exactly that and leaves real data alone.
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { FIGURE_KEYS, type Figures } from "./figures";
import { raiseConcern } from "./messaging";
import { generatePin, hashPin } from "./pin";
import { recordReport } from "./reports";
import { deletePhotoFile, storePhotoBytes } from "./uploads";

export const DEMO_PHONE_PREFIX = "0709999";
const DEMO_ID = "demo-";
const demoAgents = { phone: { startsWith: DEMO_PHONE_PREFIX } };

// Seeded random numbers, so a unit's figures stay the same across ticks.
function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353), (h = (h << 13) | (h >>> 19));
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)];

const FIRST = ["Adebayo", "Funmilayo", "Olumide", "Kehinde", "Taiwo", "Bisola", "Chinedu", "Abiodun", "Yetunde", "Segun", "Folake", "Ibrahim", "Ngozi", "Tunde", "Aisha", "Gbenga", "Omolara", "Emeka", "Damilola", "Rasheed", "Bukola", "Kunle", "Halimat", "Femi", "Titilayo", "Sodiq", "Adaeze", "Wale", "Morenike", "Musa"];
const LAST = ["Adeyemi", "Balogun", "Okafor", "Ogunleye", "Lawal", "Bakare", "Adewale", "Salami", "Ojo", "Eze", "Akinola", "Oyelaran", "Bello", "Afolabi", "Nwosu", "Adebisi", "Olatunji", "Yusuf", "Odunsi", "Akande", "Ibekwe", "Shittu", "Ayinde", "Fashola", "Oladipo"];

const PHOTOS = [
  { file: "polling-unit-2023.webp", kind: "GENERAL", comment: "Queue is long but orderly. Voting going on peacefully." },
  { file: "inec-register-check.webp", kind: "GENERAL", comment: "Voters checking their names on the register posted at the unit." },
  { file: "ikeja-computer-village-street.webp", kind: "INCIDENT", comment: "Crowd building up near the unit. Police on ground, calm for now." },
  { file: "ikeja-junction.webp", kind: "GENERAL", comment: "Party agents of all parties present at the counting." },
  { file: "inec-register-check.webp", kind: "RESULT_SHEET", comment: "Result sheet pasted at the unit after counting." },
  { file: "polling-unit-2023.webp", kind: "INCIDENT", comment: "BVAS was slow for about 40 minutes. Working again now." },
] as const;

const CONCERNS = [
  { category: "BVAS_FAILURE", severity: "MEDIUM", body: "BVAS stopped working for about 30 minutes. Presiding officer is waiting for a technician.", status: "RESOLVED", reply: "INEC technician has been sent to your unit.", note: "BVAS replaced, voting has resumed." },
  { category: "VOTE_BUYING", severity: "HIGH", body: "Two men sharing money to voters near the queue. They are wearing caps of another party.", status: "ESCALATED", reply: "Do not confront them. Take a picture if it is safe.", to: "Police · Ikeja Division" },
  { category: "MATERIALS", severity: "MEDIUM", body: "Result sheets have not arrived. Voting started but officials say sheets are coming.", status: "ACKNOWLEDGED", reply: "We are checking with the INEC ward collation officer." },
  { category: "INTIMIDATION", severity: "HIGH", body: "Some youths are telling voters in the queue who to vote for and blocking our supporters.", status: "OPEN" },
  { category: "OFFICIALS_ABSENT", severity: "LOW", body: "Only one INEC official is at the unit, the queue is moving slowly.", status: "OPEN" },
  { category: "VIOLENCE", severity: "CRITICAL", body: "Fight broke out near the ballot box, people are running. Police not on ground.", status: "ESCALATED", reply: "Move to safety now. Police have been called.", to: "Police · Area D Command" },
] as const;

const LIVE_CONCERNS = [
  { category: "BVAS_FAILURE", severity: "MEDIUM", body: "BVAS is failing to read some voters' fingerprints. Queue is building." },
  { category: "INTIMIDATION", severity: "HIGH", body: "Thugs arrived at the unit on bikes and are threatening voters." },
  { category: "VOTE_BUYING", severity: "MEDIUM", body: "People are collecting money behind the school building after voting." },
  { category: "BALLOT_SNATCHING", severity: "CRITICAL", body: "Ballot box has just been snatched by about five men! Officials have run away." },
  { category: "MATERIALS", severity: "LOW", body: "We have run out of ink for thumb printing." },
] as const;

type Step = Partial<Figures> & { isFinal?: boolean; note?: string };
type Unit = { id: string; registered2023: number | null; wardCode: string };

/** The reports an agent would send through the day, in order. */
function plan(u: Unit): Step[] {
  const r = rng(u.id);
  const ward = rng(u.wardCode);
  const registered = Math.round((u.registered2023 ?? 350 + r() * 450) * (1.02 + r() * 0.08));
  const accredited = Math.round(registered * (0.22 + r() * 0.24));
  // About one unit in twenty-five reports over-voting, so the flags show up.
  const votesCast = r() < 0.04 ? accredited + 6 + Math.floor(r() * 20) : Math.max(0, accredited - Math.floor(r() * 4));
  const rejected = Math.round(votesCast * (0.005 + r() * 0.025));
  const valid = votesCast - rejected;
  const share = Math.min(0.88, Math.max(0.3, 0.5 + ward() * 0.2 + (r() - 0.5) * 0.3));
  const votesFor = Math.round(valid * share);
  const votesAgainst = valid - votesFor;
  const part = (n: number, f: number) => Math.round(n * f);
  const remark = r() < 0.3 ? pick(r, ["BVAS slow at first, now fine.", "Long queue, voters patient.", "Security present.", "Some voters could not find their names."]) : undefined;
  return [
    { registered, note: "Materials arrived. Voting started." },
    { accredited: part(accredited, 0.3), note: remark },
    { accredited: part(accredited, 0.6) },
    { accredited: part(accredited, 0.85) },
    { accredited, note: "Accreditation closed." },
    { votesFor: part(votesFor, 0.35), votesAgainst: part(votesAgainst, 0.35), note: "Counting started." },
    { votesFor: part(votesFor, 0.7), votesAgainst: part(votesAgainst, 0.7) },
    { votesCast, votesFor, votesAgainst, rejected },
    { registered, accredited, votesCast, votesFor, votesAgainst, rejected, isFinal: true, note: "Result announced and result sheet signed." },
  ];
}

// One thing at a time: the live loop and the admin buttons share this.
let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

export async function demoStatus() {
  const [agents, reports, photos] = await Promise.all([
    prisma.agent.count({ where: demoAgents }),
    prisma.report.count({ where: { OR: [{ clientId: { startsWith: DEMO_ID } }, { agent: demoAgents }] } }),
    prisma.photo.count({ where: { OR: [{ clientId: { startsWith: DEMO_ID } }, { agent: demoAgents }] } }),
  ]);
  return { loaded: agents > 0, agents, reports, photos };
}

export function sampleLogins(take = 8) {
  return prisma.agent.findMany({
    where: demoAgents,
    orderBy: { phone: "asc" },
    take,
    select: { name: true, phone: true, pollingUnit: { select: { code: true, name: true, ward: { select: { code: true } } } } },
  });
}

/** Adds demo agents (one shared PIN, returned once) and a day of activity. */
export function loadDemo(): Promise<{ pin: string }> {
  return exclusive(async () => {
    if (await prisma.agent.count({ where: demoAgents })) throw new Error("Demo data is already loaded.");
    const pin = generatePin();
    const pinHash = await hashPin(pin);
    const units = await prisma.pollingUnit.findMany({
      where: { agents: { none: {} } },
      orderBy: [{ ward: { code: "asc" } }, { code: "asc" }],
      select: { id: true, wardId: true, name: true },
    });
    const r = rng("demo-people");
    const staffed: string[] = [];
    let n = 0;
    const agents = [];
    for (const u of units) {
      n++;
      const name = `${pick(r, FIRST)} ${pick(r, LAST)}`;
      // Most units get an agent; the rest show as "no agent yet".
      if (r() < 0.82) {
        agents.push({ name, phone: DEMO_PHONE_PREFIX + String(n).padStart(4, "0"), pinHash, pollingUnitId: u.id });
        staffed.push(u.id);
      }
    }
    await prisma.agent.createMany({ data: agents });
    await backfill(staffed);
    return { pin };
  });
}

/** Writes the history of a day already under way, ending now. */
async function backfill(unitIds: string[]) {
  const units = await prisma.pollingUnit.findMany({
    where: { id: { in: unitIds } },
    select: { id: true, registered2023: true, ward: { select: { code: true } }, agents: { where: demoAgents, select: { id: true }, take: 1 } },
  });
  const r = rng(`demo-day-${Date.now()}`);
  const now = Date.now();
  const min = 60_000;
  const reports: Prisma.ReportCreateManyInput[] = [];
  const updates: Prisma.PrismaPromise<unknown>[] = [];
  const reporting: { unitId: string; agentId: string; at: Date }[] = [];
  for (const u of units) {
    const agentId = u.agents[0]?.id;
    if (!agentId) continue;
    const steps = plan({ id: u.id, registered2023: u.registered2023, wardCode: u.ward.code });
    // Spread units across the day: some still waiting, many counting, a quarter final.
    const x = r();
    const done = x < 0.1 ? 0 : x < 0.25 ? 1 + Math.floor(r() * 2) : x < 0.5 ? 3 + Math.floor(r() * 3) : x < 0.75 ? 6 + Math.floor(r() * 2) : steps.length;
    if (!done) continue;
    let at = now - Math.round(r() ** 3 * 45 * min) - min;
    const times: number[] = [];
    for (let i = 0; i < done; i++, at -= Math.round((12 + r() * 14) * min)) times.unshift(at);
    const current: Step = {};
    steps.slice(0, done).forEach((s, i) => {
      const t = new Date(times[i]);
      const figures: Partial<Figures> = {};
      for (const k of FIGURE_KEYS) if (s[k] != null) figures[k] = current[k] = s[k];
      reports.push({ ...figures, pollingUnitId: u.id, agentId, isFinal: !!s.isFinal, note: s.note ?? null, clientId: DEMO_ID + randomUUID(), capturedAt: t, createdAt: t });
    });
    const last = new Date(times[done - 1]);
    updates.push(
      prisma.pollingUnit.update({ where: { id: u.id }, data: { ...current, isFinal: done === steps.length, lastReportAt: last } }),
      prisma.agent.update({ where: { id: agentId }, data: { lastSeenAt: last } }),
    );
    reporting.push({ unitId: u.id, agentId, at: last });
  }
  await prisma.report.createMany({ data: reports });
  await prisma.$transaction(updates);
  for (let i = 0; i < Math.min(14, reporting.length); i++) {
    const p = reporting[Math.floor(r() * reporting.length)];
    await addPhoto(p.unitId, p.agentId, PHOTOS[i % PHOTOS.length], p.at);
  }
  await seedMessages(reporting, r);
}

/** A few concerns at different stages, with their threads, and two announcements. */
async function seedMessages(reporting: { unitId: string; agentId: string; at: Date }[], r: () => number) {
  if (!reporting.length) return;
  const now = Date.now(), min = 60_000;
  for (const [i, c] of CONCERNS.entries()) {
    const p = reporting[Math.floor(r() * reporting.length)];
    const at = new Date(now - (20 + (CONCERNS.length - i) * 17) * min);
    const later = (m: number) => new Date(at.getTime() + m * min);
    const steps = [];
    if (c.status !== "OPEN") steps.push({ body: "The situation room has seen this and is on it.", isEvent: true, createdAt: later(3) });
    if ("reply" in c) steps.push({ body: c.reply, isEvent: false, createdAt: later(5) });
    if ("to" in c) steps.push({ body: `Escalated to ${c.to}.`, isEvent: true, createdAt: later(7) });
    if ("note" in c) steps.push({ body: `Marked as resolved. ${c.note}`, isEvent: true, createdAt: later(15) });
    await prisma.concern.create({
      data: {
        pollingUnitId: p.unitId,
        agentId: p.agentId,
        category: c.category,
        severity: c.severity,
        body: c.body,
        status: c.status,
        clientId: DEMO_ID + randomUUID(),
        createdAt: at,
        ackAt: c.status !== "OPEN" ? later(3) : null,
        escalatedTo: "to" in c ? c.to : null,
        escalatedAt: "to" in c ? later(7) : null,
        resolvedAt: c.status === "RESOLVED" ? later(15) : null,
        messages: { create: steps },
      },
    });
  }
  const sent = [
    { title: "Polls are open: send your registered voters figure", body: "Good morning agents. As soon as you arrive, send the number of registered voters from the INEC register pasted at your unit. Thank you for serving.", priority: "NORMAL" as const, at: 200 },
    { title: "Counting has started: send counts every 5–10 minutes", body: "Send the running total for and against every 5–10 minutes until counting ends. Then send the final result and a picture of the result sheet.", priority: "NORMAL" as const, at: 25 },
  ];
  for (const a of sent) {
    const row = await prisma.announcement.create({ data: { title: a.title, body: a.body, priority: a.priority, isDemo: true, createdAt: new Date(now - a.at * min) } });
    // Most demo agents have read the older message, about half the newer one.
    const readers = reporting.filter(() => r() < (a.at > 100 ? 0.85 : 0.5));
    await prisma.announcementRead.createMany({ data: readers.map((x) => ({ announcementId: row.id, agentId: x.agentId })), skipDuplicates: true });
  }
}

async function addPhoto(pollingUnitId: string, agentId: string, p: (typeof PHOTOS)[number], at: Date) {
  const bytes = await readFile(path.join(/* turbopackIgnore: true */ process.cwd(), "public/images", p.file));
  const saved = await storePhotoBytes(bytes, "image/webp");
  await prisma.photo.create({
    data: { ...saved, kind: p.kind, comment: p.comment, clientId: DEMO_ID + randomUUID(), capturedAt: at, createdAt: at, pollingUnitId, agentId },
  });
}

/** One round of live activity: a few demo agents send their next report. */
export function demoTick() {
  return exclusive(async () => {
    const units = await prisma.pollingUnit.findMany({
      where: { isFinal: false, agents: { some: demoAgents } },
      select: { id: true, registered2023: true, ward: { select: { code: true } }, agents: { where: demoAgents, select: { id: true }, take: 1 }, _count: { select: { reports: true } } },
    });
    if (!units.length) {
      // Every demo unit has its final result: start the day again.
      if (await prisma.agent.count({ where: demoAgents })) await restart();
      return;
    }
    const r = Math.random;
    const batch = units.sort(() => r() - 0.5).slice(0, 3 + Math.floor(r() * 4));
    for (const u of batch) {
      const steps = plan({ id: u.id, registered2023: u.registered2023, wardCode: u.ward.code });
      const step = steps[Math.min(u._count.reports, steps.length - 1)];
      const agentId = u.agents[0].id;
      await recordReport({ ...step, pollingUnitId: u.id, agentId, clientId: DEMO_ID + randomUUID() });
      await prisma.agent.update({ where: { id: agentId }, data: { lastSeenAt: new Date() } });
    }
    if (r() < 0.06) await addPhoto(batch[0].id, batch[0].agents[0].id, pick(r, PHOTOS), new Date());
    // Now and then an agent raises a concern, so the alerts can be seen live.
    if (r() < 0.025) {
      const c = pick(r, LIVE_CONCERNS);
      await raiseConcern({ ...c, agentId: batch[0].agents[0].id, pollingUnitId: batch[0].id, clientId: DEMO_ID + randomUUID() });
    }
  });
}

/** Clears demo activity (keeps the demo agents and their PIN) and starts a fresh day. */
export function restartDemoDay() {
  return exclusive(restart);
}

async function restart() {
  const touched = await clearActivity();
  const staffed = await prisma.pollingUnit.findMany({ where: { agents: { some: demoAgents } }, select: { id: true } });
  await recompute([...touched]);
  await backfill(staffed.map((u) => u.id));
}

/** Removes every demo agent, recruit, report and photo. Real data stays. */
export function removeDemo() {
  return exclusive(async () => {
    const touched = await clearActivity();
    await prisma.recruit.deleteMany({ where: demoAgents });
    await prisma.agent.deleteMany({ where: demoAgents });
    await recompute([...touched]);
  });
}

async function clearActivity() {
  const mine = { OR: [{ clientId: { startsWith: DEMO_ID } }, { agent: demoAgents }] };
  const photos = await prisma.photo.findMany({ where: mine, select: { id: true, fileName: true, pollingUnitId: true } });
  const reports = await prisma.report.findMany({ where: mine, select: { pollingUnitId: true } });
  await prisma.photo.deleteMany({ where: { id: { in: photos.map((p) => p.id) } } });
  await prisma.report.deleteMany({ where: mine });
  await prisma.concern.deleteMany({ where: { OR: [{ clientId: { startsWith: DEMO_ID } }, { agent: demoAgents }] } });
  await prisma.announcement.deleteMany({ where: { isDemo: true } });
  for (const p of photos) await deletePhotoFile(p.fileName);
  return new Set([...photos, ...reports].map((x) => x.pollingUnitId));
}

/** Rebuilds a unit's current figures from whatever (real) reports remain. */
async function recompute(unitIds: string[]) {
  for (const id of unitIds) {
    const left = await prisma.report.findMany({ where: { pollingUnitId: id }, orderBy: { capturedAt: "asc" } });
    const lastPhoto = await prisma.photo.findFirst({ where: { pollingUnitId: id }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
    const figures: Figures = { registered: null, accredited: null, votesCast: null, votesFor: null, votesAgainst: null, rejected: null };
    for (const rep of left) for (const k of FIGURE_KEYS) if (rep[k] != null) figures[k] = rep[k];
    const times = [...left.map((x) => x.createdAt.getTime()), lastPhoto?.createdAt.getTime() ?? 0].filter(Boolean);
    await prisma.pollingUnit.update({
      where: { id },
      data: { ...figures, isFinal: left.some((x) => x.isFinal), lastReportAt: times.length ? new Date(Math.max(...times)) : null },
    });
  }
}

/** Started from instrumentation: keeps demo agents reporting while demo data is loaded. */
export function startDemoLoop(everyMs = 20_000) {
  const g = globalThis as unknown as { demoLoop?: NodeJS.Timeout };
  if (g.demoLoop) return;
  g.demoLoop = setInterval(async () => {
    try {
      if (await prisma.agent.count({ where: demoAgents })) await demoTick();
    } catch (e) {
      console.error("demo tick failed", e);
    }
  }, everyMs);
}
