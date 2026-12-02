# web / lib

Parent: [web](../README.md)

The notes below belonged to the files named under each heading. Each heading is the
declaration the note sat above.

## `apps/web/src/lib/api.ts`

### `export const SESSION_COOKIE = 'dd_session'`

The session cookie the API issues. Named here so one file forwards it.

### `export const SERVER_ERROR_MESSAGE =`

What a 5xx is allowed to say. Never the bug's own words.

### `export class ApiError extends Error`

The one place the web app talks to the API.

Every call is server-side by default (Rule 8): RSC fetches through
`apiGet`, and mutations go through Server Actions that call `apiSend`. The
browser only reaches the API directly for the two things that genuinely
cannot be expressed as a navigation — the direct-to-storage upload and the
enquiry-inbox tab switch — and those go through `/api/*` BFF handlers so no
`NEXT_PUBLIC_*` variable is ever needed (Rule 9, ARCHITECTURE §15.3).

Because the fetch happens on the Next server rather than in the browser, the
dealer's `dd_session` cookie is not attached automatically — this file
forwards it. It does so only for uncached requests, which is not a
convenience: reading a cookie makes a route dynamic, and attaching a session
to a _cached_ fetch is how one dealer's console ends up in another's browser
(ARCHITECTURE §18). Public pages therefore stay anonymous and cacheable, and
anything behind a session is `revalidate: false` and never shared.

### `userMessage(fallback: string = SERVER_ERROR_MESSAGE): string`

The one line of this error a person may be shown.

A 4xx `detail` is written _for_ the person who made the request — "That
email and password do not match", "This car is no longer listed" — and
putting it on screen is the whole point of RFC 9457.

A 5xx `detail` is the opposite: it is a bug describing itself. The API
fills it only outside production (`apps/api/src/middleware/error-handler.ts`
— `env.isProduction ? undefined : error.message`), so on a laptop it
carries text like "Invalid `tx.dealerDocument.create()` invocation …
Transaction API error". That is a stack trace wearing a sentence, it names
our internals, and there is nothing in it a buyer or a dealer can act on.
So every 5xx gets the same neutral line, in every environment — the detail
is still in the server log, addressed by `traceId`, where it belongs.

### `fieldErrors(): Record<string, string>`

Per-field messages, keyed by the field name the form uses.

### `const field = entry.field.replace(/^(body|query|params)\./, '')`

`validate()` prefixes the source: "body.pricePaise" -> "pricePaise".

### `revalidate?: number | false`

Public pages cache; anything behind a session must not (§18).

### `headers?: Record<string, string>`

Extra request headers for a single call. The buyer's IP is not forwarded
through this option any more — `request()` does that itself (R107, below), so
no action can forget it.

### `async function sessionCookie(): Promise<string | undefined>`

The session token, or undefined outside a request scope.

`cookies()` throws during static generation — the sitemap and the cached
public pages are rendered with no request at all — and that is a legitimate
state, not an error: those pages have no session to forward.

### `async function clientIpHeaders(): Promise<Record<string, string>>`

**R107.** Without it every reveal, enquiry and sign-in would reach the API from
the web tier's address, and the per-IP limits protecting dealer phone numbers
would count one bucket for the whole internet (ARCHITECTURE §14.1).

It adds `x-dd-client-ip` (the visitor's address: `x-real-ip`, else the first
`x-forwarded-for` entry — both set by Vercel's edge, which overwrites any value
the client sent) and `x-dd-forward-secret` (`CLIENT_IP_FORWARD_SECRET`). The API
believes the address only when the secret matches — see
`apps/api/src/middleware/trusted-client-ip.ts`.

It runs only on the uncached path, beside the session cookie, for the same
reason the cookie does: Next keys its data cache on request headers, so a
per-visitor header on a cached read would split one shared entry into one per
visitor. No secret configured, or no address known, sends neither header — the
secret is never sent on its own.

The secret is read from `process.env` here and nowhere else. It is not part of
`serverConfig()`, whose result is a plain object a server component may pass
down as props.

### `export function apiGet<T>(path: string, options?: RequestOptions): Promise<T>`

`apiSignIn` and `sessionFrom` used to live here — a POST whose _response
headers_ mattered, because the admin sign-in returned a `Set-Cookie` that had
to be re-issued by this origin.

There is no such call any more. Both consoles sign in by navigating the
browser to the API, which sets the cookie itself on the OAuth callback, so
nothing in this app ever relays one. Keeping the helper would have meant
keeping the only code path that copies a session cookie between two
processes, for no caller.

### `export async function apiGetParsed<T>`

`apiGet`, but the payload is **checked** against the contract it claims to be.

## Why this exists (R22)

`apiGet<T>` is a cast. `T` is a promise the compiler cannot keep, because the
bytes come off a socket from a process built at a different time — and the
failure that taught us this is worth writing down, because it did not look
like a failure.

R22 added `state` to each district in `/v1/locations`. Between the API
restarting and Next's ten-minute fetch cache expiring, the header was handed
the _old_ payload: districts with no `state` key. Nothing threw. `undefined`
flowed into the selector and every district in the country was filed under
**"State not recorded"** — which is not a rendering glitch a reader dismisses
but a **factual claim**, in the product's own voice, that the platform does
not know where Chennai is. Version skew wearing the costume of data.

`schema.parse` turns that into a throw, and a throw the caller can degrade
from. Losing the dropdown for the few minutes a deploy is skewed is a cost
worth paying; telling a buyer something false for the same few minutes is
not.

## When to reach for it

Not everywhere, and not as a rule pending on the other call sites. Use it
where a **missing or changed field renders as a plausible sentence rather
than as an obvious break** — that is the class this catches and type
assertions cannot. A payload whose absence yields an empty list or a blank
card is already loud enough to need no help.

Zod objects ignore unknown keys by default, so an additive API change still
parses. Only a field this app _requires_ going missing is an error, which is
exactly the skew direction that hurts.

## A cached read that fails is asked for again (R80)

The R22 incident has a second half. Next's fetch cache hands back an _expired_
entry, however old, while it revalidates in the background. So the first
request for a URL after a contract change gets the body from before it, even
when the API has been answering the new shape for days, and only the next
request sees the fresh one. On `/cars` that was an error page that a refresh
cured: `/cars?brand=volkswagen&model=virtus`, cached before R71, came back
without `availability` or `available`.

So when a read that went through the cache (`revalidate` is a number) fails
its contract, it is asked for once more with `cache: 'no-store'`. If that
matches, it is the answer, and the background revalidation Next already
started replaces the stale entry. If it does not, the API itself is behind,
which is the R22 skew, and it throws exactly as before. A read that was never
cached is not asked twice: the second answer would be the same.

The second request carries no session cookie. It is the same public read,
only uncached, and `revalidate: false` would have added one.

### `throw new Error`

Named, and loud. The caller degrades — that is its business — but a
silent degrade is how a skewed deploy looks identical to an empty
platform for as long as nobody thinks to check.

### `const payload = method === 'DELETE' ? body : (body ?? {})`

An action with no input still sends `{}`. Several endpoints declare an

### `const payload = method === 'DELETE' ? body : (body ?? {})`

all-optional body (`POST /listings/:id/approve` takes an optional note),

### `const payload = method === 'DELETE' ? body : (body ?? {})`

and `.strict()` Zod rejects `undefined` — which is correct of it. Sending

### `const payload = method === 'DELETE' ? body : (body ?? {})`

