# Hon. Abiodun James Faleke: website, field reporting & monitoring

One Next.js app for **Hon. Abiodun James Faleke (APC)**, Member of the House of Representatives for **Ikeja Federal Constituency**, Lagos, and Chairman of the House Committee on Finance. Election day: **Saturday 16 January 2027**.

| Path | Who | What |
|---|---|---|
| `/` and the site pages | The public | Biography, the Ikeja Ledger (projects), legislative record, constituency and wards, press, Election 2027 voter guide |
| `/field` | Polling unit agents (phones, installable PWA) | Live count, final count, I-Report pictures, raise a concern, messages from the situation room |
| `/monitor` | Campaign back office | Live totals per ward and unit, flags, pictures, concerns and escalation, announcements, agents and PINs, CSV export |

Set `FIELD_HOST` / `MONITOR_HOST` to serve the two apps on their own subdomains (e.g. `field.honfaleke.com`, `monitoring.honfaleke.com`); on any other host they live under `/field` and `/monitor`. The website is indexed; `/field`, `/monitor` and `/api` send `noindex` and are disallowed in `robots.txt`.

## Content: every claim has a source

All biography, project, legislative and press content is in [`src/content/record.ts`](src/content/record.ts). Every project, figure and milestone carries the public source it came from (Wikipedia, the National Assembly profile, national newspapers, House records), and the site links to it. Add new entries the same way: **no claim without a source**. The campaign office should send its own project register and photographs to extend the ledger.

Photos of Ikeja are openly licensed from Wikimedia Commons and credited on the page (`src/components/photo-credit.tsx`). Photos of Hon. Faleke were supplied by the campaign and are stored as optimised copies in `public/images/faleke-*.webp`.

## Polling units

`prisma/data/polling-units.json`: the 10 INEC wards (registration areas) of Ikeja LGA (code 11) and their 360 polling units, from INEC's *Directory of Polling Units, Lagos (revised January 2015)*. INEC created more units in 2021; add them to the JSON (the seed only adds missing units and never overwrites figures).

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
