export const DEALERS_TEXT = {
  metaTitle: (place: string | undefined, page: number) =>
    `${place ? `Used Car Dealers in ${place}` : 'Used Car Dealers'}${page > 1 ? ` – Page ${page}` : ''}`,
  metaDescription: (place: string | undefined) =>
    `Browse independent used-car dealerships${place ? ` in ${place}` : ''} on Dealers-Drive and explore the cars each one has available. Verified dealerships carry the Dealer Verified badge.`,
  heading: (place: string | undefined) =>
    place ? `Used car dealers in ${place}` : 'Used car dealers',
  intro:
    'Dealerships that complete verification carry the Dealer Verified badge. Verification does not certify every vehicle’s condition or ownership. Enquiries go to the dealership.',
  listName: (place: string | undefined) =>
    place ? `Used car dealers in ${place}` : 'Used car dealers',
} as const;