nothing at all is what would be wrong.

### `export function qs(params: Record<string, string | number | undefined | null>): string`

Builds a query string from a partial record, dropping empty values.

## `apps/web/src/lib/cache-tags.ts`

### `export const DEALERS_TAG = 'dealers'`

The cache tags the public pages are built from, and the one function that
clears them.

## The problem this solves

A dealer changed their Maps link, or their name, or their opening hours, and
watched their own portfolio for five to ten minutes before it caught up. Two
caches were stacked and neither was ever invalidated:

· every public `apiGet` asks for `revalidate: 600`, so Next's Data Cache
holds the API's answer for ten minutes;
· `/dealers/[slug]` is `export const revalidate = 600`, so the rendered
page is held for ten minutes as well.

Both are right. A directory changes at the pace of onboarding and a portfolio
at the pace of a dealer editing it, so time-based expiry is the wrong lever
to reach for — the answer is not a shorter window, which would cost every
anonymous visitor a round trip to make one dealer's edit land sooner. The
answer is to say _when_ the thing has changed, which is exactly what a write
path knows and a timer never will.

The API's own `Cache-Control: public, max-age=300` is a third window, and it
is not a factor: nothing between the Next server and the API caches — an ALB
does not — and no browser reaches these routes directly. It matters the day a
CDN is put in front of the API, and on that day this file is where the note
belongs.

## Why tags rather than `revalidatePath`

`revalidatePath('/dealers/[slug]', 'page')` would need no slug, which is
tempting for the admin paths below. But the guarantee wanted here is that the
_fetch_ is re-issued, and a tag is the mechanism that says so directly: every
Data Cache entry carrying the tag is dropped, and every route that rendered
from one is dropped with it. Reasoning about which cache a path expression
reaches is how a cache fix ships that does not fix anything.

### `export const DEALERS_TAG = 'dealers'`

Everything that lists dealerships: the directory grid, its chips, and the
header's district selector in the public layout.

One tag rather than three, because the three change together. A dealership
being approved, suspended or renamed moves the grid, the counts beside the
chips and the count beside the district in one write.

### `export const CONFIG_TAG = 'public-config'`

`GET /v1/config/public` — the payload every public page's footer is built
from (**R44**).

Its own tag rather than `DEALERS_TAG`, because it changes for an entirely
different reason and at an entirely different rate: a dealership is approved
several times a day, and a social link is corrected twice a year. Sharing a
tag would mean every approval re-fetched a payload that had not moved, and —
the half that actually matters — an operator correcting a dead Instagram link
would have to wait for an unrelated write to clear it.

### `export function dealerTag(slug: string): string`

One dealership's public page.

### `export function revalidatePublicDealer(slug?: string | null): void`

Every public page a change to this dealership can be seen on.

Called from Server Actions and route handlers, never from a render. The slug
is optional because not every write path knows one — and the listing pages
are cleared either way, so the worst case is a portfolio that lags rather
than a directory that does.

### `export function revalidatePublicConfig(): void`

Every public page that renders a value from `/v1/config/public` — which, via
the footer, is all of them.

Called from the admin config action. Without it a corrected social link waits
out the ten-minute window on a page the operator is looking at while they fix
it, which reads as the save not having worked.

## `apps/web/src/lib/cached-lookup.ts`

### `export function cachedLookup<T>(keyParts, load, options): Promise<T | null>`

BUG-NEW-010, the residual after #243. Next's fetch cache stores a response
**only when it answers 200**. A car page or dealer portfolio warmed before the
API stopped serving it — a suspension, a removal — therefore stayed public
indefinitely: every background refresh came back 404 and was thrown away. A
web action revalidating the tag (which #243 added to every Admin console
decision) clears it, but anything that changes visibility without passing
through the web — an Admin calling the API directly, and later the
`listings.expire-sweep` job — never would.

`unstable_cache` stores what the loader _returns_, `null` included, so a
lookup that maps a 404 to `null` inside it gets a "gone" answer cached like
any other value: the first refresh after the window replaces the stale page.
Measured on a production build with a direct-API suspension: the car page went
from 200 to 404 70 s later (60 s window), where before it stayed 200 for as
long as anybody watched. The dealer portfolio is bounded by its own 600 s
window the same way.

The fetch inside keeps its options, but Next treats a fetch inside
`unstable_cache` as uncached, so the wrapper is the only cache for these two
reads; tags are passed to it so a tag revalidation still clears them at once.
Both routes were already rendered per request (`ƒ`), so nothing about how the
pages are rendered changes — only how their data is cached.

## `apps/web/src/lib/cn.ts`

### `export function cn(...inputs: ClassValue[]): string`

Tailwind-aware class joining, so a caller's override actually wins.

## `apps/web/src/lib/config.ts`

### `export interface ServerConfig`

Runtime configuration, read on the server.

`NEXT_PUBLIC_*` is banned (ARCHITECTURE §15.3, Rule 9): those variables are
inlined at build time, which would force one image per environment and break
build-once-promote-many. Anything the browser needs is read here, in a server
component, and passed down as props — see `ConfigProvider` in the root
layout.

### `export interface ClientConfig`

The subset that is safe, and useful, in the browser.

## `apps/web/src/lib/fetch-json.ts`

### `export async function readJson<T>(response: Response): Promise<T>`

Reads a JSON body as the shape the caller expects.

The single type assertion at the browser's fetch boundary, so the three BFF
calls that need one do not each carry their own. `Response.json()` is untyped
by construction; where a wrong shape would render as a plausible sentence
rather than an obvious break, parse the contract instead — see `apiGetParsed`.

## `apps/web/src/lib/locations.ts`

### `export const NO_LOCATIONS: PublicLocations = { districts: [], total: 0 }`

The districts the platform trades in — A12, `GET /v1/locations`.

## Why it is a helper rather than two fetches (R23)

The public layout has always read this for the header's button. R23 gives the
directory a second reason to want it: with no district chosen it draws a
`Select district` button instead of a row of every town on the platform, and
that button opens the same dialog off the same list.

Two callers is where the fetch _options_ start to matter. `revalidate` and
the cache tag are not incidental — they are what makes the second read a
cache hit rather than a second round trip to the API, and what makes both
callers agree about how stale the list may be. Written twice they would
eventually differ by a digit, and the symptom would be a header and a page
disagreeing about which districts exist.

## Why it is parsed rather than cast (R22)

`apiGet<PublicLocations>` is an assertion, and this is the one read in the
product where an assertion that turns out to be false renders as a **sentence
a buyer believes** rather than as an obvious break.

It happened. R22 added `state` to each district; for the ten minutes between
the API restarting and the fetch cache expiring, the header was handed the
previous payload, `state` was `undefined`, and the selector filed every
district in the country under "State not recorded" — the product asserting,
in its own voice, that it did not know which state Chennai is in.

`apiGetParsed` makes that a throw, and `getPublicLocations` turns the throw
into an empty list. An empty selector for the length of a skewed deploy is a
cost worth paying; a false statement for the same minutes is not.

## The cache is why the skew outlives the deploy

`revalidate: 600` means a payload fetched before a deploy can be served for
ten minutes after it. `DEALERS_TAG` clears it when a dealership changes, and
a dealership does not change because the API was rebuilt — so this window is
real, expected, and exactly when the parse earns its place.

### `export async function getPublicLocations(): Promise<PublicLocations>`

The list, or an empty one.

