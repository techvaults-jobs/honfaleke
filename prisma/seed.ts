// Idempotent: safe to run on every start. Adds wards and polling units that
// are missing (never overwrites election-day figures) and creates the first
// admin from ADMIN_EMAIL / ADMIN_PASSWORD when no admin exists yet.
import { PrismaClient } from "@prisma/client";
import { hashSecret } from "../src/lib/hash";
import wards from "./data/polling-units.json";

const prisma = new PrismaClient();

async function main() {
  let added = 0;
  for (const w of wards) {
    const ward = await prisma.ward.upsert({
      where: { code: w.code },
      update: {},
      create: { code: w.code, name: w.name },
    });
    const existing = new Set(
      (await prisma.pollingUnit.findMany({ where: { wardId: ward.id }, select: { code: true } })).map((u) => u.code),
    );
    const missing = w.units.filter((u) => !existing.has(u.code));
    if (missing.length) {
      await prisma.pollingUnit.createMany({
        data: missing.map((u) => ({ wardId: ward.id, code: u.code, name: u.name, registered2023: u.registered2023 })),
      });
      added += missing.length;
    }
  }
  console.log(`seed: ${wards.length} wards, ${added} polling units added`);

  // Some units have no name on the 2023 sheets. Give them a clear label so
  // lists and the live feed never show a blank. Only blank names are touched.
  const unnamed = await prisma.pollingUnit.findMany({ where: { name: { in: ["", " "] } }, select: { id: true, code: true } });
  for (const u of unnamed)
    await prisma.pollingUnit.update({ where: { id: u.id }, data: { name: `Polling unit ${u.code} (name not on 2023 sheet)` } });
  if (unnamed.length) console.log(`seed: labelled ${unnamed.length} unnamed polling units`);

  await moveLegacyResults();

  const admins = await prisma.adminUser.count({ where: { role: "ADMIN" } });
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (admins === 0 && email && password) {
    if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
    await prisma.adminUser.create({
      data: { email, name: "Administrator", role: "ADMIN", passwordHash: await hashSecret(password, "password") },
    });
    console.log(`seed: created admin ${email}`);
  } else if (admins === 0) {
    console.warn("seed: no admin yet. Set ADMIN_EMAIL and ADMIN_PASSWORD and restart.");
  }

  // One-off recovery, only while RESET_ADMIN_PASSWORD is set: gives ADMIN_EMAIL
  // the ADMIN_PASSWORD (creating the account if it is missing) and signs it
  // out everywhere. Remove the variable once the admin can sign in.
  if (process.env.RESET_ADMIN_PASSWORD && email && password) {
    if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
    const passwordHash = await hashSecret(password, "password");
    const existed = await prisma.adminUser.findUnique({ where: { email }, select: { id: true } });
    await prisma.adminUser.upsert({
      where: { email },
      create: { email, name: "Administrator", role: "ADMIN", passwordHash },
      update: { passwordHash, role: "ADMIN", passwordChangedAt: new Date() },
    });
    console.log(`seed: ${existed ? "reset the password of" : "created"} admin ${email} (RESET_ADMIN_PASSWORD is set; remove it now)`);
    // What recent failed back-office sign-ins were: unknown email or wrong password.
    const admins = await prisma.adminUser.findMany({ select: { email: true, role: true } });
    console.log(`seed: back-office accounts: ${admins.map((a) => `${a.email} (${a.role})`).join(", ")}`);
    const failed = await prisma.securityEvent.findMany({ where: { kind: "SIGN_IN_FAILED", detail: { startsWith: "Back office" } }, orderBy: { at: "desc" }, take: 8, select: { at: true, detail: true } });
    for (const f of failed) console.log(`seed: failed sign-in ${f.at.toISOString()}: ${f.detail}`);
  }
}

/**
 * Before the app covered three elections, each unit row held one set of
 * (House of Representatives) figures. Move any such figures into UnitResult
 * and clear them from the unit, so this does its work once and then finds
 * nothing. A House result already recorded by the new app is never replaced.
 */
async function moveLegacyResults() {
  const legacy = await prisma.pollingUnit.findMany({
    where: { OR: [{ accredited: { not: null } }, { votesCast: { not: null } }, { votesFor: { not: null } }, { votesAgainst: { not: null } }, { rejected: { not: null } }, { isFinal: true }] },
    select: { id: true, accredited: true, votesCast: true, votesFor: true, votesAgainst: true, rejected: true, isFinal: true, lastReportAt: true },
  });
  for (const { id, lastReportAt, ...figures } of legacy) {
    await prisma.$transaction([
      prisma.unitResult.upsert({
        where: { pollingUnitId_election: { pollingUnitId: id, election: "HOUSE" } },
        create: { pollingUnitId: id, election: "HOUSE", ...figures, lastReportAt },
        update: {},
      }),
      prisma.pollingUnit.update({ where: { id }, data: { accredited: null, votesCast: null, votesFor: null, votesAgainst: null, rejected: null, isFinal: false } }),
    ]);
  }
  // Result-sheet pictures from then were House sheets too.
  const sheets = await prisma.photo.updateMany({ where: { kind: "RESULT_SHEET", election: null }, data: { election: "HOUSE" } });
  if (legacy.length || sheets.count) console.log(`seed: moved ${legacy.length} House results and ${sheets.count} result sheets to the multi-election layout`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
