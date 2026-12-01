# LEDGERLY Product Scope

This project follows the user's uploaded *Business Book: Product and Architecture* (8 pages, draft v1), with the agreed brand/name and pricing updates:

- App name: LEDGERLY (user-selected)
- Logo: supplied LEDGERLY logo screenshot, included under `public/brand/`
- Pro price: US$2/month (user-updated from the document's earlier $2 proposal; this matches the document)
- Tagline: Track · Manage · Grow

The agreed Pro trial is 7 days. Supported currencies include USD, ZiG (ZWG) and ZAR (South African Rand). The main account creator is the business owner/manager: they control billing, business settings, team invitations, exports and employee permissions. Employees receive only the modules explicitly granted by the owner/manager; administrative controls remain restricted. The source specification covers money in/out, daily profit, cash counts, stock and shrinkage, debtors/creditors, loss alerts, daily WhatsApp summary, team roles, offline sync, append-only ledger, trial/subscription entitlements and exports. See README for the implementation boundary and launch milestones.


## Multi-industry product direction

LEDGERLY must support different small-business models, including retail, hospitality/food, personal care, wholesale, trades, professional services, freelancers, agriculture, manufacturing and transport/logistics. Stock/resource tracking is an optional Pro module for businesses that need it; it must not define the entire product experience. The prototype now starts without seeded sample transactions or products and offers a business-type selector under Settings.