It never throws, and that is the point: this is read from a **layout**, and a
throw in a layout escapes every error boundary below the root to land on
`global-error.tsx`, which replaces the whole document. Losing one dropdown is
not worth losing the page under it.

### `tags: [DEALERS_TAG]`

Tagged, so approving or suspending a dealership moves the header's counts

### `tags: [DEALERS_TAG]`

at once rather than within ten minutes (`lib/cache-tags.ts`).

### `console.error('[locations] unavailable', error)`

Named rather than swallowed: an empty header and a skewed deploy look

### `console.error('[locations] unavailable', error)`

identical from the outside, and only one of them is worth waking up for.

## `apps/web/src/lib/msg91-widget.ts`

### `interface Msg91Configuration`

The MSG91 OTP widget, wrapped in promises (**R39**).

The provider ships a script that attaches `sendOtp`, `retryOtp` and
`verifyOtp` to `window` when `initSendOTP` is called with
`exposeMethods: true`. That flag is what suppresses MSG91's own modal, which
is the whole reason this integration is worth doing by hand: the product's
sign-up screen keeps its own design, its own copy and its own error states,
and the provider supplies only the send and the check.

Everything here is browser-side and deliberately shallow. **None of it is
trusted.** The token these calls produce is meaningless until the API takes
it to MSG91 with the server-only auth key; a page that decided for itself
that a number was verified would be a page that could be told to.

── Why a module-level promise ──────────────────────────────────────────────
`initSendOTP` configures one widget per page, and the callbacks it is given
are the ones it keeps. Loading the script twice, or re-initialising it on a
re-render, produces two widgets racing over the same globals — which shows up
as duplicated success events and an OTP sent twice. It is loaded once, and
the second caller waits on the same promise.

### `interface Msg91Configuration`

What `initSendOTP` is handed. Only the fields this product sets.

### `interface Window`

What the widget script puts on `window` once `initSendOTP` has run.
Declared on `Window` rather than asserted at each use: the members are
optional, so `typeof target.sendOtp !== 'function'` is still the check that
decides whether the widget is usable.

### `const READY_TIMEOUT_MS = 15_000`

How long the widget has to attach its methods after `initSendOTP` returns.

`initSendOTP` is synchronous but what it _starts_ is not: the widget fetches
its configuration from MSG91 before it puts `sendOtp`, `retryOtp` and
`verifyOtp` on `window`. Fifteen seconds is generous for one request and far
short of a dealer's patience.

### `const CALL_TIMEOUT_MS = 20_000`

How long one widget call has to invoke either of its callbacks.

**The whole point is that there is a limit.** These are callback APIs wrapped
in promises, and a callback that is never invoked is a promise that never
settles — which is a spinner nobody can get out of, with no error anywhere.
A provider that goes quiet has to become a visible failure.

### `export function loadMsg91Widget(config:`

Load and initialise the widget, once.

The configuration's own `success` and `failure` are given no-ops on purpose.
`verifyOtp` takes its own pair, and MSG91's documentation is explicit that
listening to both produces duplicate events — so the per-call callbacks are
the ones this module uses, and the widget-level pair exists only because the
configuration requires it.

### `whenExposed(target).then`

**Not resolved here.** `initSendOTP` returning means the widget has
been _asked_ to start, not that it is ready: it fetches its
configuration from MSG91 first, and only then attaches `sendOtp`,
`retryOtp` and `verifyOtp` to `window`.

Resolving on the synchronous return let a caller invoke `sendOtp`
while it was still undefined — which did nothing at all, and left the
promise wrapping it waiting for a callback that could never come.

### `const fail = (error: unknown): void =>`

Lets a dealer press the button again rather than be stuck for the page's life.

### `waitFor(() => typeof target.initSendOTP === 'function', READY_TIMEOUT_MS).then`

Already on the page — but possibly still downloading, in which case

### `waitFor(() => typeof target.initSendOTP === 'function', READY_TIMEOUT_MS).then`

`initSendOTP` is not there yet and initialising now would fail for a

### `waitFor(() => typeof target.initSendOTP === 'function', READY_TIMEOUT_MS).then`

reason that is about timing rather than about anything being wrong.

### `function whenExposed(target: Msg91Window): Promise<void>`

Resolves once the widget has put its methods on `window`.

Polled, because the widget announces readiness in no other way — there is no
event and no promise, only the methods appearing. `getWidgetData()` is the
documented way to read the fetched configuration and would do as a signal
too; the methods themselves are the more direct precondition, because they
are exactly what the next call needs.

### `function waitFor(ready: () => boolean, timeoutMs: number): Promise<void>`

Polls `ready` until it is true, or rejects at the deadline.

### `export function sendMsg91Otp(identifier: string): Promise<void>`

`sendOtp`. `identifier` is digits with the country code and no `+`.

### `export function retryMsg91Otp(identifier: string): Promise<void>`

Resend, by whichever route the widget will actually take.

`retryOtp` is the documented one, and `null` is the documented channel value
for a default configuration. It is also the one that fails on a widget whose
settings name no retry channel — `retry method not provided` — and that is a
dashboard setting, not something the page can fix or the dealer should care
about. A resend that does nothing is worse than a resend that takes the long
way round.

So the long way round is the fallback: `sendOtp` again, which is the same
operation from the dealer's side and is known to work, because it is how the
first code got there. MSG91 issues a fresh request and `verifyOtp` checks
against the latest, which is exactly what "send it again" means.

The failure is logged rather than swallowed — a deployment that falls back on
every resend has a widget to configure, and that should be visible.

### `export function verifyMsg91Otp(code: string): Promise<string>`

`verifyOtp`, resolved to the access token the API will check.

The token's location in the success payload is not something to guess at, and
MSG91 has shipped it under more than one key — so every plausible one is
looked at and a failure to find it is an error rather than an empty string
posted to the API.

### `function call<T>`

One widget call, as a promise that is guaranteed to settle.

Three things have to be true for that guarantee, and the first two were the
bug this function exists in its current shape to prevent:

· **the method is there.** `target.sendOtp?.(…)` on an undefined `sendOtp`
is not an error — it is nothing at all, and "nothing at all" inside a
promise executor is a promise that never settles. The method is checked
for by name, and its absence is a rejection.
· **the widget has finished starting.** `initSendOTP` existing says the
script arrived, not that the widget is usable; `whenExposed` is what
waits for the difference.
· **the provider answers.** These are callback APIs. A callback that is
never invoked has to become a rejection at some point, or the caller
waits forever — which, from a dealer's side, is a spinner that never
stops and an error message that never appears.

### `let done = false`

Settled once, by whichever of the three gets there first.

### `console.error(`[msg91] ${method} failed`, error)`

The provider's own payload, which is the only place the real reason

### `console.error(`[msg91] ${method} failed`, error)`

ever appears — it is not a string and does not survive `catch {}`.

### `export function resetMsg91Widget(): void`

Test-only: forget the loaded widget so the next call re-initialises.

## `apps/web/src/lib/phone-otp.ts`

### `export async function sendPhoneOtp(`

**R63** — the two MSG91 steps both phone flows share, extracted from
`PhoneVerification` rather than copied into the sign-in form: load the widget
and send (or resend) to the canonical identifier, and turn an entered code
into the token the API verifies. The `fake` driver sends nothing and mints
the documented development token.

## `apps/web/src/lib/nav.ts`

