# web / components/layout/customer-footer

Parent: [web](../../../README.md)

The notes below belonged to the files named under each heading. Each heading is the
declaration the note sat above.

## `apps/web/src/components/layout/customer-footer/customer-footer.constants.ts`

### `export const BUYER_LINKS: FooterLink[] = [`

The buyer sections, in the header's order. One list rather than three JSX
blocks, so "does the footer agree with the header" is a question somebody can
answer by reading eight lines.

**No Saved cars (UPD-3, 2026-10-22).** The product owner removed it for
everyone: signed out, it led to a loading skeleton and then the login page;
signed in, the account menu already has it.

### `export const DEALER_LINKS: FooterLink[] = [{ href: '/login?as=dealer', label: 'Dealer login' }]`

One door (**R35**). Since **R63** it opens the unified login on its Dealer tab
rather than `/dealer`, which only redirected a signed-out visitor to sign-in;
a signed-in dealer asking for the Dealer tab is still sent to their console by
the shared destination resolver, so neither header nor footer has to guess.

### `FOOTER_TEXT.trust` · `FOOTER_TEXT.dealerNote`

**Verification is a badge, not a gate.** A dealership can list before it is
verified; completing verification earns the Dealer Verified badge, and that is
all it means. The footer used to say documents were "checked before a
dealership can list" and that the badge "follows a business and representative
review", which read as a promise that every dealer had been vetted. The same
correction runs through the `/dealers` and `/cars` meta descriptions, the
`/dealers` introduction, the car page's dealer card, the journey section and
`HOME_TITLE` — none of them may say or imply that every dealer is verified. A
sentence about one dealership that _is_ verified (the dealer page's
description, the car page's "a verified dealership") stays, because it is
conditional on the badge.

## `apps/web/src/components/layout/customer-footer/customer-footer.tsx`

### `export function CustomerFooter({ social, supportEmail, supportPhone }: CustomerFooterProps)`

The buyer footer (**R44**).

The baseline's was one row — a wordmark, the trust sentence and four links
floated right — which is the right footer for a product with four pages and
the wrong one for a product a buyer is asked to hand a phone number to: there
was nowhere to find out how to reach a person. It is still a **server**
component shipping no JavaScript (invariant 8).

**It offers exactly the destinations `CustomerHeader` offers, and nothing it
invents.** Two of them — `/cars` (**F077**) and `/saved` (**F087**) — have not
landed, and the header carries them anyway; a footer that quietly disagreed
with the header would be the more confusing state. It does not invent an
About or a Terms page to fill a column out: a footer link onto a 404 is the
product telling a buyer a page exists and then not having it.

The social links come from `platform_config` via `GET /v1/config/public`, not
from code and not from a `NEXT_PUBLIC_*` variable — an account is opened,
renamed and closed on a marketing timescale, and correcting a dead link should
not need a deploy. The API drops any value that is not an `https:` URL, so a
mistyped key renders as a missing icon rather than a link into nowhere.

### `<div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-9 px-6 py-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr] l`

Explicit tracks rather than `auto-fit`: the brand column has to be the
wide one, and a span inside an `auto-fit` grid either overflows at one
column or leaves a dead track at six.

### `{supportEmail ?`

An address and a number rather than a contact page, because both are
true today and a contact form is a route nobody has built. Each is
absent rather than blank when the API could not be reached.

## `apps/web/src/components/layout/customer-footer/customer-footer.types.ts`

### `export interface CustomerFooterProps`

Only what the footer renders, rather than the whole `PublicConfig`. The
payload carries eleven fields and this component reads three; taking the whole
thing would make every sandbox scenario construct eight values with no effect
on the output.

An empty string is "we do not have one" for both contacts — what
`NO_PUBLIC_CONFIG` degrades to when the API is unreachable — and the row is
then absent rather than rendered blank.

## `apps/web/src/components/layout/customer-footer/footer-column.tsx`

### `export function FooterColumn({ title, children }: { title: string; children: ReactNode })`

One column: a heading and a list. Each is its own labelled `<nav>`, named by
the heading a sighted reader sees — one landmark called "Footer" wrapping
everything hands a screen-reader user a single undifferentiated list of every
destination on the page, which is the thing a footer's columns exist to avoid.

## `apps/web/src/components/layout/customer-footer/social-row.tsx`

### `export function SocialRow({ links }: { links: PublicConfig['social'] })`

The social row, or nothing at all — and nothing at all is the important half:
a fresh deployment has published no accounts, and a row of icons linking to a
platform's own homepage, which is what a hard-coded default would be, is worse
than an absent row.

`rel="noreferrer"` as well as `noopener`: these are the only outbound links on
a buyer page, and the referring URL can carry a search a buyer ran.

### `supportEmail` / `supportPhone` — the customer support contact (BUG-112)

`PublicShell` passes `config.support.customer`, the contact an operator edits in
`/admin/config`, and the API reports the same value as `supportEmail` /
`supportPhone` (`modules/config/config.service.ts`). Before BUG-112 the footer
read the top-level pair, which the API filled from the `SUPPORT_EMAIL` /
`SUPPORT_PHONE` environment variables alone: changing the number in
`/admin/config` changed the Contact page and never the footer. Both now read one
value, from one cached fetch under one tag, so the admin save that revalidates
`public-config` updates both.

### `{phoneLabel(supportPhone)}`

`lib/contact-phone.ts`, shared with the Contact page. A bare number (the
environment default, `+914162248890`) is grouped for reading as
`+91 41622 48890` (BUG-107); a number an operator typed with their own spacing
or dashes is shown exactly as typed. `telHref` dials the digits either way.

## `apps/web/src/components/layout/customer-footer/browse-links-row.tsx`

### `export function BrowseLinksRow({ links })`

A short "Browse used cars" row of SEO landing-page links, on every public page,
so a landing page is one click from anywhere — the home page included — without
choosing a district first. It is a row under the columns, not a fifth column,
because its links are long ("Used Cars Under ₹5 lakh in Vellore") and a column
of them would set the footer's height.

**Short on purpose — ten links at most.** A footer repeats on every page, and
search engines discount links that do; fifty of them reads as a link farm and
buries the footer's own columns. A short, varied list carries the benefit; the
contextual links on the car pages and the landing pages do the rest.

The links come from `footerBrowseLinks()` in [`lib/landing`](../../lib.md), passed
in by [`PublicShell`](public-shell.md); with the switch off, or no page with two
cars, the prop is empty and the row is not rendered.

**Why "Browse used cars", not "Popular searches".** The row is chosen by stock —
the largest page of each kind of search in turn — not by what buyers search for,
which the site does not measure. "Popular" would claim something the data does
not say.
