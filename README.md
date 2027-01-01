# Hon. Abiodun James Faleke: website, field reporting & monitoring

One Next.js app for **Hon. Abiodun James Faleke (APC)**, Member of the House of Representatives for **Ikeja Federal Constituency**, Lagos, and Chairman of the House Committee on Finance. Election day: **Saturday 16 January 2027**.

The same day holds three elections, and every polling unit in the constituency reports all three: **House of Representatives** (Ikeja Federal Constituency), **Senate** (Lagos West) and **Presidential**. Each has its own live count, final result and result sheet; figures cover the constituency's polling units only.

APC candidates on the day (built in as defaults; admins can edit them under **Setup → Elections**):

| Election | APC candidate |
|---|---|
| Presidential | Bola Ahmed Tinubu, running mate Kashim Shettima |
| Senate, Lagos West | Abimbola Salu-Hundeyin (replacement primary, 10 Dec 2026, after the death of Sen. Idiat Adebule) |
| House of Representatives | Hon. James Abiodun Faleke |

Governorship and State Assembly elections are on a separate day (6 February 2027) and are not part of this app.

| Path | Who | What |
|---|---|---|
| `/` and the site pages | The public | Biography, the Ikeja Ledger (projects), legislative record, constituency and wards, press, Election 2027 voter guide |
| `/field` | Polling unit agents (phones, installable PWA) | Registered voters once, then for each election (Reps · Senate · President): live count, final count and result sheet; I-Report pictures, raise a concern, messages from the situation room |
| `/monitor` | Campaign back office | A card per election and live totals per ward and unit for each, flags from every election, pictures, concerns and escalation, announcements, agents and PINs, elections setup (APC candidate names, open/close), CSV export |

Set `FIELD_HOST` / `MONITOR_HOST` to serve the two apps on their own subdomains (e.g. `field.honfaleke.com`, `monitoring.honfaleke.com`); on any other host they live under `/field` and `/monitor`. The website is indexed; `/field`, `/monitor` and `/api` send `noindex` and are disallowed in `robots.txt`.

## Content: every claim has a source

All biography, project, legislative and press content is in [`src/content/record.ts`](src/content/record.ts). Every project, figure and milestone carries the public source it came from (Wikipedia, the National Assembly profile, national newspapers, House records), and the site links to it. Add new entries the same way: **no claim without a source**. The campaign office should send its own project register and photographs to extend the ledger.

Photos of Ikeja are openly licensed from Wikimedia Commons and credited on the page (`src/components/photo-credit.tsx`). Photos of Hon. Faleke were supplied by the campaign and are stored as optimised copies in `public/images/faleke-*.webp`.

## Polling units

`prisma/data/polling-units.json`: the 10 INEC wards (registration areas) of Ikeja LGA (code 11) and their 360 polling units, from INEC's *Directory of Polling Units, Lagos (revised January 2015)*. INEC created more units in 2021; add them to the JSON (the seed only adds missing units and never overwrites figures).

## Three elections

Each unit's INEC register is one number, shared by the three elections (it locks once any final count is sent). Each election's current figures are in `UnitResult` (one row per unit and election); every submission is in `Report`, tagged with its election, and result-sheet pictures carry theirs. The back office sets the APC candidate shown for each election, and can close one, under **Setup → Elections** (closed elections keep their figures).

Before three elections were supported, the unit row held one set of House figures: the seed moves any such figures into `UnitResult` once and clears them. Those legacy columns are kept in the schema only so that `db push` never refuses a deploy; drop them after election day.

## Agents

Agent accounts are created only by back-office admins (Agents → Add agent, or CSV import). Each agent gets a random 6-digit PIN that avoids easy guesses, shown once with a WhatsApp message to send it.

## Run locally

```bash
cp .env.example .env   # DATABASE_URL, SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, VAPID_* (optional)
npm install
npm run setup          # prisma generate + db push + seed
npm run dev
```

Before pushing, check the release gate from a clean clone: `npm run deploy:build`.

## Deploy (Railway)

Config as code in `.railway/railway.ts`: one `web` service (`npm run deploy:build` / `npm run deploy:start`, health check `/api/health`), Postgres, and a volume at `/data` for photos (`UPLOAD_DIR=/data/uploads`). Keep **one replica**: live updates use an in-process event bus.

Built by Techvaults.