### `export function isCurrentPath(pathname: string, href: string, rootHref: string): boolean`

Whether a nav item is the page being viewed.

A console root — `/dealer`, `/admin` — must not light up for every page
beneath it, so it matches exactly while every other item matches its subtree.

## `apps/web/src/lib/plural.ts`

### `export function pluralLabel(count: number, singular: string, plural = `${singular}s`): string`

The noun for a count: "district" at one, "districts" otherwise.

### `export function countLabel(count: number, singular: string, plural?: string): string`

The count and its noun — "1 district", "4 districts".

## `apps/web/src/lib/public-config.ts`

### `export const NO_PUBLIC_CONFIG: PublicConfig =`

The public bootstrap payload — A14, `GET /v1/config/public` (**R44**).

## Why the web app reads this at all

Everything on it could have been an environment variable, and every one of
them would then have been a `NEXT_PUBLIC_*` baked into the image at build
time — which is exactly what Rule 9 and ARCHITECTURE §15.3 forbid, because it
makes one image per environment and ends build-once-promote-many. Support
contacts and the social links move on a marketing timescale rather than a
release one; reading them at request time is what lets an operator correct a
dead link from `/admin/config` and see it on the next page load.

## Why it is parsed rather than cast

The same reason `getPublicLocations` is. `apiGet<PublicConfig>` is an
assertion, and a false one here renders as an `href` — a link a buyer clicks
that goes somewhere unintended reads as the product's own recommendation.
`apiGetParsed` makes a skewed payload a throw instead.

## Why it never throws

It is read from a **layout**, and a throw in a layout escapes every error
boundary below the root to land on `global-error.tsx`, which replaces the
whole document. Losing the footer's contact row is not worth losing the page
above it, so an unreachable API degrades to `NO_PUBLIC_CONFIG` — support
contacts absent, no social icons, and a footer that still renders its links
and its trust line.

### `revalidate: 600`

Ten minutes, like the rest of the public shell — but the tag is what

### `revalidate: 600`

actually governs it: `revalidatePublicConfig()` clears this the moment an

### `revalidate: 600`

admin saves a key, so the window only ever applies to a value nobody has

### `revalidate: 600`

touched.

### `console.error('[public-config] unavailable', error)`

Named rather than swallowed: an empty footer and an unreachable API look

### `console.error('[public-config] unavailable', error)`

identical from the outside, and only one of them is worth waking up for.

## `apps/web/src/lib/seo/`

The whole search-engine surface of the web app: the origin, the indexing
policy, the metadata builders, the JSON-LD builders, the sitemap and
robots.txt. [`docs/seo.md`](../../seo.md) is the operating manual and says what
each of these decides; the notes below say why the code is shaped the way it is.

### `site.ts` — `export function siteUrl(): string` · `absoluteUrl(path)`

`WEB_BASE_URL`'s **origin**, not the variable verbatim: a trailing slash or a
path in the environment would otherwise put `//cars` or `/app/cars` into every
canonical. Every absolute URL the site publishes goes through `absoluteUrl`, so
there is no second copy of the domain to drift.

### `export function indexingEnabled(): boolean`

Production **and** a public origin. The second half is the one that matters in
an incident: a production deploy whose `WEB_BASE_URL` is `http://localhost:3000`
or a `*.vercel.app` preview would otherwise publish canonicals to it, and
search engines would follow them. Refusing to be indexed is the loud failure;
a site canonicalised to localhost is the quiet one that is noticed months later.

### `policy.ts` — `export function indexPolicy(route: SeoRoute): SeoPolicy`

ARCHITECTURE §17.2's single function — given a route, return robots and
canonical — kept pure: it does not read the environment, so the policy can be
tested as a table. `robotsFor` is where the environment is applied.

The table the baseline planned had a "sold > 30 days → noindex" row. **R71**
made a sold car a 404 instead, so that row has nothing to act on; see
docs/seo.md §7.

**`dealers` was `{ city, hasQuery }` and canonicalised to `/dealers?city=`.**
The directory's place parameter has been `?district=` since R22, so a district
page declared `/dealers?city=vellore` its canonical — a town filter, and
usually an empty one. `cars` and `dealers` now share `DirectoryView`: the
district and the page are the landing-page parameters, everything else is a
narrowing.

### `export function directoryView(params, empty): DirectoryView`

Reads the URL a directory was asked for, not the result: `narrowed` is any
parameter other than `district` and `page` with a value in it. An empty string
or an empty list is not a narrowing — the dealer directory always carries a
`city: []`.

### `const NOINDEX_FOLLOW`

Still `follow`: the links out of a filtered page are how deep pages get crawled.

### `export function robotsFor(robots: SeoRobots)`

`max-image-preview:large` on every indexable page, and never a `nosnippet` or
`max-snippet`: those limit what Search and AI experiences may quote or show,
and there is no business reason to limit them.

### `metadata.ts` — `export function pageMetadata(...)`

Open Graph and Twitter are written whole, on every page, because Next replaces
a parent's `openGraph` object instead of merging it — a page that set only
`openGraph.url` would lose the site name, the locale and the image.

### `export function rootMetadata(): Metadata`

No `robots` in production. Every public page states its own, and a root
default is inherited by the not-found page, which then carried Next's
`noindex` beside an `index, follow`. Outside production it is the net under
any page that forgot.

`icons` is the one declaration of the favicon, from `SITE_ICONS` in
`seo.constants.ts`. There are no icon files in `app/` any more, and there must
not be: Next always adds a `<link>` for `app/favicon.ico`, whatever the
metadata says, so one would put an unversioned favicon back beside these.

### `seo.constants.ts` — `SITE_ICONS`

