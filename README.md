# Lace by La Luz

A Next.js storefront for lace veils, a matching gift program and a studio inbox. The **Traveler Collection** invites visitors to collect designs inspired by church communities and suggest the next destination.

[View the six-page lookbook](public/brand/traveler-collection.pdf) · [Catálogo en español](public/brand/coleccion-viajera.pdf) · [Review the sample brief](TRAVELER.md) · [Browse the logo and pendant artwork](public/brand)

## Run a preview

Use Node.js 24 and npm 11. The project serves Inter and Cormorant Garamond locally. Leave the provider settings unset for a local preview. Values in [.env.example](.env.example) illustrate the format only.

```sh
npm ci
npm run dev
```

Start at [localhost:3000](http://localhost:3000). The preview uses example catalog and admin data. It can prepare a contributor email for the visitor to send. Checkout requires a configured store.

| Route | What to try |
| --- | --- |
| [Español](http://localhost:3000/es) | Explore the four chapters of the family story. Switch languages on a product and check the selected shade, cart and passport. |
| `/#collections` and `/#signature` | Compare prices across the lines and magnify the proposed 19 mm rosette pendant in gold, rose gold, copper and silver tones. |
| `/craft` | Scroll through the illustrated workroom. At the end, play or pause the silent pendant film. Automatic playback respects reduced motion and data saving. |
| `/lookbook?look=rosa-veil&color=Dusty+Rose` | Drag the seam between the portrait and a style detail or use the keyboard. Try the color in the cart. The close-up illustrates the pattern across shades. |
| `/design` | Choose a motif, thread and pendant finish. Print a keepsake card with the destination. Traveler sketches cannot be ordered. |
| `/gift` | Write and print a card. Applying its text to the cart makes it an order note. No card image is uploaded. |
| `/impact` and `/contact?subject=church` | Filter the giving report by year and print it. Request veils for a church privately. With no database these are labeled examples and a local draft. |
| `/traveler` | Rotate the globe or use **Find your church**. Choose a place, switch motifs under **Explore the embroidery**, then copy the link or prepare a private suggestion. |
| `/traveler#photographs` | Browse credited photographs from Mi Iglesia. Choose a destination from a photograph and explore its motif options. |
| `/traveler/guadalajara` | Print a 4 × 6 inch keepsake, save the stamp or read the example giving story. |
| `/traveler/passport` | Review or remove saved designs. Clearing browser storage removes them. |
| `/traveler/contribute` | Suggest a church detail or share a memory for private review. |
| `/admin/inbox?filter=traveler` | Review submissions, save a draft and follow up manually. |
| `/shop` and `/cart` | Choose a color and quantity, add a gift note and check shipping. |
| `/press` | Download the logo, rosette and lookbook. |

## The storefront

See the [search and sharing checklist](SEO.md) for canonical URLs, social cards, search engine access and launch checks. The [veil guide](http://localhost:3000/shop#veil-guide) matches available styles in the browser. Vela stays in the private studio.

The home page draws the rosette once per tab session. Use **Replay logo** in the footer to see it again. The visitor can dismiss the opening with a tap, a key or a scroll. Reduced motion skips the opening and automatic slide changes. The carousel also supports swiping, arrow keys and a pause control. Open **Quick view** on a product to compare colors without leaving the page. On a Traveler design, **Enlarge** opens the embroidery, drape and pendant gallery.

### Collections and prices

Essentials, Signature and Limited use the catalog collection names. Price ranges come from the available colors in the current inventory. Try [Essentials](http://localhost:3000/shop?collection=Essentials) or [a Spanish color search](http://localhost:3000/es/shop?collection=Signature&q=rosa). The [collection notes and Traveler estimate](src/lib/collections.ts) are separate from checkout. The medium-length chalina rests on the shoulders. Its front tips sit near the collarbone and the back reaches the tops of the shoulder blades. The 19 mm engraved rosette pendant is a concept secured flush with two eyelets at the reinforced edge. Match ivory and cream with gold tone, pink with rose gold, olive with copper and white or periwinkle with silver. The illustrated finishes make no claim about precious metal content. The pendant and embroidered motif are pending sample approval and are excluded from current orders.

Before activating checkout, reconcile the actual inventory with each photograph, SKU, size and description. Historical seed data and connected stores may include longer cuts such as Serena. Replace old sample descriptions only after verifying the product. Confirm the actual length before promising a particular fit.

The [atlas notes](TRAVELER.md#keeping-the-atlas-current) explain how to refresh the public LLDM listings and preserve photo attribution. The four edition pins and the examples on the giving journey have separate meanings. A directory listing does not indicate a delivery, partnership or endorsement.

### Maintaining both languages

English keeps the original URLs. Spanish starts at [`/es`](http://localhost:3000/es) and uses Mexican Spanish and USD prices. Both versions use the same [page files](src/app/%5Blang%5D). Use [StoreLink](src/components/StoreLink.tsx) inside the storefront and add new top-level public paths to the English rewrites in [next.config.ts](next.config.ts). Keep the admin and API paths unprefixed.

- Add translations for new catalog text in [catalog-i18n.ts](src/lib/catalog-i18n.ts). Text without an exact match appears as entered by the merchant. Keep the original color names and SKUs for stock and orders.
- Add portraits and detail images in [public/images/shop](public/images/shop). Match the product slug and catalog color in [veil-images.ts](src/lib/veil-images.ts) and write descriptions in both languages. Check the shop card, quick view, product gallery and cart.
- The portraits, [campaign scenes](public/images/craft), stitch details and [family scenes](public/images/story) are generated illustrations. Verify the colors and lace against finished samples before using them for sales. The [family archive photograph](public/images/founders.jpeg) is shown separately.

## A working day in the store

Read the [AI and connections guide](AI.md) for Vela, private GPT Actions, export permissions and the read-only MCP server. See the [studio guide](OPERATIONS.md) for a sample restock, staff and owner permissions, refund handling and the upgrade checklist.

In a local preview, [open the admin overview](http://localhost:3000/admin). The sample period ends on April 12, 2026. Demo inventory and deliveries are examples. Use **Quick switch** or Ctrl/⌘ + K to find a page or playbook.

| Task | Where to go | What to check |
| --- | --- | --- |
| Review sales | `/admin` | Switch between 7 and 14 days. Select a day for its total or export the period as a CSV. Order count includes all orders placed. Sales sum paid, processing, shipped and delivered totals including shipping and taxes. Use Stripe for settlement and refunds. |
| Pack a batch | `/admin/shipping` | Select ready orders. Print a pick list, price-free packing slips or an address sheet. Enter tracking and confirm each handoff separately. |
| Review a sale | `/admin/orders?status=to-ship` | Start with the oldest paid or processing order. Search by name, order number, email or tracking number. Verify the recipient, note and quantities. **Print packing slip** omits prices. Older orders can lack a recipient name and require verification. |
| Check stock | `/admin/inventory` | Search by SKU. Inspect movements, check the low-stock list and review any paid orders on hold. Only the owner can assign missing units. |
| Plan production | `/admin/production` | Compare quotes, approve samples and track batches and inspections. See the [production guide](PRODUCTION.md). |
| Plan campaigns | `/admin/marketing` | Review bilingual campaigns and export approved copy. [Customer reminders](MARKETING.md) also appear in Follow-ups. |
| Confirm giving | `/admin/mission` | Check evidence privately and review the release separately. See [delivery reporting](OPERATIONS.md#delivery-reporting). |
| Review pricing and workload | `/admin/chat?quick=review` | Owners can compare estimated contribution at trial prices, inspect the giving and production queues and prepare a follow-up. |
| Compare sourcing | `/admin/sourcing` | Owners can test a batch, inspect references, download a supplier request or save a trial in one browser tab. Use the [costing notes](TRAVELER.md#costing-one-production-run) to read the projection. |
| Order supplies | `/admin/purchasing` | Add a supplier, print an order and record delivery. A confirmed receipt adds the ordered units once. |
| Plan a price | `/admin/margins` | Compare direct costs and gift commitments with a trial retail price. Save private estimates by color. |
| Review the month | `/admin/books` | Record or void a paid expense. Compare receipts, refunds, taxes and expenses. Export the ledger as CSV. |
| Plan stock | `/admin/replenishment` | Estimate shortages by SKU. Adjust lead time and safety stock and check open deliveries. |
| Connect a private GPT | `/admin/connections` | Prepare a shareable brief, choose permissions and configure a private integration. Sample keys grant no access. |
| Track next steps | `/admin/follow-ups` | Review suggestions, add reminders and mark tasks complete. |
| Get a briefing | `/admin/chat` | Ask Vela what needs packing, which colors are running low and how many gifts need matching. Quick questions work without an AI key. |
| Update counts | `/admin/products` | Search by SKU, color or product. Review low and sold-out colors. In a connected store, owners can set the count and warning threshold per color. Staff can view the catalog. Confirm any initial value of 999 against actual supply. |
| Add a product | `/admin/products/new` | An owner creates a hidden draft, adds colors and quantities, checks pricing, then publishes it. All colors use one price. Featured styles get priority in the three available homepage positions, in catalog order. |
| Review contributions | `/admin/inbox?filter=traveler` | Follow up manually. Ask for separate permission before publishing a story or using a proposed detail. |
| Track gifts | `/admin/mission` | Pending, assigned and delivered quantities count individual veils. Assigned includes shipments still traveling. Open a list to inspect the corresponding gift records. |
| Prepare assistant tasks | `/admin/playbooks` | Review and edit the prompt before sending. The preview leaves sending off. In the connected store, inspect the resulting chat and review proposed actions in Approvals. |

## Check a change

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

The tests cover the edition assets, passport recovery, consent and inbox filtering, admin permissions, order calculations and payment handling. They use doubles for external services. Repeat the visitor flows above at phone and desktop widths against the production build.

## Connect a store

Use a staging project and test credentials first. Keep secrets in untracked `.env.local` or the host's environment settings. Set `NEXT_PUBLIC_SITE_URL` to the intended origin before building. Rebuild when changing any public variable.

1. **Database and access.** For a new Supabase project, review and apply [migrations 0001 through 0023](supabase/migrations) in order. Review the seed data before using it. For an existing database, check the applied history first. Expose the `lace` schema in the Data API, configure Auth redirect URLs, and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and server-only `SUPABASE_SERVICE_ROLE_KEY`.
2. **Owner.** Set `LACE_OWNER_EMAIL` before the owner's first verified sign-in. Check every owner and staff link in `lace.app_users` against Supabase Auth, particularly any first visitor promoted by older versions. The setting does not rewrite existing roles. Test that an unrelated signed-in account cannot read the inbox.
3. **Messages.** Confirm the studio controls `hello@lacebylaluz.com`. Configure `RESEND_API_KEY` with a verified `LACE_FROM_EMAIL` for notifications and replies. See the example environment file for sender name and reply-to overrides. With just Supabase, staff can receive submissions and save drafts. With just Resend, submissions go to the support mailbox. With neither, the visitor must send the prepared email themselves.
4. **Checkout.** Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. Register `/api/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `payment_intent.payment_failed`, `refund.created` and `refund.updated`. The server checks the live catalog, variant stock and prices before starting a session. Shipping is US only and costs $5.99 below a $75 subtotal. Confirm both shipping tiers, delayed payment, webhook retries, gift notes and the resulting order and matching gift records in staging.
5. **Optional services.** Follow [AI.md](AI.md) to select a model for the studio and review the separate concierge API setting. `NEXT_PUBLIC_GA_ID` enables analytics. Review the privacy notice and actual data flows before enabling either.

## Before accepting orders

- Verify inventory, images, margins, shipping promises, returns and gift commitments. Traveler designs stay in preview until the studio approves samples and creates real catalog variants. The Journey map currently illustrates example records.
- Apply all outstanding migrations through 0023 before deploying this version. A checkout session does not reserve units. A confirmed payment writes the order, items, gift commitment and available stock deductions together. Inventory holds block shipment until an owner resolves them. Run the [fulfillment review](supabase/checks/fulfillment-review.sql) for older sales. Compare Stripe with order and gift records before launch.
- Run a full staging purchase, refund and contributor round trip. Verify mail delivery to a controlled address and make sure private submissions stay out of public pages and assistant drafting.
- The [May 2026 audit](AUDIT.md) is a historical snapshot. Recheck the specific finding against current code and provider configuration before relying on it.
