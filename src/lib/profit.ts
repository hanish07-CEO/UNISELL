import type { AlertItem, MarketplaceFees, OrderItem, OrderPlatform, ProductItem, StoreFees } from '../types';
import { ORDER_PLATFORMS } from './orders';

const PLATFORM_FOR_CODE: Record<string, OrderPlatform> = { A: 'Amazon', F: 'Flipkart', M: 'Meesho', O: 'ONDC' };

/** Reads a typed number. Blank gives undefined, anything invalid gives null. */
export function readAmount(text: string, max = 10_000_000): number | undefined | null {
  if (!text.trim()) return undefined;
  const n = Number(text.replace(/[₹,%\s]/g, ''));
  return Number.isFinite(n) && n >= 0 && n <= max ? n : null;
}

/** GST that is already inside a price, e.g. ₹5 inside ₹105 at 5%. It goes to the government, not the seller. */
function gstInside(amount: number, rate = 0): number {
  return (amount * rate) / (100 + rate);
}

export interface OrderProfit {
  profit: number;
  /** What the buyer paid. Zero for a return. */
  sales: number;
}

/** Null when the order is cancelled, or a cost it needs hasn't been filled in. */
export function orderProfit(o: OrderItem, product: ProductItem | undefined, fees: StoreFees): OrderProfit | null {
  const fee = fees[o.platform];
  if (o.status === 'Cancelled' || !product || product.costPrice === undefined || !fee) return null;
  const qty = o.quantity || 1;
  const packing = (product.packagingCost ?? 0) * qty;
  // A return: the money and the item come back, but packing and both trips are still paid for.
  if (o.status === 'Returned') {
    return { sales: 0, profit: -(packing + fee.shipping + fee.returnShipping) };
  }
  return {
    sales: o.amount,
    profit:
      o.amount -
      gstInside(o.amount, product.gstPercent) -
      (o.amount * fee.commission) / 100 -
      fee.fixed -
      fee.shipping -
      packing -
      product.costPrice * qty,
  };
}

/** Profit on selling one piece today at the product's current price. */
export function unitProfit(product: ProductItem, platform: OrderPlatform, fees: StoreFees): number | null {
  const one = { platform, status: 'Delivered', amount: product.price, quantity: 1 } as OrderItem;
  return orderProfit(one, product, fees)?.profit ?? null;
}

export interface ProductProfit {
  product: ProductItem;
  units: number;
  returns: number;
  sales: number;
  profit: number;
}

/** `adSpend` comes off the total only, since ad sales are already in the orders. */
export function profitSummary(orders: OrderItem[], products: ProductItem[], fees: StoreFees, adSpend = 0) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const rows = new Map<string, ProductProfit>();
  let sales = 0;
  let profit = 0;
  let returnLoss = 0;
  let counted = 0;
  let missing = 0;
  for (const o of orders) {
    if (o.status === 'Cancelled') continue;
    const product = o.productId ? byId.get(o.productId) : undefined;
    const result = orderProfit(o, product, fees);
    if (!result || !product) {
      missing++;
      continue;
    }
    counted++;
    sales += result.sales;
    profit += result.profit;
    const row = rows.get(product.id) ?? { product, units: 0, returns: 0, sales: 0, profit: 0 };
    if (o.status === 'Returned') {
      returnLoss -= result.profit;
      row.returns++;
    } else row.units += o.quantity || 1;
    row.sales += result.sales;
    row.profit += result.profit;
    rows.set(product.id, row);
  }
  if (counted) profit -= adSpend;
  return {
    sales,
    profit,
    adSpend,
    returnLoss,
    counted,
    missing,
    margin: sales > 0 ? Math.round((profit / sales) * 1000) / 10 : null,
    products: [...rows.values()].sort((a, b) => b.profit - a.profit),
  };
}

export function lossAlerts(products: ProductItem[], fees: StoreFees): AlertItem[] {
  return products.flatMap((p) => {
    const losing = p.platforms
      .map((code) => ({ name: PLATFORM_FOR_CODE[code], profit: unitProfit(p, PLATFORM_FOR_CODE[code], fees) }))
      .filter((x): x is { name: OrderPlatform; profit: number } => x.profit !== null && x.profit < 0);
    if (!losing.length) return [];
    return [
      {
        id: `loss-${p.id}`,
        icon: '📉',
        title: `${p.name} loses money at ₹${p.price.toLocaleString('en-IN')}`,
        description: losing.map((x) => `${x.name}: ${signedRupees(x.profit)} per piece`).join(', '),
        agent: 'Profit check',
        time: 'now',
        borderColor: '#f56565',
      },
    ];
  });
}

export function signedRupees(n: number): string {
  const r = Math.round(n);
  return `${r < 0 ? '−' : ''}₹${Math.abs(r).toLocaleString('en-IN')}`;
}

export function cleanFees(raw: unknown): StoreFees {
  const out: StoreFees = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const { name } of ORDER_PLATFORMS) {
    const f = (raw as Record<string, Partial<MarketplaceFees> | undefined>)[name];
    if (!f) continue;
    const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
    out[name] = { commission: n(f.commission), fixed: n(f.fixed), shipping: n(f.shipping), returnShipping: n(f.returnShipping) };
  }
  return out;
}