**The favicon lives at versioned URLs.** After the rebrand (#311) Google kept
showing the old `DD` lettering in search results: the page still linked
`/favicon.ico`, the URL Google had cached the old image under, so a re-crawl
of the homepage found nothing that looked new. A new mark gets a new URL —
`favicon-v2.ico`, `dd-favicon-v2-*.png`, `dd-apple-icon-v2-180.png` — the same
way the manifest icons, the organization logo and the social image already do.
The next new mark is `v3`, not a new image under these names.

**Sizes are multiples of 48.** Google only uses a favicon that is a square
multiple of 48px, so the list offers 48, 96 and 192 alongside the `.ico`,
whose `sizes` names all three of its frames (16, 32, 48). Next used to declare
the `.ico` as `16x16` and `app/icon.png` was 512px, so neither of the old
links met that rule.

`/favicon.ico` itself still exists, in `public/` with the same bytes as
`favicon-v2.ico`, because browsers and crawlers request it by habit without
reading the page. It is only no longer linked.
`scripts/verify-brand-assets.mjs` checks the two files match, and checks every
favicon size for transparent rounded corners, centring and padding.

### `json-ld.ts` — `export function serializeJsonLd(document)`

`JSON.stringify` alone lets a `</script>` in a dealer's tagline end the element
and run whatever follows it. The five characters that can break out of a
`<script>` or a JavaScript string are written as `\uXXXX`, which JSON parsers
read back as the same character.

### `schemas/vehicle.ts` — `export function vehicleSchema(vehicle)`

Built from `facts`, never parsed out of `specs` labels. `Offer` only when there
is a price, at `round(pricePaise / 100)` — the same arithmetic `formatRupees`
prints with, so the number a crawler reads is the number on the page.
`RESERVED` is `https://schema.org/Reserved`, a real `ItemAvailability` member,
rather than `InStock`, which would be false, or `OutOfStock`, which is less
true.

**`'@type': ['Car', 'Product']`, not `'Car'`.** Schema.org makes `Car` a
subtype of `Product`, but Google's product-snippet documentation says it does
not read `Car` as a `Product` on its own and asks for both types. Typed `Car`
alone, a car page was not eligible for the price-and-availability line under
its search result, which is the rich result India actually gets — the
vehicle-listing rich result is US-only. Both types describe the same thing, so
nothing on the page changes.

**`offers.availableAtOrFrom`** is the dealership's town, district and state —
what the dealer card prints under the dealership's name — so the offer says
where the car can be seen. No street address: the car page does not print one,
and the dealer's own node (linked by `seller.@id`) carries it.

**`color` leaves out `Other`.** It is a placeholder the dealer chose because
the list had nothing better, not a colour; a search engine reading
`color: "Other"` learns nothing true. A missing colour and an unstated one are
both absent.

### `schemas/dealer.ts` — `export function dealerSchema(dealer)`

No `geo` and no `telephone` — see
[the portfolio page](<app/(public)/dealers/[slug].md>). `taxID` is the GSTIN
the details card prints; `hasMap` is the dealer's own Maps link the location
card opens. `image` is every approved portfolio photograph, in order — the
photographs the page's hero shows — or `[coverUrl]` when there is no
portfolio, and absent when there is neither.

### `schemas/site.ts` — `export function organizationSchema(...)`

The footer prints the support contacts and the social links on every public
page, so the `Organization` says what the footer says and nothing more. A
WhatsApp link is a way to message somebody, not a profile, so it is not a
`sameAs`.

The telephone is written through `toE164` (`+918015354298`), because the
operator types it into `/admin/config` however they like and a bare ten-digit
number in structured data has no country.

### `export function websiteSchema()`

`alternateName` lists the ways people type the brand — `Dealers Drive`,
`DealersDrive` — and the domain last. Google picks the site name it shows in
results from the home page's `WebSite` node, and its guidance is to give the
alternatives in order of preference with the domain as the final fallback. The
`Organization` carries the same two names, so a search for "dealers drive" is
matched to the brand whichever node it reads.

### `schemas/breadcrumb.ts` — `export function directoryTrail(directory, district?)`

Home → the directory → the district, the district crumb at the district's
canonical landing URL. One function for `/cars` and `/dealers`, so the two
trails cannot disagree about what a district page's parent is.

### `sitemap.ts` — `export function buildSitemap(pages, locations, landings)`

No `lastModified` on the static pages: they have no honest last-changed time,
and "now" on every request teaches a crawler to ignore the field.

`landings` is `null` while `feature.seoLandingPages` is off. It is also `null` when
the landing read fails, which costs the landing entries and nothing else. With it on, every
landing page with two available cars or more is listed, dated by the newest
change to one of its cars. A district's own landing address is left out: it
redirects to `/cars?district=`, which the district rows already list.

## `apps/web/src/lib/landing.ts`

The web side of the SEO landing pages — fetching what the inventory supports,
building their addresses, resolving one, and linking them to each other. The
rules themselves (the facet vocabulary, the two-car threshold, which towns are
places) are in `@dealers-drive/contracts` and the API, so the web app never
holds a second copy of them.

### `export const getLandingPages`

`GET /v1/landing-pages`, cached for five minutes and tagged `vehicles` and
`dealers`, so a car approved, reserved or sold through the app refreshes it.
A **404 reads as `null`**: a web build deployed before the API that serves the
read sees no landing pages rather than failing the sitemap. Any other failure is
thrown to the caller; the sitemap catches it and publishes everything else —
the landing entries are an addition, and a 5xx `sitemap.xml` would hide every
car and dealership from crawlers to protect them.

### `export const landingPagesEnabled`

`feature.seoLandingPages`, from the public config. Every surface checks it — the
route, the sitemap, the `/cars` links — so the switch withdraws all of them at
once.

### `export function resolveLanding(map, segments)`

Turns a path into a page, a redirect or a 404 (see the table on
[the page's notes](<app/(public)/used-cars.md>)). A **district's own landing
address redirects** to `/cars?district=`: that page already ranks and keeps its
canonical, and two pages answering "used cars in Vellore" would compete. A
**model** with no car is a 404, because its segment is open-ended text and
every misspelling would otherwise be a page; a fixed facet with no car renders,
empty and `noindex`, because its address is one of a closed set.

### `export function relatedLandingGroups(map, place, current)`

**Interleaved by kind** — the biggest brand, then model, fuel, body, gearbox and
budget, then the second of each — because `/cars` shows the first two rows only,
and a preview of eight brands says nothing about fuels or budgets.

Two groups: the place's own indexable searches, ordered brand, model, fuel, body, transmission and price — each by size,
except price, which reads cheapest budget first — at most eight of each kind,
so a big district's brands cannot crowd out its fuels and budgets; and the district's
other towns — with the same facet when the page has one, so "diesel in Arcot"
links "diesel in Walajapet". A town also links its whole district. **Only pages
with two cars or more are linked**: a link to a `noindex` page is a crawl spent
on nothing.

### `export async function districtRelatedSearches(district)`

The `/cars` district view's version, which swallows a failure: the links are a
garnish on a page that must render without them.

### `function withLandingPages(event, build)`

Every surface that links the landing pages reads them through this: it checks
the switch, reads the cached landing read, and **swallows any failure** into
`null` with a warning. The links are an addition to pages that must render
without them — a car page, the home page, the footer on every page.

### `export function vehicleLandingGroups(map, vehicle)`

The car page's links: the searches the car belongs to (`vehicleFacetSlugs` —
model, brand, body, fuel, gearbox, the lowest price band it fits, most specific
first), in its town and across its district, the indexable ones only. A make is
aliased (`MARUTI` is Maruti Suzuki) and a body, fuel or gearbox label is read
back through `parseLandingFacet`, so a label the vocabulary does not know is
dropped rather than linked to a 404.

### `export function browseLandingLinks(map, limit)`

The footer's list. Pages are bucketed — districts, brands, towns, body types,
budgets, fuels, models, gearboxes — and taken **one from each bucket in turn**,
largest first, so ten links are ten different kinds of search rather than the
ten biggest brands of the biggest district. A district links to
`/cars?district=`, never to its own landing address, which only redirects.

### `export function browseLandingGroups(map)`

The unfiltered `/cars`'s block (the home page carries none — its link to the
landing pages is the footer row): the same buckets as named
groups, at most eight links each, and **at most two of the same search** — the
biggest budget and fuel ("Under ₹10 lakh", "Petrol") are the biggest in every
place, and without the cap a group was eight copies of one search in eight
places.

## `apps/web/src/lib/landing.constants.ts`

### `LANDING_TEXT.heading(naming, count)`

"3 Used Maruti Suzuki Cars in Ranipet", "1 Used Diesel Car in Arcot", "2 Used
Cars Under ₹5 lakh in Vellore" — the count first, as buyers see on the
marketplaces they compare us with, and singular at one. A price reads after
"Cars" because "Used Under ₹5 lakh Cars" is not English.

## `apps/web/src/lib/services.ts`

### `export function servicesOf(value: string): string[]`

The services list, as the wire carries it and as the schema wants it.

`specialities` is `string[]` in the contract and one comma-separated string
on the wire, because that is what a form field can hold. This is the single
parse between the two, and it is a module rather than a private function
because it had been written **three** times — in `auth/actions.ts`, in
`dealer/profile-actions.ts` and in `admin/dealer-profile-editor.tsx` — which
is exactly how two screens start disagreeing about what
`In-house workshop, RC transfer` means.

Repeats and case are **not** handled here. Merging is a read-side rule
(**R18**) and de-duplication is an editing affordance the chip input owns
(**R37**); a parse that silently dropped entries would make the box the
dealer is looking at disagree with the value it submits.

## `apps/web/src/lib/session.ts`

### `export async function hasSession(): Promise<boolean>`

Whether this request carries a session cookie at all.

Deliberately _not_ an authorization check: it says a cookie is present, not
that it is valid, and nothing may be shown or hidden on the strength of it.
It is used in exactly one place — to decide whether a 401 from the console
means "signed out" or "signed in, still onboarding".

### `export async function currentSession(): Promise<AuthSession | null>`

The session the API recognises, or null.

The sign-in screens ask _this_ rather than `hasSession`, and the difference
is what stops a redirect loop: a cookie that exists but no longer works would
otherwise bounce sign-in → console → sign-in forever. A page that verifies
with the API instead renders the form and lets the person sign in again.

### `export async function currentAdmin(): Promise<AdminOverview | null>`

The same question for the admin console, whose sessions are a separate scope.

### `export async function currentCustomerSession(): Promise<CustomerSession | null>`

A person session created by Google dealer sign-in is not sufficient for customer
features. The customer resolver also requires a verified phone and a name. This
uses the same endpoint as the header and validates its response against the
customer contract, so dealer onboarding state cannot be mistaken for a customer
account. A 401 returns null without removing the shared dealer session; an outage
or malformed response remains an error rather than a signed-out answer.

### `export function destinationFor(session: AuthSession): string`

Where a signed-in dealer belongs, given what the API says about them.

## `apps/web/src/lib/legal.ts`

### `export async function legalStatus(scope: LegalScope): Promise<LegalStatus | null>`

The customer acceptance screen first checks customer eligibility. The legal API
can report personal acceptance for a dealer who signed in with Google before
proving a phone number, because acceptance belongs to the person. That does not
make the session eligible for customer features. Showing that person a gate
instead of phone sign-in stranded them after acceptance, and an explicit customer
return path could bounce between the protected page and login. Returning null for
an ineligible customer lets the login page render phone sign-in while preserving
dealer onboarding access. Verified dealers continue to use their shared session.

## `apps/web/src/lib/session-cookie.ts`

**R103.** A relayed session also writes the `dd_auth` hint as signed in, with the
session's own expiry, so the very next page paints the account corner without
asking first.

### `export async function relaySessionCookie(setCookies: readonly string[]): Promise<boolean>`

**R63** — carries the API's `dd_session` onto the response a Server Action
returns. Parsed from the `Set-Cookie` the API sent — value, expiry, domain,
path, `Secure` — and always written `HttpOnly` and `SameSite=Lax`, whatever
the header said, because those two are what keep the session out of page
script and off cross-site requests.

## `apps/web/src/lib/state-codes.ts`

### `const CODES: Record<string, string> =`

The RTO code for an Indian state or union territory — `Tamil Nadu` → `TN`.

## What this is, and what it is not

It is **not** location data. It adds no place, holds no count and decides
nothing: the states the location dialog shows are whatever the dealerships on
the platform typed, and this only says how to abbreviate one on a plate. The
precedent is `apps/api/src/platform/rc/rc-aliases.ts` — a committed constant
mapping VAHAN's maker strings to brands, which **D1** kept precisely because
a fixed public constant is not a catalogue.

The codes are the first two characters of every registration plate issued in
that state, which is why the dialog can wear them as plates without inventing
a motif: `TN 09 BX 4412` starts with the same two letters this returns.

## Unknown is a real answer

`state` on a dealership is free text somebody typed into an onboarding form.
It can be misspelt, abbreviated, or a state this list does not know. So the
lookup is normalised — case, spacing and punctuation folded — and returns
`null` rather than a guess when nothing matches. The state header renders
without a plate in that case: no code is better than a wrong one on something
shaped like a number plate.

### `'andaman and nicobar islands': 'AN'`

Union territories.

### `function normalise(state: string): string`

Folds case, punctuation and repeated spaces, so `TAMIL-NADU` still matches.

### `export function stateCode(state: string | null): string | null`

`Tamil Nadu` → `TN`, and `null` for anything this list does not recognise.

## `apps/web/src/lib/upload.ts`

### `export interface FileRule`

The browser half of the presign → PUT → commit pipeline (ARCHITECTURE §12.1).

The file never passes through the Next server: only the signing and commit
calls are proxied, because those need the session. The yard photograph and the
three KYC documents both walk it, so the steps live here rather than twice
over — the messages stay each caller's, because "we could not record that
photo" and "we could not record that document" are what the dealer reads.

### `export function fileRejection(file: File, rule: FileRule): string | null`

The message to show, or `null` when the file is acceptable.

### `export async function putToStorage(signed: PresignResponse, file: File): Promise<void>`

The one step the bytes actually travel on — straight to object storage.

### `export function failureMessage(caught: unknown, fallback: string): string`

What an upload or removal failed with, as a sentence a dealer can read.

## `apps/web/src/lib/url.ts`

### `export type SearchParamsInput = Record<string, string | string[] | undefined>`

Search state lives in the URL and nowhere else.

That is free SEO, free sharing and a free back button, and it is why every
filter in the product is a client component that writes to the URL rather
than a store the server has to be told about (ARCHITECTURE §15.2).

The vehicle search's own ordering and builders — the baseline's
`FACET_ORDER`, `toApiQuery` and `buildSearchUrl` — are in `vehicle-search.ts`
(**F078**); this file keeps the generic readers both searches share.

### `export function one(params: SearchParamsInput, key: string): string | undefined`

Next hands a repeated parameter as an array. The API takes one value.

### `export function many(params: SearchParamsInput, key: string): string[]`

A comma-separated parameter, as the list it stands for.

`?city=vellore,katpadi` rather than `?city=vellore&city=katpadi`: the API
takes one value per key, the shorter form survives being pasted into a chat
window intact, and a single slug still reads as a list of one — so every
link shared before the chips became toggles keeps working.

### `export function isLoginPath(path: string): boolean`

Whether a same-site path is the login page, query and trailing slash aside. The
login page uses it so a `returnTo` pointing at `/login` cannot redirect the page
to itself.

### `export function safeReturnPath(candidate: string | undefined | null, fallback = '/'): string`

**R63** — where a sign-in may send somebody afterwards: a path on this site, or
the fallback. Absolute URLs, protocol-relative `//host`, a backslash (which
some browsers read as `/`) and whitespace are all refused, because a login
that redirects wherever the query string says is an open redirect with a
trusted domain in front of it.

## `apps/web/src/lib/vehicle-search.ts`

The marketplace search's state, **as a URL** (**F078**) — the baseline's
`FACET_ORDER`, `toApiQuery` and `buildSearchUrl`, rebuilt for the F076 grammar
in its own file so `url.ts` stays the generic half.

### `export const VEHICLE_PARAM_ORDER`

One order for every URL the search writes. Two links to the same search are
then the same string — which is what makes a shared link, a bookmark, a cache
key and the back button all agree about what "the same page" is.

### `export function readVehicleSearch(params, scope)`

Parsed with the **same contract the API validates with**, then pruned rather
than refused: a hand-edited `?fuel=kerosene` drops `fuel` and keeps the rest,
because a 400 from the API would take the whole page to the error boundary
over one bad parameter. An inverted range loses its floor, the half the
contract's issue names. `scope: 'dealer'` never reads `district`, `city` or
`dealer`, which a portfolio does not take.

### `export function searchHref(basePath, params)`

Defaults are left out — `sort=newest`, `page=1` — so there is one URL per
search rather than three spellings of it.

### `function withoutPage(params)`

**Every** change but the page itself resets to page 1: page 4 of the old
result set is not a place in the new one.

### `export function clearFilters(params)`

Keeps `district`, `q` and `sort`. The district is the page's scope, chosen
through its own control, and clearing the filter panel must not move a buyer
to another part of the country; the search text and the order belong to the
toolbar, not the panel.

## `apps/web/src/lib/use-image-fallback.ts`

### `export function useImageFallback(sources)`

An `<img>` that works down a list of URLs instead of showing the browser's
broken-image icon. It returns the first source that has not failed, a `ref`,
and the `onError` to put on the element; once every source has failed `src`
is `null` and the caller draws its own fallback (the hero's dark ground, or
nothing for the decorative keys).

**The `ref` catches a failure that happened before hydration.** A server
rendered `<img>` starts loading with the HTML; if it errors before React
attaches `onError`, the event is gone. The effect checks
`complete && naturalWidth === 0` — the same test `VehicleImage` makes for
**BUG-109** — and counts that as a failure.

**Failures are remembered by URL**, so a re-render does not retry a source
that already failed, and a change of `sources` starts afresh only for URLs it
has not seen.

### `export function retryUrl(src)`

The same file with `?retry=1` (or `&retry=1`). A transient failure — a dropped
connection, a CDN hiccup — is usually gone a moment later, but the browser
answers a second request for the identical URL from the failure it already
has. The marker makes it a different URL, and a static file host ignores the
parameter. Used only for files the web app serves itself, never an operator's
URL.

### `export function imageSources(...candidates)`

The list, without blanks and repeats, so a configured photograph that _is_ the
default is not tried twice.

## `apps/web/src/lib/use-debounced-value.ts`

### `export function useDebouncedValue<T>(value: T, delay: number): T`

A value, held back until it stops changing (**R43**).

## Why the value and not the callback

The usual shape of this is `useDebouncedCallback` — wrap the handler, call it
on every keystroke, let the wrapper decide. It is the wrong shape for React,
and the reason is closures: the wrapped function captures the render it was
created in, so the call that finally fires 300 ms later is holding whatever
state that render could see. The standard fix is a ref holding the latest
callback, which is a moving part in every consumer.

Debouncing the _value_ has no such problem. The consumer reads it in an
effect that lists it as a dependency, so the effect body is always the
current render's — and React's own rules about when that effect re-runs, and
when its cleanup fires, are the same rules as for any other dependency.

```tsx
const [typed, setTyped] = useState('');
const search = useDebouncedValue(typed, 300);
useEffect(() => { ... fetch(search) ... }, [search]);
```

## What it does not do

It does not cancel the request that the previous value started — an effect
cleanup and an `AbortController` do that, and they belong to the consumer
that owns the request. Debouncing is about _not asking_; aborting is about
having asked and changed your mind. `useAutocomplete` does both, and keeping
them separate is what makes each one legible.

## `delay` is read once per change, not captured

It is in the dependency list, so changing it mid-flight restarts the timer
rather than letting a stale one fire. Nothing in the product changes it, but
a hook whose behaviour depends on a prop it ignores is a trap for whatever
does.

### `if (Object.is(value, settled)) return`

Nothing is scheduled when the value has not actually moved. Without this,
a parent re-render that happens to pass the same string restarts the
timer, and a buyer typing steadily while something else re-renders around
them would never see the request fire at all.

## `apps/web/src/lib/dates.ts`

### `export function formatIstDate(iso: string): string`

Dates on the admin dealer page — document uploads and reviews, the review
history, yard visits, the manual activation — are read by staff in India about
events in India, so they are formatted in `Asia/Kolkata` whatever timezone the
server renders in. A string that is not a date comes back unchanged rather than
throwing a `RangeError` into the page.

## `apps/web/src/lib/document-gaps.ts`

### `export function documentGapLabel(code: string): string`

`documentGaps` and `activation.outstanding` carry requirement codes. The
contract's `DOCUMENT_GAP_LABELS` is written for the dealer ("your GSTIN is on
file"); the admin wording overrides that one entry. Shared by the document
review's outstanding list, the manual activation block and the manual
activation notice, so one page cannot word the same gap three ways. An unknown
code is shown as itself rather than dropped.

## `apps/web/src/lib/admin-bff.ts`

### `export function yardVisitPhotoPath(`

The API path for the yard-visit photograph proxies, or `null` when either id is
not a UUID — the admin counterpart of `salesDealerPath`, and `proxyJson`
answers `null` with a 400 before any request is made.

## `apps/web/src/lib/api.ts` — the error model's input side

[`docs/errors.md`](../../errors.md) is the operating note; these are the reasons
behind the shapes.

### `export class UpstreamUnavailableError extends Error`

The failures that are not an answer: the connection failed (`network`), nothing
came back in time (`timeout`), or a 2xx body was not JSON (`malformed`). A
separate type rather than an `ApiError` with a made-up status, because an
`ApiError` means "the API said this", and every caller that branches on
`status === 404` must never be able to mistake an outage for that.

### `export function problemFrom(payload, status)`

The status is the response's, always. The body was cast to `ProblemDetails`
before, so a proxy's `{ "error": "…" }` produced an `ApiError` whose `status` was
`undefined` and whose `problem` carried whatever the proxy wrote — to the BFF,
which forwarded it. Now a body is kept only if it has a `code` (the one field
every API problem has), with the known fields; anything else is replaced by a
problem synthesised from the status. `type`, `title` and a field error's `code`
are filled when absent, so a lean problem from the API still reads the same.

### `class Deadline` · `export const API_TIMEOUT_MS = 8_000`

A race on the response rather than an `AbortSignal`: Next skips its request
de-duplication for any `fetch` that carries a signal, and `generateMetadata` and
the page fetching one car must stay one request. The loser of the race is left
to finish in the background. 8 s because the error path renders metadata twice
(see `docs/errors.md` §7), and 16 s is the most a page should hold a visitor.

### `function reportFailure(method, path, error)`

Logged here, once, for every 5xx, unreachable, timed-out, malformed and
contract-mismatched call — the one place that sees all of them. A 4xx is an
answer and is not logged; the API logs its own rejections.

### `if (options.signal?.aborted) throw cause`

A caller's own abort is not a failure of the API, and is neither wrapped nor
logged.

## `apps/web/src/lib/errors.ts`

### `export function categoryOf(error: unknown): ErrorCategory`

The one place a failure becomes a kind. 502/503/504 and every
`UpstreamUnavailableError` are `SERVICE_UNAVAILABLE` (try again later); any other
5xx and anything thrown that is not an API answer is `INTERNAL_ERROR`.

### `export function isMissingResource(error, options)`

The only question a page asks before `notFound()`. Narrow on purpose: a 404 the
API answered, and a 400 only when the caller says a rejected identifier means
there is no such thing (a car slug that fails the slug pattern).

### `export function safeMessage(error: unknown): string`

A sentence per category from `errors.constants.ts`. What a BFF route tells the
browser; never the error's own message.

## `apps/web/src/lib/logger.ts`

### `export const logger`

Production source has no `console` (ESLint `no-console`, `src/**`). One JSON line
per event — level, time, event, fields — to stderr for errors and stdout
otherwise, so a log shipper parses it without a pattern. Server-side only: in a
browser there is no `process.stderr` and it writes nothing, which is right,
because a buyer's console is nobody's log.

### `export function describeError(error: unknown)`

Name, cause categories, and the fields that identify a failure
across the two tiers (`status`, `code`, `kind`, `digest`, `traceId`). Nothing
else is copied off an error, so a request body or a header on some future
error type is not logged by accident.

## `apps/web/src/lib/bff.ts`

### `export function problemResponse(error: unknown, route: string)`

Every BFF route's `catch`. It replaced nine copies of "forward `error.problem`
with its status", which sent a 500's body — in development, the API's own
exception message — to the browser. A 4xx is the API's contract with its
client and passes through field by field. A 5xx becomes 502 (the upstream
failed, not this route), a 503 or 504 stays itself, a timeout is 504, an
unreachable or unreadable API is 502, and a bug in the route is 500 and is
logged, because nothing else would.

## `apps/web/src/lib/fonts.ts`

### `export const manrope`

Out of the root layout so `app/global-error.tsx`, which replaces the root
layout and brings its own `<html>`, draws in the same face.

## `apps/web/src/lib/upload.ts` — `export class UploadFailure extends Error`

`failureMessage` used to show any caught `Error`'s message, which in a browser
includes `TypeError: Failed to fetch`. Only a sentence the upload flow threw
itself, as an `UploadFailure`, is shown now; everything else is the uploader's
fallback.

## `apps/web/src/lib/locations.ts` · `public-config.ts` — `cache(…)`

The layout, `generateMetadata` and the page all ask for these; `cache` makes it
one wait per render if the API is slow, rather than one each.

## `apps/web/src/lib/api.ts` — slow upstream calls (R99)

### `export const API_SLOW_MS = 1_000`

A call that takes a second or more logs `api.slow_request` with the method, the
path (query string stripped by the logger), the status, `durationMs` and the
`traceId` — so a slow page in the web log can be found in the API's log, where
the same id carries `durationMs`, `dbMs` and `dbOps`. Nothing about the request
body, headers or cookies is logged.

### `const requestId = method === 'GET' ? undefined : crypto.randomUUID()`

Mutations send their own `x-request-id`, which the API adopts as its trace id.
Reads do not, and that is deliberate: Next keys both its data cache and its
per-render fetch dedupe on the request headers, so a random header on a `GET`
would make every cached read a miss. A read's trace id is taken from the API's
response header instead.

## `apps/web/src/lib/auth-hint.ts`

### `export const AUTH_HINT_COOKIE = 'dd_auth'`

Why the header no longer flashes Login at a signed-in customer (**R103**).

The public pages are static (the home page is ISR), so the server cannot know
who is signed in while it renders them, and `dd_session` is `httpOnly`, so the
browser cannot read it either. The header used to draw Login and ask after
hydration — the "Login, then the avatar two seconds later" in the recording.

`dd_auth` is a readable hint, `1` or `0`: what the last definite answer about
this browser was. It is not a credential and decides nothing — every check is
still made against `dd_session` — it only chooses what to draw before the
answer arrives. It is written by the server on sign-in (`relaySessionCookie`),
sign-out, and every `/api/account` answer, and by the browser when the console
renders an account it was handed.

### `export function authHintFrom(cookieHeader: string): AuthHint`

Anything but an exact `1` or `0` is `unknown`, never `out`: the header must
never treat "do not know" as "signed out".

### `export const AUTH_HINT_SCRIPT`

Inlined at the top of `<body>` by the root layout, before any of the page has
painted. It copies the hint onto `<html data-auth>`, and two CSS rules
(`.auth-out-only`, `.auth-in-only`) pick between the Login button and an
avatar-sized placeholder that the server rendered side by side. So the very first
paint is right — Login for a signed-out visitor, a quiet 40px circle for a
signed-in one — with no layout shift when the avatar replaces the circle.
`suppressHydrationWarning` on `<html>` is for that one attribute.

## `apps/web/src/lib/auth-hint-cookie.ts`

### `export async function writeAuthHint(signedIn: boolean, expires?: Date)`

Server-side writer. `httpOnly: false` is the point of the cookie; `SameSite=Lax`
and `Secure` in production as for every other cookie.

## `apps/web/src/lib/use-auth-hint.ts`

### `export function useAuthHint(): AuthHint`

`useSyncExternalStore` over `document.cookie`, with `unknown` as the server
snapshot so hydration always matches the server's both-variants markup.
`announceAuthHint()` re-reads the cookie after a request that changed it and
updates `<html data-auth>`; `rememberAuthHint()` writes it from the browser;
`forgetAuthHint()` (the login page) drops it, so an OAuth sign-in — whose cookie
the API sets through a rewrite, out of this app's reach — is always followed by a
real lookup rather than a stale "signed out".

## `apps/web/src/lib/redirect-target.ts`

### `export function redirectTargetOf(error: unknown): RedirectTarget | null`

Reads where a Server Action's `redirect()` was going from the error Next rejects
the action's promise with (`digest: NEXT_REDIRECT;<push|replace>;<url>;<status>;`).
It is the one place that depends on that shape, and it is tested.

## `apps/web/src/lib/use-navigation-safe-action.ts`

### `export function useNavigationSafeAction(): [boolean, SafeActionStart]`

Why a slow request could freeze every link in the console (**R102**).

React 19 entangles transitions: while an async transition is pending —
`startTransition(async () => await someServerAction())`, or a `<form action>` —
every other transition is given the same lane and cannot commit until it
settles. A `<Link>` navigation is a transition. So for as long as one mutation
was in flight, no link anywhere on the page would navigate: the recording's
"Continue" spinner at 04:13 held the sidebar for 43 seconds until a reload.
Measured locally with a 12s create: 7.2s to navigate before, 0.4s after.

This hook has `useTransition`'s shape — `[pending, start]` — and runs the work
outside a transition. Two things a transition used to do for free it does itself:

- **A `redirect()` from the action** rejects the promise with Next's redirect
  error, which a transition hands to the `RedirectBoundary`. Here it is caught,
  and the router is pushed (or replaced) to the target — unless the page has
  changed since the work started, in which case the person has already gone
  somewhere else and their click wins.
- **Any other failure** is rethrown during render, so it reaches the nearest
  error boundary exactly as before.

### `export function useNavigationSafeFormAction(action, initial)`

The same for a `useActionState` form: an `onSubmit` that builds the `FormData`
with the submit button that was pressed (`intent=back|draft|continue`) and keeps
the returned state. Pending comes back as a value, not from `useFormStatus`,
because there is no form action for `useFormStatus` to observe.

## Integration with current main

The homepage preserves main’s interleaved discovery/information bands while showing the inline inventory failure notice. Error components use C131–C135; JsonLd is C130, so main’s current component IDs stay intact. Web diagnostics retain error categories/status and trace/digest correlation; arbitrary error messages, stacks, request bodies and URL query strings are excluded to avoid logging authentication proofs or private fields. Error causes are bounded against cycles.
