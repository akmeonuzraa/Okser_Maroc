/**
 * Mock data layer.
 *
 * Step 2/3 replaces the body of these getters with Supabase queries
 * (same signatures, so the components do not change).
 */

export type JobOffer = {
  id: string;
  title: string;
  location: string;
  /** Display date, dd/mm/yyyy (matches the original site's date-badge) */
  date: string;
  description: string;
  status: 'draft' | 'open' | 'closed';
};

/** Single offer carried over from the original static site (29/07/2019). */
export const mockOffers: JobOffer[] = [
  {
    id: '1',
    title:
      'Relations clients / Chargé de relations clientèle / Services aux Entreprises',
    location: 'Agadir et région',
    date: '29/07/2019',
    description:
      "Offre d'emploi à Agadir et en région : relations clients et chargé de relations clientèle au sein du pôle Services aux Entreprises d'OKSER MAROC.",
    status: 'open',
  },
];

/** All published offers (public list at /offres). */
export function getOffers(): JobOffer[] {
  return mockOffers.filter((o) => o.status === 'open');
}

/** Single offer by id, or undefined. */
export function getOffer(id: string): JobOffer | undefined {
  return mockOffers.find((o) => o.id === id);
}
