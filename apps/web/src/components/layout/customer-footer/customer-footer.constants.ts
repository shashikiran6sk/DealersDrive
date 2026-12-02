import type { FooterLink } from './customer-footer.types';

export const BUYER_LINKS: FooterLink[] = [
  { href: '/cars', label: 'Buy cars' },
  { href: '/dealers', label: 'Dealer directory' },
];

export const DEALER_LINKS: FooterLink[] = [{ href: '/login?as=dealer', label: 'Dealer login' }];

export const SUPPORT_LINKS: FooterLink[] = [{ href: '/contact', label: 'Contact & support' }];

export const FOOTER_TEXT = {
  legalLabel: 'Legal policies',
  terms: 'Terms & Conditions',
  privacy: 'Privacy Policy',
  creditsPolicy: 'Credits & refunds',
  creditsPolicyHref: '/credits-and-refunds',
  brand: 'Dealers-Drive',
  trust:
    'Dealerships that complete verification carry the Dealer Verified badge. Dealers are responsible for their listings, prices and vehicle documentation.',
  buyColumn: 'Buy a car',
  dealerColumn: 'For dealers',
  supportColumn: 'Support',
  browseRow: 'Browse used cars',
  dealerNote: 'List your cars, then complete verification to earn the Dealer Verified badge.',
  disclaimer: 'A marketplace for independent dealers. Dealers-Drive is not a party to any sale.',
  socialNavLabel: 'Dealers-Drive on social media',
  copyright: (year: number) => `© ${String(year)} Dealers-Drive`,
  socialLinkLabel: (label: string) => `Dealers-Drive on ${label}`,
} as const;
