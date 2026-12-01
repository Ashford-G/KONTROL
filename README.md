# LEDGERLY — Track · Manage · Grow

A mobile-first business management frontend prototype for Zimbabwean small businesses.

## Brand and product decisions
- Name: **LEDGERLY**
- Tagline: **Track · Manage · Grow**
- Pro: **US$2/month**
- Visual identity: deep navy, emerald green and white
- Typeface: Inter (general-purpose sans-serif)
- The supplied logo concept is in `public/brand/ledgerly-logo.png`.

## Stack
- React + TypeScript + Vite
- Lucide React icons
- Recharts for business charts
- CSS design tokens and responsive layouts

## Run locally
1. Install Node.js 20 or newer.
2. Open this project folder in a terminal.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL printed by Vite.

For Vercel, import the GitHub repository and use:
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`

## Important: prototype vs production
This zip is a frontend starter/prototype. The dashboard navigation, responsive layout, charts, local demo transaction entry, search, WhatsApp share link and sample Smart Sheet are interactive. Demo transactions are stored in the browser's local storage.

It is **not yet connected** to Supabase, phone OTP, secure PIN authentication, real multi-user roles, cloud/offline sync, append-only audit records, live stock calculations, EcoCash payments, scheduled WhatsApp delivery or production Excel export. Do not enter real customer or financial data yet.

The supplied Business Book architecture calls for:
- Permanent Free plan: money in/out, daily profit and last 30 days
- 14-day trial of Pro
- Pro at $2/month: Smart Sheet, stock, loss alerts, WhatsApp daily report, debtors, full history and Excel export
- Pro data read-only after trial expiry; records retained and raw export always allowed
- Owner, Manager and Staff roles (up to 2 employees included)
- Offline-first recording and later sync
- Append-only ledger and audit trail

The prototype displays sample data to demonstrate the intended interface. Replace sample data with secured Supabase-backed queries before launch.

## UI/UX Pro Max skill
The requested open-source design skill is maintained at:
https://github.com/nextlevelbuilder/ui-ux-pro-max-skill

To install the full upstream skill into a compatible coding-agent workspace, run:
```bash
npx skills add nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max
```
Then restart/reload the coding assistant. The project-level `.agents/skills/ui-ux-pro-max/SKILL.md` contains the design workflow and project-specific constraints; the full upstream catalog and search scripts are not vendored in this starter.

## Next production milestones
1. Supabase schema, authentication and row-level security.
2. Append-only ledger with idempotent offline sync.
3. Inventory movement ledger and Smart Sheet formulas.
4. Cash closing counts, loss alert rules and audit history.
5. Debtors/creditors and shareable daily report.
6. Free/Pro entitlements, 14-day trial and EcoCash-compatible payment gateway.
7. Automated tests, privacy/legal review and pilot with real businesses.


## Business types and sample data

LEDGERLY is intended for retail, food service, salons, trades, professional services, freelancers, agriculture, manufacturing, transport and other small businesses. The prototype includes a Business Profile selector under Settings. Resource/stock tracking is optional; core money-in, money-out, debtor/creditor and reporting workflows are not shop-specific.

The frontend preview starts with an empty ledger and empty resource list. Earlier illustrative transactions and sample products have been removed; the interface does not seed fake business records. New entries created in this preview are stored locally in the browser only and are not yet production records.

Typography uses General Sans with system sans-serif fallbacks.
