# The Traveler Collection · Series 01

[Open the six-page lookbook](public/brand/traveler-collection.pdf) · [Catálogo en español](public/brand/coleccion-viajera.pdf) · [View the brand artwork](public/brand)

Each veil has one small embroidered detail near the hem. A ribbon inside carries the Lace by La Luz rosette, the city and a permanent edition number. A traveler can save the matching stamp and print a card with room for a memory from that place.

These are independent proposals based on the [example communities](src/lib/gifted.ts) already in the project. The portraits and close-ups are AI-generated concept studies. The church names, participation and permissions need confirmation before a release.

| Design study | Place and proposed community | Detail | Artwork |
| --- | --- | --- | --- |
| ![Ivory lace and sun](public/images/traveler/guadalajara.webp) | **01 · Guadalajara, México**<br>Hermana Iglesia Central | **Morning sun on ivory**<br>Alternate fine rays and curls around an open center. | [Portrait](public/images/traveler/guadalajara-portrait.webp) · [Stamp](public/brand/guadalajara.svg) · [Label](public/brand/guadalajara-label.svg) |
| ![Sampaguita on dusty rose lace](public/images/traveler/manila.webp) | **02 · Manila, Philippines**<br>Hermanas de Manila | **Sampaguita on dusty rose**<br>Set a white blossom with a gold center between two scallops. | [Portrait](public/images/traveler/manila-portrait.webp) · [Stamp](public/brand/manila.svg) · [Label](public/brand/manila-label.svg) |
| ![Acacia on olive lace](public/images/traveler/nairobi.webp) | **03 · Nairobi, Kenya**<br>Sisters of Nairobi | **Acacia on olive**<br>Keep the canopy light with tiny knots at the tips of the gold branches. | [Portrait](public/images/traveler/nairobi-portrait.webp) · [Stamp](public/brand/nairobi.svg) · [Label](public/brand/nairobi-label.svg) |
| ![Andean peaks on periwinkle lace](public/images/traveler/bogota.webp) | **04 · Bogotá, Colombia**<br>Hermanas de Bogotá | **Andean peaks on periwinkle**<br>Follow three ridgelines and leave the mesh open between them. | [Portrait](public/images/traveler/bogota-portrait.webp) · [Stamp](public/brand/bogota.svg) · [Label](public/brand/bogota-label.svg) |

## First sample

Start with Guadalajara. A single gold thread color makes it easier to judge the lace tension and the scale of the mark before adding Manila’s second thread color.

1. **Test the motif on an offcut.** Try widths of 20 and 28 mm inside a side scallop, clear of the cut edge. Compare both at arm’s length and on the head. Pick the smallest version that reads clearly without puckering. Have the maker digitize the embroidery for the actual mesh. The round stamp is for paper and screen.
2. **Test the inside label.** Use the 54 × 16 mm ivory woven label artwork as a starting point. Agree on seam allowance with the weaver. Check type legibility and feel against skin. Pin it temporarily at the inside back hem so its weight and visibility can be checked.
3. **Check wear and care.** Examine the reverse for loose ends, check the drape and try the intended hand wash on the test piece. Compare the thread color, snags and distortion after drying. Record the approved stitch file, thread codes, dimensions, material cost and labor per veil.
4. **Pair the keepsake.** Open the city page and choose **Print keepsake card**. Print at 100% with headers and footers off. The card measures 4 × 6 inches. Write the church, date and a personal memory on the reverse if more space is needed.

## Working with contributors

Collect one specific memory through `/traveler/contribute` or `/es/traveler/contribute`. A useful question is “What makes you feel at home as soon as you reach the church?” A tile, flower or line of a window gives the maker a starting point.

Open `/admin/inbox?filter=traveler` for submissions stored in Supabase. The contributor agrees to private review and follow-up only. The app excludes these notes from automated inbox drafting and does not publish them. Before using an idea, agree in writing on the exact design, attribution, any compensation, and where the story or artwork may appear. Confirm the congregation’s name and permission to use any identifying marks. Keep private correspondence out of the repository.

## Adding another city

- Link the proposal to a verified community ID in [the registry](src/lib/gifted.ts). Add the next number, a unique permanent slug, the motif and stitch notes in English and Spanish in [the edition list](src/lib/traveler.ts). Keep previous slugs and numbers stable for saved passports and printed keepsakes.
- Add `public/images/traveler/{slug}.webp` for the detail and `{slug}-portrait.webp` for the wide image. Compose portraits with the subject on the right. Add `public/brand/{slug}.svg` and `{slug}-label.svg` using the existing artwork sizes.
- Check the collection copy, FAQ, assistant guidance, press facts and both editions of the lookbook for series-specific counts. Test the printed links in both languages. Run the [project checks](README.md#check-a-change), then inspect the gallery, dark theme, phone layout and printed card.
- Keep the preview separate from checkout. For a retail release, approve a physical sample and actual photography, confirm the unit cost including the matching gift, set price and inventory, then create a real catalog product and link it to its edition.
