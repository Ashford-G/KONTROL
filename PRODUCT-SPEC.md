# KONTROL product direction

**Brand:** KONTROL  
**Tagline:** Run your business. Own your control.

KONTROL is a business operating workspace, not a spreadsheet-only or shop-only product. Its shared workflows are designed to be useful across retail, services, agriculture, transport, vehicle sales, equipment-based businesses and larger organisations.

## Core modules

- **Overview:** financial position and recent activity.
- **Money in & out:** income and expense records.
- **Business Control:** tasks, reminders, follow-ups, commitments and manually recorded activities.
- **Resources:** a flexible register of products, vehicles, equipment, property, livestock, crops, supplies, services and other business resources.
- **Debtors & creditors:** outstanding amounts and counterparties.
- **Loss alerts:** stock-level warnings for tracked items.
- **Reports / Daily report:** financial summaries.
- **Team / Settings:** account and workspace administration.

## Business Control

Each record belongs to one business and has a type, title, optional description, optional contact, status, priority, due date and optional reminder timestamp. Supported types are task, reminder, follow-up, commitment and activity.

Reminder timestamps are stored but no automatic notification delivery is configured in this release. Activity records are manually entered; automatic audit-event capture is a separate future improvement.

## Resources

Resource type controls which fields are relevant. Products and supplies can use stock quantities. Vehicles, equipment, property, livestock, crops and other resources can use their own identifying details, status, location and values without being forced into stock-unit fields.

## Data and access

All new operational records are scoped to `business_id`. Business Control reads are available to active business members; writes use the existing `manage_transactions` permission. Resource writes use `manage_catalog`, and stock movement writes continue to require `manage_stock`.
