import type { SocialLink } from '@dealers-drive/contracts';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CustomerFooter } from '@/components/layout/customer-footer';

/**
 * The buyer footer (**R44**).
 *
 * It moved out of `customer-header.test.tsx` when it stopped being four links
 * in a row: a file about a nav bar carrying two assertions about a footer was
 * fine, and carrying a dozen would be a file about neither.
 *
 * What is asserted here is the part a wrong implementation gets wrong quietly:
 * which destinations it claims exist, that an unconfigured social account
 * produces **no link at all** rather than a dead one, and that a support
 * contact the API could not supply is absent rather than rendered as an empty
 * `mailto:`. Nothing here pins a colour, a gap or the width at which the
 * columns stack — that is the sandbox's job.
 */
const SOCIAL: SocialLink[] = [
  { network: 'instagram', label: 'Instagram', href: 'https://instagram.com/dealersdrive' },
  { network: 'youtube', label: 'YouTube', href: 'https://youtube.com/@dealersdrive' },
];

function renderFooter(props: Partial<Parameters<typeof CustomerFooter>[0]> = {}) {
  return render(
    <CustomerFooter
      social={props.social ?? SOCIAL}
      supportEmail={props.supportEmail ?? 'support@dealers-drive.com'}
      supportPhone={props.supportPhone ?? '+914162248890'}
      {...(props.browseLinks ? { browseLinks: props.browseLinks } : {})}
    />,
  );
}

/** Every anchor in one named column, as hrefs. */
function columnHrefs(name: string): (string | null)[] {
  const column = screen.getByRole('navigation', { name });
  return Array.from(column.querySelectorAll('a')).map((link) => link.getAttribute('href'));
}

describe('the sentence the marketplace rests on', () => {
  /**
   * The footer's oldest job, and the reason it is on every public page rather
   * than in a terms document nobody opens: Dealers-Drive verifies who the
   * dealer is, and does not sell the car.
   */
  it('states badge review and dealer responsibility without promising ownership', () => {
    renderFooter();

    expect(
      screen.getByText(/Dealerships that complete verification carry the Dealer Verified badge/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Dealers are responsible for their listings, prices and vehicle documentation/i,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Every vehicle is owned/i)).toBeNull();
  });

  it('says the platform is not a party to the sale', () => {
    renderFooter();

    expect(screen.getByText(/not a party to any sale/i)).toBeInTheDocument();
  });
});

describe('the destinations it claims exist', () => {
  /**
   * **The rule this file exists to hold.** The footer offers exactly what
   * `CustomerHeader` offers and invents nothing — no About, no Terms, no
   * Careers page to fill a column out. A footer link onto a 404 is the product
   * telling a buyer a page exists and then not having it.
   */
  it('offers the two public buyer sections, and not Saved cars (UPD-3)', () => {
    renderFooter();

    expect(columnHrefs('Buy a car')).toEqual(['/cars', '/dealers']);
  });

  /**
   * One door (**R35**), now opening the unified login on its Dealer tab
   * (**R63**) rather than the console, which only redirected to sign-in.
   */
  it('offers one dealer door, at the dealer tab of the login', () => {
    renderFooter();

    expect(columnHrefs('For dealers')).toEqual(['/login?as=dealer']);
  });

  it('invents no page that does not exist', () => {
    renderFooter();

    const routes = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href') ?? '')
      .filter((href) => href.startsWith('/'));

    expect(new Set(routes)).toEqual(
      new Set([
        '/cars',
        '/dealers',
        '/login?as=dealer',
        '/contact',
        '/terms',
        '/privacy',
        '/credits-and-refunds',
      ]),
    );
  });
});

describe('the social row', () => {
  it('renders one labelled link per configured network', () => {
    renderFooter();
    const row = screen.getByRole('navigation', { name: /social media/i });

    expect(within(row).getByRole('link', { name: /on Instagram/i })).toHaveAttribute(
      'href',
      'https://instagram.com/dealersdrive',
    );
    expect(within(row).getAllByRole('link')).toHaveLength(2);
  });

  /**
   * The important half. A fresh deployment has published no accounts, and a
   * hard-coded default would link a buyer to a platform's own homepage — which
   * is worse than an absent row, not better.
   */
  it('disappears entirely when nothing is configured', () => {
    renderFooter({ social: [] });

    expect(screen.queryByRole('navigation', { name: /social media/i })).not.toBeInTheDocument();
  });

  /**
   * These are the only outbound links on a buyer page, and the referring URL
   * can carry a search a buyer ran.
   */
  it('opens outbound links without leaking the page they came from', () => {
    renderFooter();

    for (const link of within(
      screen.getByRole('navigation', { name: /social media/i }),
    ).getAllByRole('link')) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
      expect(link.getAttribute('rel')).toContain('noreferrer');
    }
  });
});

describe('the support contacts', () => {
  /**
   * The revamp's Contact & support page (`/contact`) is the Support column's
   * first entry; the address and number the API supplied still follow it.
   */
  it('links the contact page, then the address and the number the API supplied', () => {
    renderFooter();

    expect(columnHrefs('Support')).toEqual([
      '/contact',
      'mailto:support@dealers-drive.com',
      'tel:+914162248890',
    ]);
  });

  /**
   * `NO_PUBLIC_CONFIG` — what the layout degrades to when the API cannot be
   * reached. An empty `mailto:` is a link that opens a blank draft, which is
   * worse than no link: it looks like the product working.
   */
  it('omits a contact the API could not supply, rather than linking nothing', () => {
    renderFooter({ supportEmail: '', supportPhone: '' });

    expect(columnHrefs('Support')).toEqual(['/contact']);
  });

  it('shows a number exactly as an operator typed it in /admin/config, and dials its digits', () => {
    renderFooter({ supportPhone: '044-2345-6789' });

    expect(screen.getByRole('link', { name: '044-2345-6789' })).toHaveAttribute(
      'href',
      'tel:04423456789',
    );
  });

  it('shows the number grouped for reading, and dials it unformatted (BUG-107)', () => {
    renderFooter();

    expect(screen.getByRole('link', { name: '+91 41622 48890' })).toHaveAttribute(
      'href',
      'tel:+914162248890',
    );
  });
});

describe('browse used cars (the landing-page row)', () => {
  it('lists the landing pages it is given, as plain links under their own heading', () => {
    renderFooter({
      browseLinks: [
        { href: '/cars?district=vellore', label: 'Used Cars in Vellore' },
        { href: '/used-cars/arcot/diesel', label: 'Used Diesel Cars in Arcot' },
      ],
    });
    expect(columnHrefs('Browse used cars')).toEqual([
      '/cars?district=vellore',
      '/used-cars/arcot/diesel',
    ]);
    expect(screen.getByRole('link', { name: 'Used Diesel Cars in Arcot' })).toBeInTheDocument();
  });

  it('is absent when there is nothing to list — the switch is off, or no page has two cars', () => {
    renderFooter();
    expect(screen.queryByRole('navigation', { name: 'Browse used cars' })).toBeNull();
    renderFooter({ browseLinks: [] });
    expect(screen.queryByRole('navigation', { name: 'Browse used cars' })).toBeNull();
  });
});
