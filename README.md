# KONTROL — Run your business. Own your control.

KONTROL is a mobile-first business workspace for businesses across different industries. It brings financial records, resources and everyday operational follow-through into one business-separated workspace.

## What changed in this upgrade

- Rebranded the app as **KONTROL**, including the sign-in screen, browser title, sidebar identity and new logo assets.
- Replaced **Smart Sheet** in the navigation with **Business Control**.
- Added persistent Business Control records: tasks, reminders, follow-ups, commitments and manually recorded activities.
- Redesigned **Resources** as a flexible business register for products, vehicles, equipment, property, livestock, crops, supplies, services and other resources.
- Preserved existing financial workflows, business switching, transactions, balances and stock movement history.

## Backend migration — applied to the connected project

This upgrade adds a Supabase migration at:

`supabase/migrations/202612040001_kontrol_business_control_and_resources.sql`

The additive SQL migration has already been applied and verified on the connected KONTROL Supabase project (`bdrdhjzwzrswbrglpxhu`). It is included in this ZIP for source control and for setting up a separate environment. Do not run it against MOVA or OreConnect.

### Apply the migration

1. Open the Supabase dashboard for the KONTROL project.
2. Open **SQL Editor** and create a new query.
3. Open the migration file from this ZIP and copy its complete contents.
4. Paste it into SQL Editor and run it once.
5. Confirm that `business_actions` exists and that `catalog_items` has the new resource columns.
6. Deploy the updated frontend to Vercel after the migration succeeds.

The migration is additive. It does not delete existing catalog items, stock movements, transactions, balances, businesses or users. Existing catalog records are assigned a compatible resource type so they remain visible in Resources.

The new `business_actions` table has row-level security. Members can read records for their own business; creating, editing and deleting records requires the existing `manage_transactions` permission. Resources continue to use the existing `manage_catalog` permission. Stock movements still require the existing `manage_stock` permission.

## Important behaviour and limitations

- Business Control records are stored in Supabase and scoped by `business_id`.
- The reminder date/time is stored, but automatic push, email and WhatsApp notifications are not configured.
- Activity entries are manually recorded; this release does not automatically generate a complete audit timeline of every action elsewhere in the app.
- Resource types have their own relevant fields. Stock quantity is used only for products and supplies; vehicles, equipment, property, livestock and crops do not need a stock unit or selling price.
- Existing stock movement history remains the source for tracked quantities. Editing the quantity shown on an existing resource does not rewrite historical stock movements.
- This migration does not change payment processing, subscriptions or team invitation edge functions.

## Environment

Set these Vercel environment variables using the KONTROL Supabase project:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Never put a Supabase service-role key in frontend environment variables.

## Local development

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Set the two environment variables above.
4. Run `npm run build` to type-check and build.
5. Run `npm run dev` to preview locally.

## Logo files

- `public/brand/kontrol-mark.svg` — app icon / standalone mark.
- `public/brand/kontrol-logo.svg` — horizontal KONTROL wordmark on navy.

The old LEDGERLY logo files are left in place for backwards compatibility but are no longer used by the updated app shell.
