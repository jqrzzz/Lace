# The Traveler Collection · Series 01

[Open the six-page lookbook](public/brand/traveler-collection.pdf) · [Catálogo en español](public/brand/coleccion-viajera.pdf) · [View the brand artwork](public/brand)

Each design starts with a medium-length chalina that rests on the shoulders. The front tips reach the collarbone and the back falls to the tops of the shoulder blades. A single embroidered motif evokes the destination. The city name appears on the keepsake card and in captions. Keep the lace free of text. Beside the stitching, two small eyelets hold a round pendant flat against the reinforced edge. Its face carries the twelve-petal Lace by La Luz rosette. The proposed diameter is 19 mm, about the size of a US penny. The four finishes describe color. The base metal, coating and final weight still need sample approval.

Try the [interactive design studio](http://localhost:3000/design) to compare thread colors and pendant finishes for each motif. A traveler can save a stamp and print a card with room for a memory of the place.

These are independent proposals based on the [example communities](src/lib/gifted.ts) already in the project. The portraits and close-ups are AI-generated concept studies. The church names, participation and permissions need confirmation before a release.

| Design study | Place | Detail | Artwork |
| --- | --- | --- | --- |
| ![Ivory lace and sun](public/images/traveler/guadalajara.webp) | **01 · Guadalajara, México** | **Morning sun on ivory**<br>Alternate fine rays and curls around an open center. | [Portrait](public/images/traveler/guadalajara-portrait.webp) · [Stamp](public/brand/guadalajara.svg) · [Gold pendant](public/brand/guadalajara-label.svg) |
| ![Sampaguita on dusty rose lace](public/images/traveler/manila.webp) | **02 · Manila, Philippines** | **Sampaguita on dusty rose**<br>Set a white blossom with a gold center between two scallops. | [Portrait](public/images/traveler/manila-portrait.webp) · [Stamp](public/brand/manila.svg) · [Rose gold pendant](public/brand/manila-label.svg) |
| ![Acacia on olive lace](public/images/traveler/nairobi.webp) | **03 · Nairobi, Kenya** | **Acacia on olive**<br>Keep the canopy light with tiny knots at the tips of the gold branches. | [Portrait](public/images/traveler/nairobi-portrait.webp) · [Stamp](public/brand/nairobi.svg) · [Copper pendant](public/brand/nairobi-label.svg) |
| ![Andean peaks on periwinkle lace](public/images/traveler/bogota.webp) | **04 · Bogotá, Colombia** | **Andean peaks on periwinkle**<br>Follow three ridgelines and leave the mesh open between them. | [Portrait](public/images/traveler/bogota-portrait.webp) · [Stamp](public/brand/bogota.svg) · [Silver pendant](public/brand/bogota-label.svg) |

## Keeping the atlas current

The [pinned revision](src/lib/atlas/source.json) comes from [Mi Iglesia](https://github.com/jqrzzz/lldm). The initial import covers 1,376 public listings in 38 countries and territories. The [series pins](src/lib/atlas/series.ts) are city centers for the four concept editions. Manila and Nairobi have no matching church in this snapshot. Search results show directory records only. Closely spaced map points are grouped visually and each listing remains selectable by name. Drag the globe or use the arrow keys and Enter. Home returns to the selected place.

To refresh, review a trusted checkout of the directory, then run these commands in the Lace repository. The script imports the directory’s JavaScript modules locally.

```sh
node scripts/sync-atlas.mjs ../lldm
git diff --stat
npm test
```

- Check changes in `src/lib/atlas` and `public/church-photos`, including new and retired slugs. Remove any retired photographs after review. Keep [the original sources](https://github.com/jqrzzz/lldm/tree/main/lib/directory-data) available when updating the snapshot.
- Locations are rounded to hundredths of a degree for browsing. The import omits street addresses, personal contact information, schedules and broadcast links. The globe runs without map keys, live database access or location permission.
- The [photo records](src/lib/atlas/photos.json) give each photographer, original source and license. The 27 photos are unchanged copies and retain their individual licenses. Keep their credits with the photo viewer and directory. Map credits include [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and public domain [Natural Earth](https://www.naturalearthdata.com/) land and lakes at 1:110m.
- A copied URL carries only the directory or series identifier and motif, for example [Hermosa Provincia with the flower](http://localhost:3000/traveler?church=mx-guadalajara-hermosa-provincia&design=manila#stitch). The proposal form reads only known IDs, leaves contact fields empty and requires explicit consent. No data is sent to the studio when previewing a design.

## First sample

Start with Guadalajara. Drape the lace over the shoulders and mark a reinforced section of the border near the collarbone. Check the drape at rest and while turning the head before positioning the embroidery.

1. **Test the motif on an offcut.** Try widths of 20 and 28 mm inside a side scallop, clear of the cut edge. Compare both at arm’s length and on the head. Pick the smallest version that reads clearly without puckering. Have the maker digitize the embroidery for the actual mesh. The round stamp is for paper and screen.
2. **Fit the pendant.** Request a thin 19 mm sample with the engraved rosette, a polished rim, a smooth back and two opposed eyelets. Try it beside the embroidered motif on matching reinforcement hidden inside the dense border. Hand-stitch through both eyelets so it sits flat without pulling on the mesh. Record diameter, thickness, weight, base metal and finish. Request skin-contact documentation and check the sample for rough edges, hair snagging, discoloration, coating wear and secure attachment before approving a run.
3. **Check wear and care.** Examine the reverse for loose ends, check the drape and try the intended hand wash on the test piece. Compare the thread color, metal finish, snags and distortion after drying. Record the approved stitch file, thread codes, dimensions, material cost and labor per veil.
4. **Pair the keepsake.** Open the city page and choose **Print keepsake card**. Print at 100% with headers and footers off. The card measures 4 × 6 inches. Write the church, date and a personal memory on the reverse if more space is needed.

## Costing one production run

Open [Sourcing](http://localhost:3000/admin/sourcing) as an owner. Select a collection, replace the [example rates](src/lib/lace/sourcing.ts) with quotes and confirm the cut fits the usable width. A 3 m pack is cut separately, and all purchased minimums count against the run. Estimate one color and city at a time. The [reference list](src/app/admin/sourcing/References.tsx) links to public comparisons. Request itemized quotes for pendants, reinforcement, thread, digitizing, samples and production. Enter any one-time tooling charge separately for the run.

The starting Traveler model is **50 paid chalinas at $78 USD each**. The example cut measures 20 × 30 in including allowances. With 58 in of usable width and an 8% loss allowance, the layout fits two across and three rows in each 3 m pack. The model budgets nine packs at $14.99 and $125 for a lot of 50 engraved pendants including finish and reinforcement. These are illustrative estimates. Tooling starts at $0 pending a quote.

The model also assumes $50 setup, $6 embroidery per paid chalina, $65 inbound freight and duty, 30 minutes at $16 per hour and $2.25 packaging per sale. Paying for all stock and packaging up front requires $1,187.41. The separate $12 allowance per sale must cover the full cost of making, packing and delivering a gift. Confirm it with the studio before using these figures.

With one paid chalina per US order, $8.40 postage and 2.9% plus $0.30 card fees, the example recovers that outlay at 22 orders. Estimated contribution is $31.29 per order before overhead, returns, discounts and taxes. The batch view uses unrounded lot totals. Per-veil margins use costs rounded to cents. Use the slider to test slower sales and the private CSV to keep the assumptions.

A trial stays in the current browser tab. Standard collections can load a saved trial for review in **Margins**. Live cost cards require the existing owner save action. The Traveler concept has no SKU. Downloading a maker request excludes private rates and sends nothing. Check the shipment destination, finish samples, final quantity and supplier terms before contacting anyone.

## Working with contributors

Collect one specific memory through `/traveler/contribute` or `/es/traveler/contribute`. A useful question is “What makes you feel at home as soon as you reach the church?” A tile, flower or line of a window gives the maker a starting point.

Open `/admin/inbox?filter=traveler` for submissions stored in Supabase. The contributor agrees to private review and follow-up only. The app excludes these notes from automated inbox drafting and does not publish them. Before using an idea, agree in writing on the exact design, attribution, any compensation, and where the story or artwork may appear. Confirm the congregation’s name and permission to use any identifying marks. Keep private correspondence out of the repository.

## Adding another city

- Link the proposal to a verified community ID in [the registry](src/lib/gifted.ts). Add the next number, a unique permanent slug, the motif and stitch notes in English and Spanish in [the edition list](src/lib/traveler.ts). Add a city-center pin in [series.ts](src/lib/atlas/series.ts), choose a pendant finish, then position the motif and pendant on the new [hem study](src/components/traveler/HemStudy.tsx). Keep previous slugs and numbers stable for saved passports and printed keepsakes.
- Add `public/images/traveler/{slug}.webp` for the detail and `{slug}-portrait.webp` for the wide image. Compose portraits with the subject on the right. Add `public/brand/{slug}.svg` for the stamp and `{slug}-label.svg` for the standalone pendant. The latter filename preserves existing links. Use the [pendant component](src/components/traveler/Pendant.tsx) and embed the [rosette paths](public/brand/rosette.svg) for portable artwork.
- Check the collection copy, FAQ, assistant guidance, press facts and both editions of the lookbook for series-specific counts. Test the printed links in both languages. Run the [project checks](README.md#check-a-change), then inspect the gallery, dark theme, phone layout and printed card.
- Keep the preview separate from checkout. For a retail release, approve a physical sample and actual photography, confirm the unit cost including the matching gift, set price and inventory, then create a real catalog product and link it to its edition.
