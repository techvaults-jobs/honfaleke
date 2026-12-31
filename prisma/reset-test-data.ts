// One-off clean-up of testing data, run at start-up only while
// RESET_TEST_DATA is set on Railway (and only once per value). Keeps wards,
// polling units, emergency contacts and back-office users (except any listed
// in RESET_REMOVE_ADMINS); removes every agent and everything they or the
// demo produced, and resets each unit's figures.
import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const token = process.env.RESET_TEST_DATA?.trim();
if (!token) process.exit(0);

const prisma = new PrismaClient();

async function main() {
  const done = await prisma.appSetting.findUnique({ where: { key: "reset_test_data" } });
  if ((done?.value as { token?: string } | null)?.token === token) return console.log("reset-test-data: already done for this value");
  const removeAdmins = (process.env.RESET_REMOVE_ADMINS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

  const before = { agents: await prisma.agent.count(), reports: await prisma.report.count(), photos: await prisma.photo.count(), concerns: await prisma.concern.count(), messages: await prisma.announcement.count() };
  await prisma.$transaction([
    prisma.announcementRead.deleteMany(),
    prisma.announcement.deleteMany(),
    prisma.concernMessage.deleteMany(),
    prisma.concern.deleteMany(),
    prisma.report.deleteMany(),
    prisma.photo.deleteMany(),
    prisma.pushSubscription.deleteMany(),
    prisma.recruit.deleteMany(),
    prisma.session.deleteMany(),
    prisma.securityEvent.deleteMany(),
    prisma.blockedDevice.deleteMany(),
    prisma.agent.deleteMany(),
    prisma.pollingUnit.updateMany({ data: { registered: null, accredited: null, votesCast: null, votesFor: null, votesAgainst: null, rejected: null, isFinal: false, lastReportAt: null } }),
    prisma.appSetting.deleteMany({ where: { key: { not: "reset_test_data" } } }),
    prisma.adminUser.deleteMany({ where: { email: { in: removeAdmins } } }),
  ]);

  // Every stored picture was test data: remove the files too.
  const dir = path.resolve(process.env.UPLOAD_DIR || "./uploads");
  let files = 0;
  try {
    for (const f of await readdir(dir)) if (/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(f)) (await rm(path.join(dir, f)), files++);
  } catch {}

  await prisma.appSetting.upsert({
    where: { key: "reset_test_data" },
    create: { key: "reset_test_data", value: { token, at: new Date().toISOString(), before, files } },
    update: { value: { token, at: new Date().toISOString(), before, files } },
  });
  console.log(`reset-test-data: removed ${JSON.stringify(before)}, ${files} picture files, admins removed: ${removeAdmins.join(", ") || "none"}`);
}

main()
  .catch((e) => {
    console.error("reset-test-data failed", e);
  })
  .finally(() => prisma.$disconnect());
