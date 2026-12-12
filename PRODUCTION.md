# Production

Open [Production](http://localhost:3000/admin/production) as an owner. One run represents one design, fabric and color. In the disconnected preview, use the fictional Guadalajara sample or **New sample**. Demo edits last for this tab and **Reset examples** clears them.

## From sample to inspection

1. Save a trial in [Sourcing](http://localhost:3000/admin/sourcing). Choose the same collection in Production and load the saved trial in that tab, or adjust the example assumptions directly. Loading a trial replaces cuts, rates and quotes. Record the material, pattern revision and development notes. The artwork reference is a file name or identifier. Keep the file in your own design archive.
2. Compare up to six like-for-like fabric quotes in USD. Pick names from [Purchasing](http://localhost:3000/admin/purchasing) or type prospective suppliers. Quotes are snapshots. Enter the price per yard or per separate 3 m pack, minimum in those units, total inbound freight and duty, lead days, and expiry or negotiated terms. Verify usable width, cut direction and edge repeats with each supplier. Selecting a quote replaces the corresponding fabric, minimum and inbound figures in the estimate.
3. Choose a quote and **Save sample**. Check drape, seams, wash results, color and marks on the physical sample before approval. Traveler requires the embroidery reference. **Withdraw approval** to revise a sample before cutting. Cancelling a batch leaves its record in the register.
4. Confirm materials and arrangements separately with the maker. **Record start** locks the approved run. Once rework is finished, count accepted veils, record opened fabric units and tabs used, enter inspection findings, then confirm the rejected count. Inspection is final. Use a separate inventory reconciliation for accepted pieces and avoid double-counting a supplier receipt.

## Interpreting estimates

The forecast charges all purchased minimums to the batch. It assumes one veil per US order and includes one delivered gift per sale. The revised cash estimate charges setup, labor and packaging for the whole run, credits only accepted units sold, and adds any excess fabric and whole tab lots at quoted rates. Check repeat minimums, extra freight, taxes, overhead, refunds and discounts separately. These projections leave live stock, checkout, supplier orders, payments and messages untouched.

## Connected stores

Apply [migration 0021](supabase/migrations/0021_production.sql) in sequence on staging before deploying the new page. Exercise [the transaction tests](supabase/tests/production.sql) only on a disposable database. The private register uses owner checks for server reads and API submissions. A service-only database function checks ownership again, locks a single batch, requires the current revision and records each transition in the existing audit log without supplier or design details. On a conflict, reload the register before retrying. A failed connected read never substitutes demo data.
