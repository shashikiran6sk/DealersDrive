# SEO — how the public marketplace is found, read and indexed

This is the operating manual for search. It says what the site tells crawlers,
where each answer is decided, and — most importantly — what happens to a
vehicle URL over its life. Read it before adding a public route or changing a
listing's lifecycle.

There is no "AI SEO" layer and there is not meant to be one. Google Search, AI
Overviews, AI Mode, Bing and the rest read the same things: a crawlable page, a
canonical URL, the facts in server-rendered HTML, and structured data that says
what the page already says. Everything below is one of those four.

---

## 1. The public surface

| Route                                        | Rendering                  | Indexable                                      | In the sitemap                     |
| -------------------------------------------- | -------------------------- | ---------------------------------------------- | ---------------------------------- |
| `/`                                          | ISR, 60 s                  | yes                                            | yes                                |
| `/cars`                                      | dynamic                    | the base, each district, plain later pages     | the base and each stocked district |
| `/car/[slug]`                                | ISR, 60 s, tag-revalidated | ACTIVE and RESERVED; every other state 404s    | ACTIVE and RESERVED                |
| `/dealers`                                   | dynamic                    | the base, each district, plain later pages     | the base and each district         |
| `/dealers/[slug]`                            | ISR, 60 s, tag-revalidated | an ACTIVE dealership with an available car     | the same                           |
| `/used-cars/[...segments]`                   | dynamic                    | from two available cars, behind a switch (§8a) | the same, behind the switch        |
| `/contact`                                   | ISR, 10 min                | yes                                            | yes                                |
| `/terms`, `/privacy`, `/credits-and-refunds` | static                     | `noindex, follow` (§5a)                        | no                                 |
| `/support`                                   | 308 → `/contact`           | —                                              | no                                 |
| `/login`                                     | dynamic                    | `noindex, follow`                              | no                                 |
| `/saved`, `/enquiries`                       | dynamic, signed in         | `noindex, nofollow`                            | no                                 |
| `/dealer/**`, `/admin/**`                    | dynamic, signed in         | `noindex, nofollow`                            | no                                 |

Every public page is a server component that fetches its own data before it
renders, so the title, the heading, the price, the specifications, the dealer
and every link to a car or a dealership are in the first HTML response. Client
components (the gallery, the filters, the enquiry panel, the heart) hydrate on
top of that HTML; none of them is where a fact first appears.

## 2. One origin

`WEB_BASE_URL` is the only source of the site's origin. `lib/seo/site.ts` reads
it (`siteUrl()`), and **every** absolute URL the site publishes — canonical,
`og:url`, sitemap `<loc>`, JSON-LD `url` and `@id`, the robots.txt `Sitemap:` —
goes through `absoluteUrl(path)`. There is no second spelling of the domain in
`apps/web/src`.

Production is `https://www.dealers-drive.com` (`deploy/terraform/envs/production.tfvars`,
`deploy/aws/env.production.example`). The apex `dealers-drive.com` redirects to
`www` at the edge; configure the same on the Vercel project.

**Indexing is on only when it is safe.** `indexingEnabled()` is true only when
`APP_ENV=production` **and** the origin is `https:`, not localhost/loopback and
not a `*.vercel.app` preview. Anything else — dev, preview, local, or a
production deploy with a mis-set origin — serves `noindex, nofollow` on every
page and `Disallow: /` in robots.txt. A misconfigured production refuses to be
indexed rather than publishing canonicals that point at `localhost`.

`WEB_BASE_URL` and `APP_ENV` are read at render time, but `/`, `/contact` and
the icons are prerendered at build, so the web build must run with the target
environment's values (it does on Vercel — one build per environment, D7).

## 3. Metadata

`lib/seo/metadata.ts` has the two builders every page uses:

- `rootMetadata()` — the root layout. `metadataBase`, `applicationName`, the
  title template `%s | Dealers-Drive`, the default description, Open Graph and
  Twitter defaults (the 1200×630 brand card at `/og/dealersdrive-v2.png`). It sets
  robots **only** outside production; in production each page states its own,
  so the not-found page carries Next's `noindex` alone.
- `pageMetadata({ title, description, route, images? })` — every public page.
  It resolves the route's indexing policy, writes the absolute canonical, and
  writes Open Graph and Twitter (`summary_large_image`) from the same title,
  description and image. A page with an image of its own (a car's primary
  photograph, a dealership's yard photograph) uses it; otherwise the brand card.

Open Graph and Twitter are written in full on each page because Next replaces a
parent's `openGraph` object rather than merging it.

**Titles** read `<page> | Dealers-Drive`: `Used Cars for Sale`, `Used Cars in
Vellore`, `Used 2022 Maruti Suzuki Brezza ZXI for Sale in Mangalagiri`, `Adoni Motor Traders —
Used Car Dealer in Adoni` (the API composes the dealer's, `seo.title`). The home
page is `Dealers-Drive | Used Cars from Independent Dealers`. The brand
is always `Dealers-Drive`.

**Robots.** An indexable page is `index, follow, max-image-preview:large`. There
is no `nosnippet`, `max-snippet` or `noimageindex` anywhere: those would limit
what Search and AI experiences may quote.

**Metadata is always in `<head>`.** Next 15 streams a dynamic page's metadata
into `<body>` for every client not on its "HTML-limited bots" list — which does
not include Googlebot — and Google ignores a canonical outside `<head>`.
`htmlLimitedBots: /.*/` in `next.config.ts` makes metadata blocking for every
client. Each `generateMetadata` awaits the same memoised fetch as its page, so
this costs nothing measurable.

**Icons.** Root metadata declares the favicon (`SITE_ICONS` in
`lib/seo/seo.constants.ts`) at versioned URLs: `/favicon-v2.ico` (16/32/48),
`/brand/dd-favicon-v2-48.png`, `-96.png`, `/brand/dd-icon-v2-192.png` and the
180px `/brand/dd-apple-icon-v2-180.png`. Every PNG favicon is a square multiple
of 48px, the only size Google uses in search results. There are no icon files
in `app/`: Next always links `app/favicon.ico`, which would put the
unversioned URL Google cached the pre-#311 mark under back on the page.
`/favicon.ico` stays in `public/`, the same image as `favicon-v2.ico`, for
clients that request it without reading the page. A future mark gets `v3`
names, not new bytes under these.
The browser favicons use a smaller symbol (68% of tile width) on a rounded
black tile with transparent outer corners. Apple and PWA icons retain their
platform-appropriate full-bleed backgrounds.
`app/manifest.ts` references versioned 192/512 PNGs and a separate maskable
512 PNG whose artwork fits inside the central safe circle.
The Organization logo uses `/brand/dealersdrive-organization-v2.png` (1024 square),
composed from the independent black icon and path wordmark on white.
The 1200×630 social card uses the separate white icon and wordmark on black,
retaining the existing marketplace copy. Car and dealership photo overrides,
canonicals, indexing rules and SEO text remain unchanged.
Legacy public brand and social paths serve updated artwork for compatibility.
Regenerate derivatives with `node scripts/generate-favicon.mjs`.
No global cache settings or arbitrary query parameters are introduced; a new
file name is the cache-busting.

## 4. Faceted navigation — `/cars` and `/dealers`

Every filter, sort, search and page is a URL, and nearly all of them are not
pages anybody should arrive at from a search engine. `lib/seo/policy.ts`
decides, from the URL alone:

| URL                                                       | robots          | canonical                      |
| --------------------------------------------------------- | --------------- | ------------------------------ |
| `/cars`, `/dealers`                                       | index, follow   | itself                         |
| `?district=vellore`                                       | index, follow   | itself                         |
| `?page=3`, `?district=vellore&page=3`                     | index, follow   | itself                         |
| anything else — `q`, any filter, `sort`, `city`, `dealer` | noindex, follow | the district page, or the base |
| any view with no results                                  | noindex, follow | the district page, or the base |

- **Districts are the landing pages** ("used cars in Vellore", "car dealers in
  Kurnool"). They are real navigation — the header's district selector writes
  them — and they are in the sitemap: `/cars?district=` for every district with
  an available car, `/dealers?district=` for every district with an ACTIVE
  dealership.
- **Later pages are self-canonical**, so the cars and dealerships on page 7 stay
  reachable by following links, not only through the sitemap.
- **`noindex, follow`, not `nofollow`**: a filtered page's links are still how
  a crawler reaches the cars on it.
- **An empty view is a 200**, never a 404 — a buyer's filter that matches
  nothing is not a missing page — but it is not indexed.
- A parameter the page does not recognise is dropped by `readVehicleSearch`
  before the policy sees it, so `/cars?utm_source=x` canonicalises to `/cars`.

The dealer portfolio's own inventory filters follow the same rule: a filtered
or sorted portfolio is `noindex, follow`, canonical to `/dealers/[slug]`.

## 5. Sitemap and robots

**`/sitemap.xml`** (`app/sitemap.ts`, built by `lib/seo/sitemap.ts`) lists:

1. `/`, `/cars`, `/dealers` and `/contact` — no `lastmod`; a static page has
   no honest last-changed time and "now" is a lie. The policies are not listed
   (§5a).
2. The district landing pages above.
3. With `feature.seoLandingPages` on, every SEO landing page (§8a) with two
   available cars or more, dated by the newest change to one of its cars.
4. Every indexable dealership, `lastmod` = the later of its approval and the
   newest change to one of its available cars.
5. Every ACTIVE or RESERVED car, `lastmod` = the later of the listing's and the
   vehicle's `updatedAt`.

The entities come from `GET /v1/sitemap` — slugs and timestamps only, from two
narrow queries (`search.repository.ts`: `sitemapListings`, `sitemapDealers`).
The read is cached for an hour and tagged `vehicles` + `dealers`, so a listing
approved, reserved, sold or withdrawn through the app refreshes it.

On the API side, both `GET /v1/sitemap` and `GET /v1/landing-pages` are rebuilt only
when a fingerprint of the listings, vehicles and dealerships changes, so they
are cheap to ask for repeatedly and never staler than the data (`search.snapshot.ts`).

If the API is down the sitemap is a **5xx**, not a sitemap missing every car.

**Scale.** One sitemap file holds 50,000 URLs. `SITEMAP_ENTRY_LIMIT` caps each
entity list at 45,000 (vehicles newest-change first). When the marketplace
approaches that, split with `generateSitemaps` into `sitemap/static`,
`sitemap/dealers/0`, `sitemap/cars/0…n`, add a `?page` to `GET /v1/sitemap`,
and serve a sitemap index at `/sitemap.xml`. Nothing else changes.

**`/robots.txt`** (`app/robots.ts`, built by `lib/seo/robots.ts`):

```
User-Agent: *
Allow: /
Disallow: /api/
Disallow: /v1/

Sitemap: https://www.dealers-drive.com/sitemap.xml
```

`/api/` is the BFF (JSON, never a page); `/v1/` is the proxied OAuth round trip.
`/login`, `/dealer/**`, `/admin/**`, `/saved` and `/enquiries` are deliberately
**not** disallowed: they carry `noindex`, and a crawler that may not fetch a page
never sees that. `/_next/` and the media host are not blocked — a page whose
CSS, script or photographs are blocked cannot be rendered or shown in Images.

### 5a. The policies are `noindex`

`/terms`, `/privacy` and `/credits-and-refunds` carry `noindex, follow` and are
left out of the sitemap, by the product owner's decision: a search result for
a policy sends nobody to a car. They keep
their canonical and stay linked from the footer, and — like `/login` — they
are **not** disallowed in `robots.txt`, so a crawler can still read the
`noindex`.

**Removing copies already in Google.** The tag removes a page only when Google
next crawls it. To hurry that along, in Search Console for the
`www.dealers-drive.com` property:

1. **URL Inspection** each policy URL. Once the deploy is live it reports
   _Excluded by ‘noindex’ tag_; press **Request indexing** so Google re-crawls
   it now rather than on its own schedule.
2. For an immediate effect, **Indexing → Removals → New request → Temporarily
   remove URL** for each one. That hides it from results within about a day for
   roughly six months; by then the recrawl has dropped it for good.
3. **Sitemaps** — resubmit `sitemap.xml`, which no longer lists them.

Do not add them to `robots.txt` to "help": a blocked URL can stay indexed, with
no snippet, indefinitely.

Outside production (§2) robots.txt is `Disallow: /` with no sitemap.

## 6. Structured data

JSON-LD is built by typed functions in `lib/seo/schemas/` and rendered by
`components/seo/json-ld`, which wraps a page's nodes in one `@graph` and
serialises it with `serializeJsonLd` — `<`, `>`, `&`, U+2028 and U+2029 are
escaped, so a tagline containing `</script>` cannot end the element. Never write
`JSON.stringify` into a `<script>` directly.

**The rule: structured data says only what the page shows.** No rating, review,
opening hours, "certified", "lowest price" or telephone number is emitted,
because none is on the page. A fact the dealer never entered is left out, never
guessed.

| Page              | Nodes                                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`               | `Organization` (name, `alternateName`, url, logo, footer social links as `sameAs`, footer support email/phone as `contactPoint`) · `WebSite` (with `alternateName`) |
| `/cars`           | `BreadcrumbList` (Home → Cars → the district, on a district page) · `ItemList` of the available cars on the page, in page order — indexable views only              |
| `/car/[slug]`     | `Car`+`Product` (+ `Offer`) · `BreadcrumbList` Home → Cars → the car                                                                                                |
| `/dealers`        | `BreadcrumbList` (Home → Dealers → the district, on a district page) · `ItemList` of the dealerships on the page — indexable views only                             |
| `/dealers/[slug]` | `AutoDealer` · `BreadcrumbList` Home → Dealers → the dealership · `ItemList` of its available cars — indexable views only                                           |
| `/used-cars/…`    | `BreadcrumbList` Home → Cars → district → town → the page · `ItemList` of its available cars — indexable pages only                                                 |

**`Car`** (`schemas/vehicle.ts`) is typed `["Car", "Product"]` — Google does
not treat `Car` as a `Product` by itself, and without `Product` a car page is not
eligible for the price-and-availability snippet. It is built from `PublicVehicleDetail.facts` — the
same values the Specifications list prints: `brand`, `model`,
`vehicleConfiguration` (variant), `vehicleModelDate` (year), `bodyType`,
`fuelType`, `vehicleTransmission`, `color`, `mileageFromOdometer` (KMT),
`numberOfPreviousOwners`, `itemCondition: UsedCondition`, every photograph
(primary first), the dealer's description. The registration number, the RTO and
the dealer's phone never appear.

**`Offer`** is present only when the page shows a price. `price` is
`round(pricePaise / 100)` — exactly the rupees the page prints — in `INR`.
`seller` is the dealership, by the same `@id` its own page uses, and
`availableAtOrFrom` is the dealership's town, district and state — the place the
dealer card prints. A colour of `Other` is left out: it is not a colour.

**`AutoDealer`** (`schemas/dealer.ts`): name, `legalName`, url, the tagline as
`description`, the yard photograph, `PostalAddress` (street, locality, region,
postcode, `IN`), `hasMap` (the dealer's own Maps link — the page's "Get
directions"), `taxID` (the GSTIN the page prints). **Not** `geo`: those
coordinates come from a pasted share link, fine for centring a map a person
looks at, not for asserting to a search engine. **Not** `telephone`: rule 7.

Schema.org validity and Google rich-result eligibility are different things.
Google's vehicle-listing rich result (the car carousel with a "Vehicle listings"
filter) is available only in the US, so no markup produces it for an Indian
search. What an Indian search can show is the **product snippet** — price and
availability under the blue link, from the `Product` type and its `Offer` — and
the car's photograph in Images. The `Car` properties stay because they are the
accurate description of the page and what search and AI systems read to
understand it.

**Site name.** Google chooses the site name it shows over a result from the home
page's `WebSite` node. `alternateName` lists `Dealers Drive`, `DealersDrive`
and `dealers-drive.com`, in that order, so a search typed without the hyphen is
still matched to the brand.

## 7. Vehicle lifecycle — what happens to a car's URL

A listing's public address is `/car/{slug}`. The slug is minted **once**, at the
first approval (`moderation.service.ts` → `listingSlug`), from year, make, model,
variant and town plus eight random hex characters, and is never rewritten.

| State                                 | `/car/[slug]`                    | Indexed | Sitemap | `/cars` & portfolio                 | `Offer.availability` |
| ------------------------------------- | -------------------------------- | ------- | ------- | ----------------------------------- | -------------------- |
| **ACTIVE**                            | 200, full page, enquiry offered  | yes     | yes     | listed and linked                   | `InStock`            |
| **RESERVED**                          | 200, marked Reserved, no enquiry | yes     | yes     | listed greyed, **not linked**, last | `Reserved`           |
| **SOLD**                              | **404**                          | no      | no      | gone                                | —                    |
| **WITHDRAWN**                         | **404**                          | no      | no      | gone                                | —                    |
| draft, in review, sent back, rejected | 404                              | no      | no      | never shown                         | —                    |
| dealership not ACTIVE                 | 404 for every car it has         | no      | no      | gone                                | —                    |
| never existed / deleted               | 404                              | —       | —       | —                                   | —                    |

- **RESERVED** keeps its page because the reservation may fall through and the
  car return to sale. The page says it is reserved, in the description too, and
  the `Offer` says `https://schema.org/Reserved` — a Schema.org availability
  value, not `InStock`. Google may decline a rich result for it, which is right.
- **SOLD** and **WITHDRAWN** are **404** — product decision R71: a sold or
  withdrawn car leaves every public surface. That is consistent with the rest
  of the product and avoids a stale sales page nobody can act on. A 404 is
  used rather than 410 because the App Router has no 410 for a page; search
  engines treat the two alike for removal. The sold car is not redirected to
  `/cars` or `/` (that would be a soft 404).
  _If the product later wants sold pages kept as "This car has been sold"
  pages_, the change is: let `GET /v1/vehicles/:slug` return SOLD listings for a
  bounded window with `availability: SOLD`, render the notice with links to
  similar cars and the dealer, keep `index` off (`isIndexable: false` in the
  car page's route), `SoldOut` in the `Offer`, and leave them out of the
  sitemap. None of that exists today.
- **Deleted** listings do not exist publicly: only a never-submitted DRAFT can
  be deleted, and it never had a slug. A missing slug is a 404.
- **A slug never changes.** Correcting the make, model, variant, year or the
  dealership's town after approval leaves the slug as it was — a stale word in
  a URL is better than a broken one — so there are no slug redirects to keep.
  If a future change ever re-mints slugs, it must add a table of old → new and
  a **308** from the old one; both URLs must never be served as 200.

Availability reaches crawlers promptly: every lifecycle action revalidates the
`vehicles` cache tag, which the vehicle page, the directories and the sitemap
all read, so the next request after a sale answers 404.

**Missing is not broken.** `/car/[slug]` and `/dealers/[slug]` call `notFound()`
only when the API answered 404 (or 400 for a malformed slug). Any other failure
— the API down, a 500, a contract mismatch — is thrown to the error boundary
and answered **5xx**, so an outage cannot tell a crawler that thousands of cars
stopped existing. Pages already in Next's cache keep serving their last good
render through the outage.

## 8. Dealer pages

`/dealers/[slug]` is indexable when the dealership is ACTIVE **and** has at
least one available car (`seo.isIndexable` from the API). An empty portfolio is
`noindex, follow`: it is a real page, but not one to send anyone to. A
dealership that is not ACTIVE — pending, rejected, suspended, closed — is a 404.
Dealer slugs are minted at onboarding from the registered name and the place,
and never change.

The page states, in server-rendered text: the name (`<h1>`), the tagline, the
full address, city/district/state, GSTIN, hours where given, services, the map
link, and every available car as a crawlable `<a href="/car/…">`. Each car page
links back with "View dealership".

## 8a. SEO landing pages — `/used-cars/…`

Searches people type — "used Maruti Suzuki cars in Ranipet", "used diesel cars
in Arcot", "used cars under 5 lakh in Vellore" — each get a page of their own,
generated from live stock. **They are behind `feature.seoLandingPages`**
(`/admin/config`, off by default): while it is off, every address below is a
404, nothing is in the sitemap, and `/cars` is exactly as it was.

| Address                              | What it is                                             |
| ------------------------------------ | ------------------------------------------------------ |
| `/used-cars/{town}`                  | a town inside a district — `Used Cars in Arcot`        |
| `/used-cars/{place}/{brand}`         | `maruti-suzuki`, from the closed make list only        |
| `/used-cars/{place}/{brand}-{model}` | `maruti-suzuki-swift`                                  |
| `/used-cars/{place}/{fuel}`          | `petrol`, `diesel`, `cng`, `electric`, `hybrid`, `lpg` |
| `/used-cars/{place}/{body}`          | `hatchback`, `sedan`, `suv`, `muv`, `luxury`           |
| `/used-cars/{place}/{transmission}`  | `manual`, `automatic`                                  |
| `/used-cars/{place}/under-{n}-lakh`  | `n` = 3, 5, 7 or 10                                    |

`{place}` is a district or a town. A **district's own address**
(`/used-cars/ranipet`) **308s to `/cars?district=ranipet`**: the district page
that already exists — and already ranks — keeps its address and its canonical.

**Towns and districts with the same name.** A town whose slug is its own
district's (Vellore town in Vellore district) is not a separate place: the
district stands for it, `/used-cars/vellore` 308s to `/cars?district=vellore`,
and `/used-cars/vellore/diesel` is the whole district's diesel cars. A town belongs to
the district most of its dealerships are in; a town whose name is a different
district, or that two districts share equally, gets no page.

**The threshold is two available cars** (`LANDING_MIN_CARS`). At two or more a
page is `index, follow`, in the sitemap and linked from its neighbours; at one
it renders but is `noindex, follow`, unlisted and unlinked; a fixed facet with
none renders an empty state, `noindex`; a model with none is a 404. Counts are
the marketplace search's own: the API's integration suite asserts them against
`GET /v1/vehicles`.

**Every page is its own canonical** (`?page=N` included), with a title and
heading led by the count ("3 Used Maruti Suzuki Cars in Ranipet"), an intro
built from the search's counts (who lists the cars, what is most listed), the
cars as crawlable links, and a block of related searches.

**How they are reached** — all behind the same switch, and only ever pages with
two cars or more:

| Surface                  | Links                                                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| a landing page           | its place's other searches; the same search in its district's other towns                                       |
| `/cars?district=`        | the district's searches and its towns, two rows with _See more_ (every link is in the HTML)                     |
| `/cars` with no district | "Browse by place, brand and budget" — by place, brand, budget, body, fuel and gearbox; two rows with _See more_ |
| a car page               | "Find more cars like this" — its model, brand, body, fuel, gearbox and price band, in its town and district     |
| every public page        | a "Browse used cars" row of ten in the footer (chosen by stock, not by search volume)                           |

None of these changes a page's title, robots or canonical.

**Turning it on.** Deploy the API, then the web app, with the switch off. In
`/admin/config` turn on _SEO landing pages_, open two or three `/used-cars/…`
pages and `/sitemap.xml`, and run one through the Rich Results Test. Turning it
off withdraws the pages, the sitemap entries and the links at once.

## 9. Images

Listing photographs are uploaded by Dealers-Drive (R45) — the team's own, or
the dealership's once checked against the photo standard, and the vehicle page
says which (`photoCredit`) — served from stable public
URLs `${MEDIA_BASE_URL}/by-media/{mediaId}/{width}.webp` — never a presigned or
expiring URL, never a bucket address. Alt text comes from the API: the card's
is `{title}, the primary photograph`, the gallery's `{title}, photograph n of
N`. No angle ("front view") is claimed, because the system does not record one.
The portfolio's yard photograph is alt-texted `{dealer} dealership yard`.

## 10. Adding a public route

1. Fetch its data in the server component; do not make a fact appear only after
   hydration.
2. `generateMetadata` returns `pageMetadata({ title, description, route })`.
   Pick the route kind: `resolved` for an entity (with its canonical path and
   whether it is indexable), `cars`/`dealers` for a directory view, `noindex`
   for a utility page, `private` for anything signed in.
3. If it is indexable and not a directory view, add it to
   `STATIC_SITEMAP_PATHS`, or to the sitemap read if it is an entity. A search
   a buyer types is a landing page (§8a), not a new route.
4. Structured data: build it in `lib/seo/schemas/`, render it with `<JsonLd>`,
   and only from values the page prints.
5. Tests: its metadata (title, canonical, robots in production and outside it)
   and its JSON-LD, beside `tests/unit/app/seo-routes.test.tsx`.
6. Build, `next start` with `APP_ENV=production WEB_BASE_URL=https://www.dealers-drive.com`,
   and read the `<head>` and the JSON-LD with `curl`.

## 11. What code cannot do

Everything above makes the site eligible and understood. It does not make it
rank. For a query like "used Kia Seltos Vellore" or "used cars in Vellore", the
order of results is decided by things outside the repository:

- **Google Business Profile.** Local results ("near me", "in Vellore", the map
  pack) come from Business Profiles, not from websites. Each dealership should
  have a verified profile whose website link is its `/dealers/[slug]` page, and
  Dealers-Drive should have its own.
- **Links from elsewhere.** The social profiles in `sameAs`, local directories
  (Justdial, Sulekha, IndiaMART), the dealers' own social pages linking to their
  Dealers-Drive page, and local press.
- **Time and inventory.** A new domain with two dealerships and a couple of dozen
  cars competes with CarWale, CarDekho, OLX and Cars24. Fresh, complete listings
  — every field filled, a real description, many photographs — are what close
  that gap.
- **Bing.** Bing's index powers DuckDuckGo, Yahoo and Ecosia, and is one of the
  sources for ChatGPT search. Safari and Chrome default to Google; Brave uses
  its own index. Registering with Bing Webmaster Tools covers most of the rest.

## 12. After each production deployment

In Google Search Console (property `https://www.dealers-drive.com`) and Bing
Webmaster Tools:

1. Submit `https://www.dealers-drive.com/sitemap.xml` (once; re-read automatically).
   In Bing Webmaster Tools, "Import from Google Search Console" does this too.
2. URL-inspect `/`, `/cars`, `/dealers`, one dealership and one available car;
   check "Page is indexable", the Google-selected canonical, and the rendered HTML.
3. Run one car and one dealership through the Rich Results Test and the
   Schema.org validator. The car should show **Product snippets** as a
   detected, valid item; the dealership's `AutoDealer` is validated by the
   Schema.org validator only (Google has no rich result for it).
4. Request indexing for the home page and the directories on the first launch.
5. Watch **Pages → Not indexed**: filtered `/cars` URLs should be "Excluded by
   noindex"; sold and withdrawn cars "Not found (404)". Anything else there is a
   regression.
