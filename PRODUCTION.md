# Production

Open [Production](http://localhost:3000/admin/production) as an owner. One run represents one design, fabric and color. In the disconnected preview, use the fictional Guadalajara sample or **New sample**. Demo edits last for this tab and **Reset examples** clears them.

## Medium-length chalina and rosette sample

Fit the sample on a person. The lace should rest on the shoulders, with the front tips near the collarbone and the back reaching the tops of the shoulder blades. Check how it moves when the wearer turns or bows her head.

The **20 inches across by 30 inches along** the roll in Sourcing is a trial cut that includes finishing allowance. Adjust the dimensions for fit and pattern repeat, then recalculate the yield before placing an order.

| Lace | Suggested pendant finish |
| --- | --- |
| Ivory, cream or warm gold | Gold tone |
| Blush, pink or dusty rose | Rose gold tone |
| White, snow or lavender | Silver tone |
| Olive | Copper tone |

The proposed pendant is a **19 mm disc** engraved with the La Luz rosette. The finish names describe colors. Request the actual base metal, plating, weight, thickness and skin-contact documentation from the supplier. Inspect the rim and both eyelets for burrs. Stitch the pendant flush through both eyelets on a reinforced section of the hem. Keep the reverse soft and the pendant clear of the open mesh and the embroidered motif. Keep text and numbering on the keepsake card. The lace carries only the motif and pendant.

Record the sample weight in grams, the fit and the supplier reference in **Development notes**. Check for sagging, snagging, loose stitches and movement when the wearer turns. Test the intended wash and drying process on a sample and inspect for staining, discoloration or distortion. Revise any sample that pulls on the lace or fails these checks.

## From sample to inspection

1. Save a trial in [Sourcing](http://localhost:3000/admin/sourcing). Choose the same collection in Production and load the saved trial in that tab, or adjust the example assumptions directly. Loading a trial replaces cuts, rates and quotes. Record the material, pattern revision and development notes. The artwork reference is a file name or identifier. Keep the file in your own design archive.
2. Compare up to six like-for-like fabric quotes in USD. Pick names from [Purchasing](http://localhost:3000/admin/purchasing) or type prospective suppliers. Quotes are snapshots. Enter the price per yard or per separate 3 m pack, minimum in those units, total inbound freight and duty, lead days, and expiry or negotiated terms. Verify usable width, cut direction and edge repeats with each supplier. Selecting a quote replaces the corresponding fabric, minimum and inbound figures in the estimate.
3. Choose a quote and **Save sample**. Check drape, seams, wash results, color and marks on the physical sample before approval. Traveler requires the embroidery reference. **Withdraw approval** to revise a sample before cutting. Cancelling a batch leaves its record in the register.
4. Confirm materials and arrangements separately with the maker. **Record start** locks the approved run. Once rework is finished, count accepted veils, record opened fabric units and pendants used, enter inspection findings, then confirm the rejected count. Inspection is final. Use a separate inventory reconciliation for accepted pieces and avoid double-counting a supplier receipt.

## Interpreting estimates

The starting allowance of **$125 per 50 pendants** is an adjustable example across all four finishes. No metal supplier has quoted this rate. Enter the lot price with engraving, finish and reinforcement materials, then enter one-time tooling separately. Tooling starts at $0 pending a quote. Include attachment time in finishing labor. A fabric quote changes only the lace rate, minimum and inbound amount. Check that the latter covers both deliveries. The demo Guadalajara quote has a 10-pack minimum even when only nine packs are needed.

A finish follows a saved sourcing trial into Production and the supplier request. Earlier production records keep their existing trim rates. Selecting a pendant on a legacy sample clears the previous lot quantity and cost for review. Browser trials from before this design change cannot supply pendant rates.

The forecast charges all purchased minimums to the batch. It assumes one veil per US order and includes one delivered gift per sale. The revised cash estimate charges setup, labor and packaging for the whole run, credits only accepted units sold, and adds any excess fabric and whole pendant lots at quoted rates. Check repeat minimums, extra freight, taxes, overhead, refunds and discounts separately. These projections leave live stock, checkout, supplier orders, payments and messages untouched.

## Connected stores

Apply [migration 0021](supabase/migrations/0021_production.sql) in sequence on staging before deploying the new page. Exercise [the transaction tests](supabase/tests/production.sql) only on a disposable database. The private register uses owner checks for server reads and API submissions. A service-only database function checks ownership again, locks a single batch, requires the current revision and records each transition in the existing audit log without supplier or design details. On a conflict, reload the register before retrying. A failed connected read never substitutes demo data.
