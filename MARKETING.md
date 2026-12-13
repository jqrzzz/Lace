# Campaigns and customer care

## Plan a launch

Open **Studio → Marketing** at `/admin/marketing`. In a disconnected studio the sample calendar starts in the current UTC month. Use fictional text. Sample edits stay in the current browser tab and never sync into a connected studio.

1. Choose a date or **New campaign**. Choose Essentials, Signature, Limited or Traveler and Email, Social or Journal. This loads an editable English and Mexican Spanish starter. Changing the collection or format asks before replacing custom wording in both languages.
2. Check both language tabs and the storefront links. Use public product details. Leave out personal names, contact details, private stories, credentials, external links and HTML. Show medium-length chalinas resting on the shoulders, with the front tips near the collarbone and the back reaching the tops of the shoulder blades. Keep devotional portraits and statues out of the imagery. Present the embroidered motif and 19 mm rosette pendant as design previews. Show names and dates only in captions or on paper. Keep the lace free of text. Describe metallic finishes by color and wait for verified materials before making composition claims. Verify product availability, pricing and image rights before approving.
3. Save the draft, then start review. Read the two versions together. Return to draft to make changes. Approval requires an explicit check and applies to the saved text in both languages.
4. Copy a single approved version or download both as plain text. Each version contains its title, message and localized store link. Review the destination in your publishing tool. For email, verify consent, suppression lists, sender details and unsubscribe settings there.
5. Archive finished plans. Use **View archive** in the original month to find them again. Returning to draft clears approval.

The calendar is a private plan. Dates do not schedule delivery. Nothing sends or publishes here. The calendar has no recipient, mailing list or customer import. Automatic checks catch common accidental pastes but cannot recognize every name or private detail.

## Customer care

Owners and staff can open `/admin/customers`, search for a record and follow links to orders and recent conversations. **Next steps** looks for the oldest question still marked new or drafted among up to 50 messages matched by email. It also links to the most recent paid, processing or shipped order. Private Traveler submissions stay outside that history.

Only owners see **Care reminder**. Check recent tasks first, choose the reason and confirm a UTC due date. This creates a private to-do with a standard title and internal customer link. The customer's name, email, order data and message never enter the new task. Reopen the record from Follow-ups, then mark the task complete there. The customer page shows the five most recently updated reminders for that owner and record. This action never contacts the customer or changes consent.

## Connected studios

Apply `supabase/migrations/0023_marketing.sql` in migration order. The page checks the signed-in owner before reading that owner's calendar through the service client. Row-level security blocks direct browser access. `POST /api/admin/marketing` accepts only campaign fields, binds ownership from the session, and calls `lace.save_campaign`. Each save advances the revision. Review transitions cannot change copy. Stale writes return 409, so reload and compare before trying again. The audit records campaign ID, actor, action, revision, date, channel and collection. Copy stays out of the audit metadata.

Run `npx vitest run src/lib/lace/marketing.test.ts src/app/api/admin/marketing/route.test.ts src/app/admin/customers/care.test.ts`. Run `supabase/tests/marketing.sql` on a migrated disposable database for database permissions and transition checks.
