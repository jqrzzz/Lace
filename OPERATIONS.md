# Running the Lace studio

## Try a delivery without placing an order

With provider settings empty, open [Purchasing](http://localhost:3000/admin/purchasing). Use fictional details only. Sample suppliers, deliveries, cost estimates and expenses are stored locally in the current browser.

1. Find **SAMPLE-1002**. Choose **Receive stock**, review the delivery, then **Confirm receipt**. The example adds eight Pearl White Grace veils, bringing the count to ten.
2. Choose **Review margin** on the received line. Use the $14.50 receipt for materials, then try changing the selling price. For a $49 sale under the example assumptions, $16.65 remains after direct costs and one delivered gift.
3. Save the costs. Refresh to verify that the trial price resets to the catalog price. The cost card, purchasing ledger and catalog price are independent.
4. Check **Inventory** for the receipt and **Ask Vela** for the revised shortage count. Try printing a batch from **Shipping**. All sample paperwork is marked for practice.
5. In **Books**, record a payment, export the month and void the practice entry. The sample month is April 2026. The month, cost card and purchasing demo each have a separate reset control.

## Staff and owner responsibilities

| Area | Staff | Owner |
| --- | --- | --- |
| Shipping | Check recipients and items, print selected documents, add tracking, confirm handoff | Also correct a verified US address before handoff |
| Inventory | View counts, changes and paid orders awaiting stock | Also correct counts, receive deliveries and release holds |
| Purchasing, margins and books | No access | Manage suppliers, deliveries, estimates, payments and exports |
| Vela | Read the briefing and review permitted proposals | Also approve money actions and issue refunds |
| Restock planner | Compare demand, open purchases and held units | Also start purchase drafts |
| AI & connections and Follow-ups | No access | Prepare briefs, manage integration keys and review private tasks |

For provider settings, report fields and a private GPT walkthrough, see [Vela and private connections](AI.md). You can also try Quick answers and review playbook prompts while disconnected.

### At the packing table

Start with the oldest orders in **Shipping**. A pick list groups units by SKU. Packing slips omit prices. An address sheet contains private customer information and carries no postage. Keep printouts secure and discard superseded copies after any address change. Buy postage separately and mark the shipment only after handoff. Recording tracking or marking a shipment does not email the customer.

For missing details, open the order. Verify corrections with the customer first. Only an owner can save a corrected US address. During an inventory hold, check the exact purchased color and remaining quantity. For a missing or unknown SKU, match the original item before confirming. If a match is uncertain, pause fulfillment and contact the buyer. A release requires enough units for every missing line. Previously deducted units remain allocated.

### Replenishing a color

Open **Restock planner** first. It projects the last 28 days of unit sales over the delivery window and safety period, initially 14 plus 7 days. Each color’s target is the larger of that rounded-up demand or one above its alert level. Add any unfilled paid units. Subtract shelf stock and open ordered units. The suggestion never falls below zero. Resolve unmatched holds separately and check delivery dates, placeholder quantities and unusual sales before placing an order.

Use **Restock** on an inventory row. Saving a draft, printing a purchase order and marking it ordered do not contact the supplier or move money. Confirm the order directly with the supplier. Record a receipt only after the complete shipment is counted. Partial deliveries stay open until complete. Avoid counting the same units again through the product editor. Review initial placeholder counts of 999 against physical stock.

Stock deductions happen when payment is recorded. Two people can still pay for the last unit. Each paid sale is retained and a shortage puts that order on hold. A matched gift is a separate mission commitment. It does not remove a second unit from sale inventory. Track gift production and delivery separately.

### Pricing and month end

**Margins** models one veil per US checkout and one delivered gift. Enter the landed cost of the sold veil, finishing, packaging, customer delivery, the complete delivered gift cost, and actual processor rates. A supplier receipt can replace the first figure when chosen explicitly. Add any inbound costs the quote omits.

- Receipts equal the trial price plus $5.99 customer shipping below $75. Shipping is free at $75 and above.
- The payment fee combines a flat fee and a percentage of pre-tax receipts, rounded to cents. Contribution equals receipts less direct costs and that fee. Margin divides contribution by receipts.
- The suggested whole-dollar price assumes no shipping credit. Overhead, discounts, returns, taxes and mixed baskets can change actual results. Saving costs leaves public prices alone.

**Books** uses USD orders by original order month in UTC, including recorded successful refunds against those orders. Enter paid expenses once, including supplies, processor fees, actual shipping and mission costs. Purchase orders and planning estimates create no expense entries. To fix an expense, void it and record its replacement. The report withholds contribution when a recorded refund is uncertain or the retained tax on a partial refund is unknown. Compare the CSV against Stripe, bank statements and receipts. This is an operating report and does not calculate taxable income or settlement dates.

**Refunds** require an owner and a verified Stripe payment. A blank amount requests the original full total. After a partial refund, check Stripe and enter the exact remaining amount if appropriate. Reuse the same open form for a network retry. When an outcome is uncertain, check Stripe and the audit timeline before starting any new request. Successful refunds are counted once per Stripe refund ID. A fully refunded order leaves the shipping queue. Review physical returns and gift commitments separately. No automated restock or cancellation of a matched gift occurs.

## Delivery reporting

1. Screen **Church veil request** messages in the private Inbox. Verify the request with a contact authorized to represent the congregation. Leave recipient names out of the conversation. A request creates no gift or delivery.
2. In **Mission**, assign a gift commitment and record shipment and delivery separately. Buyers can see progress for their own orders at `/account/orders` while signed into a confirmed account. This is an account update. No tracking email is sent.
3. The owner checks the delivery evidence and records a private reference. Store the document itself securely outside Lace. Use a city center for the public map. Confirm publication rights and review the optional story for identifying details and separate permission before publishing.
4. Check the release on `/impact` in both languages. Select a year and print the report. It groups delivered veils by city, country and UTC year. Unpublished deliveries are excluded. The disconnected demo, the Journey illustrations and the Traveler directory are separate from verified results.
5. Withdraw a release if permission changes. Revoke verification if the supporting evidence is incorrect. Check the refreshed public report. Previously printed copies cannot update automatically.

## Upgrading a connected store

1. Back up the database, verify the migration history and rehearse in staging. For a project at 0009, apply [0010 through 0023](supabase/migrations) in order before deploying the code. Use PostgreSQL 15 or later for the security-invoker view. Keep the service key server-side. Check that PostgREST has reloaded the exposed `lace` schema.
2. Review [open orders](supabase/checks/fulfillment-review.sql) against Stripe, physical counts and prior giving records. Older checkouts are never deducted retroactively. Payment retries preserve existing orders, including any incomplete legacy records. Resolve those individually before shipping.
3. Configure the signed Stripe webhook events in [README](README.md#connect-a-store). Verify payment success, delayed payment, duplicate events, a short-stock sale and two partial refunds in test mode. Confirm the order, receipt, matching gifts, movement log and monthly totals. Refunds made outside the site depend on delivery of successful Stripe refund events. Earlier refunds need reconciliation.
4. Sign in separately as an owner, staff member and customer. Check private pages and API access. Test a supplier receipt, a stale cost save, a corrected address, a stock hold, packing documents and an expense void. Check the live AI provider separately if enabling free-form Vela chat.
5. Monitor failed webhooks and reconcile exceptions. Confirmation mail is best effort after checkout commits. A duplicate event does not resend the receipt. A refund recorded first by the webhook may require separate customer follow-up.

### Updating from 0019

Coordinate the database change with this release. Migration 0020 replaces the old direct buyer read policies with the account history function. Test a confirmed buyer and a changed email in staging. The public report needs approved delivery records. Migration 0021 adds [production](PRODUCTION.md). Migration 0022 adds [owner reporting](AI.md) and two optional key permissions. Existing integrations keep their prior access. Migration 0023 adds the [campaign calendar](MARKETING.md). Confirm a test draft cannot send mail or publish a post.

### Local regression checks

Run the npm checks in the README. The SQL suites below are for a **disposable test database only** with the migrations applied and Supabase roles available. They roll back fixtures, but PostgreSQL sequences can advance.

```sh
set -e
for file in src/app/api/webhook/checkout.integration.sql src/app/api/admin/purchasing/purchasing.integration.sql supabase/tests/*.sql
do
  psql -X -v ON_ERROR_STOP=1 "$TEST_DATABASE_URL" -f "$file"
done
```
