import type { CampaignItem } from '../types';

export const AD_PLATFORMS: { name: CampaignItem['platform']; color: string }[] = [
  { name: 'Amazon', color: '#ff9900' },
  { name: 'Flipkart', color: '#2874f0' },
  { name: 'Meesho', color: '#e94560' },
  { name: 'ONDC', color: '#3ecf8e' },
  { name: 'Meta Ads', color: '#f6a623' },
  { name: 'Google Ads', color: '#a8aab8' },
];

/** Keeps only ads the seller typed in. Older "campaigns" had a made-up revenue figure, so they're left out. */
export function cleanAds(raw: unknown): CampaignItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (a): a is CampaignItem =>
      !!a && typeof a === 'object' && typeof a.id === 'string' && typeof a.spend === 'number' && !('spendK' in a)
  );
}

export function adTotals(ads: CampaignItem[]) {
  const spend = ads.reduce((t, a) => t + a.spend, 0);
  // Only compare spend with sales for ads where the seller filled in both.
  const known = ads.filter((a) => a.sales !== undefined);
  const sales = known.reduce((t, a) => t + (a.sales ?? 0), 0);
  const knownSpend = known.reduce((t, a) => t + a.spend, 0);
  return { spend, sales, perRupee: knownSpend > 0 ? sales / knownSpend : null };
}

/**
 * Estimated money left from an ad: what its sales earned after product costs and fees, minus the ad itself.
 * `margin` is the seller's usual profit margin before ads, in percent.
 */
export function adResult(ad: CampaignItem, margin: number | null): number | null {
  if (ad.sales === undefined) return null;
  // With no sales the whole spend is lost, whatever the margin is.
  if (ad.sales === 0) return -ad.spend;
  return margin === null ? null : (ad.sales * margin) / 100 - ad.spend;
}
