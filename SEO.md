# Search and sharing

The storefront serves the same content to visitors and search crawlers. A page can be eligible for discovery without appearing in search, rich results or AI answers.

## Before launch

1. Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS origin at build time. The fallback is `https://lacebylaluz.com`. Use the same value on previews. Redirect any alternate production hosts to your chosen domain at the hosting provider.
2. Connect the real catalog before publishing. With no database configured, the shop and sitemap use sample products. Verify names, prices, colors, stock, shipping, return terms and the one-for-one gift policy. Review the journal bylines, family history and illustrative artwork with the owners. Confirm the email address and social profiles.
3. Check a preview for `X-Robots-Tag: noindex, nofollow`. The build uses this header on all routes when `VERCEL_ENV=preview`. Build for production with the production environment. Protect staging sites on other hosts separately.
4. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Start the build with `npm start`. Inspect the home page, shop, a product, a Traveler design, an article and the FAQ in English and Spanish with JavaScript disabled. Product URLs with a color query should point back to the unfiltered canonical product page.

English URLs have no language prefix. Spanish pages use `/es` with the same route and slug, for example `/shop` and `/es/shop`. Each indexable page should have its own canonical URL and reciprocal `hreflang` links for `en`, `es` and `x-default` (English). Check both versions in the sitemap and load each share image to verify the language.

## Where content comes from

| Resource | How it works |
| --- | --- |
| [Page identity](src/lib/seo.ts) | Absolute canonical links, page titles, share images, breadcrumbs, and linked store and website identities. |
| [Sitemap](src/app/sitemap.ts) | Lists public pages, active products, Traveler designs and journal entries. The catalog can refresh after five minutes. Failed live reads throw so a failed regeneration can retain the last good result. |
| [Product data](src/lib/product-seo.ts) | An offer requires live Stripe configuration and matching live checkout prices and stock. Without these, product results may lack rich shopping features. Sample reviews and ratings stay out of public pages. |
| [Craft](src/app/%5Blang%5D/craft) and [lookbook](src/app/%5Blang%5D/lookbook) | Share the illustrated campaign in both languages. The selected shade and view use the main lookbook canonical URL. Only the catalog carries sale offers. |
| [Giving report](src/app/%5Blang%5D/impact) | Only approved public deliveries enter the live report. Demo numbers carry an explicit sample label and a data-nosnippet attribute. |
| [Traveler designs](src/app/%5Blang%5D/traveler) | The design previews are creative works. Passport selections stay in the browser. The giving map illustrates possible routes and makes no claim of confirmed deliveries. |
| Customer questions in [English](src/lib/agent/knowledge.ts) and [Spanish](src/app/%5Blang%5D/faq/questions.es.ts) | Visible FAQ answers and structured data share the same text. Edit the matching entry in each language. |
| [Sharing artwork](src/lib/og.tsx) | Local illustration and font assets generate 1200 × 630 PNGs. Test the URL in the page’s Open Graph image tag after deploying. |
| [Crawler rules](src/app/robots.ts) | General crawlers, OAI-SearchBot and ChatGPT-User have the same public access rules. There is no separate override for GPTBot. Review the [OpenAI crawler documentation](https://platform.openai.com/docs/bots) if changing crawler access. |
| [Public guide](src/app/llms.txt/route.ts) | An optional plain-text list of public sources in English and Spanish. Its use by search engines is not guaranteed. Keep customer records, submissions, private reports, private connections and account URLs out of it. |

Admin, API, account and order routes have crawler restrictions. Those routes, sign-in, cart and passport responses carry a noindex header and stay out of the sitemap. Crawlers can only see the header on pages they fetch. Keep authentication and authorization in place regardless of robots rules.

## After release

- Fetch `/robots.txt`, `/sitemap.xml` and `/llms.txt` on the production domain. Check that public pages and images return 200 without a challenge or preview login. Confirm a retired or unknown product URL returns 404 and that production storefront responses have no noindex header.
- Inspect representative URLs in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters/). Submit the canonical sitemap once ownership is verified.
- Check the published markup with the [Schema Markup Validator](https://validator.schema.org/) and [Rich Results Test](https://search.google.com/test/rich-results). Compare any live offer against checkout. Recheck after changes to prices or active inventory.
- Review index coverage and crawler access in provider logs. Separate search referrals from private GPT Actions and the studio’s model usage.
