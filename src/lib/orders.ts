import type { AlertItem, OrderItem, OrderPlatform, OrderStatus, ProductItem } from '../types';

export const ORDER_PLATFORMS: { name: OrderPlatform; color: string }[] = [
  { name: 'Amazon', color: '#ff9900' },
  { name: 'Flipkart', color: '#2874f0' },
  { name: 'Meesho', color: '#e94560' },
  { name: 'ONDC', color: '#3ecf8e' },
];
export const ORDER_STATUSES: OrderStatus[] = ['Pending', 'In Transit', 'Delivered', 'Returned', 'Cancelled'];
export const LOW_STOCK = 10;

const CATEGORY_COLORS = ['#c9a84c', '#4f8ef7', '#3ecf8e', '#f6a623', '#e94560', '#78788c'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Local calendar date as YYYY-MM-DD (never UTC, so late-night IST orders keep their day). */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function daysBefore(now: Date, n: number): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
}
function shortDay(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
export function formatDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : key;
}

export function formatRupees(n: number): string {
  const trim = (v: number) => String(Number(v.toFixed(2)));
  if (n >= 1e7) return `₹${trim(n / 1e7)}Cr`;
  if (n >= 1e5) return `₹${trim(n / 1e5)}L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

/** Cancelled and returned orders don't count as money earned. */
export function countsAsRevenue(o: OrderItem): boolean {
  return o.status !== 'Cancelled' && o.status !== 'Returned';
}

/** Units this order is currently holding out of stock. A return isn't put back automatically: it may be damaged. */
export function unitsHeld(o: OrderItem): number {
  return o.takesStock && o.status !== 'Cancelled' ? (o.stockTaken ?? o.quantity ?? 0) : 0;
}

/** Applies a stock change from replacing `before` with `after`. Returns an error message if stock would go below zero. */
export function moveStock(
  products: ProductItem[],
  before: OrderItem | null,
  after: OrderItem | null
): { products: ProductItem[]; error: string } {
  const productId = (after ?? before)?.productId;
  const change = (before ? unitsHeld(before) : 0) - (after ? unitsHeld(after) : 0);
  const product = products.find((p) => p.id === productId);
  if (!product || change === 0) return { products, error: '' };
  if (product.stock + change < 0) {
    return { products, error: `Only ${product.stock} left in stock for "${product.name}".` };
  }
  return {
    products: products.map((p) => (p.id === productId ? { ...p, stock: p.stock + change } : p)),
    error: '',
  };
}

export interface TrendData {
  labels: string[];
  current: number[];
  previous: number[];
}
export interface PlatformSales {
  labels: string[];
  amazon: number[];
  flipkart: number[];
  meesho: number[];
  ondc: number[];
}

const sum = (orders: OrderItem[]) => orders.reduce((t, o) => t + o.amount, 0);

export function revenueTrend(orders: OrderItem[], period: '7D' | '30D' | '90D', now = new Date()): TrendData {
  const [buckets, size] = period === '7D' ? [7, 1] : period === '30D' ? [6, 5] : [9, 10];
  const earned = orders.filter(countsAsRevenue);
  const total = (from: number, to: number) => {
    const start = dayKey(daysBefore(now, from));
    const end = dayKey(daysBefore(now, to));
    return sum(earned.filter((o) => o.date >= start && o.date <= end));
  };
  const out: TrendData = { labels: [], current: [], previous: [] };
  const span = buckets * size;
  for (let i = 0; i < buckets; i++) {
    const from = span - 1 - i * size;
    const to = from - size + 1;
    out.labels.push(shortDay(daysBefore(now, from)));
    out.current.push(total(from, to));
    out.previous.push(total(from + span, to + span));
  }
  return out;
}

/** Amounts are in thousands of rupees, as the bar chart expects. */
export function platformSales(
  orders: OrderItem[],
  period: 'Monthly' | 'Quarterly' | 'Yearly',
  now = new Date()
): PlatformSales {
  const [count, months] = period === 'Monthly' ? [12, 1] : period === 'Quarterly' ? [4, 3] : [3, 12];
  const thisStart = Math.floor(now.getMonth() / months) * months;
  const earned = orders.filter(countsAsRevenue);
  const out: PlatformSales = { labels: [], amazon: [], flipkart: [], meesho: [], ondc: [] };
  for (let i = count - 1; i >= 0; i--) {
    const start = new Date(now.getFullYear(), thisStart - i * months, 1);
    const from = dayKey(start);
    const until = dayKey(new Date(start.getFullYear(), start.getMonth() + months, 1));
    const inRange = earned.filter((o) => o.date >= from && o.date < until);
    const k = (name: OrderPlatform) => Math.round(sum(inRange.filter((o) => o.platform === name)) / 100) / 10;
    out.labels.push(
      period === 'Monthly'
        ? MONTHS[start.getMonth()]
        : period === 'Quarterly'
          ? `${MONTHS[start.getMonth()]}-${MONTHS[start.getMonth() + 2]}`
          : String(start.getFullYear())
    );
    out.amazon.push(k('Amazon'));
    out.flipkart.push(k('Flipkart'));
    out.meesho.push(k('Meesho'));
    out.ondc.push(k('ONDC'));
  }
  return out;
}

export function storeStats(orders: OrderItem[], products: ProductItem[], now = new Date()) {
  const today = dayKey(now);
  const month = today.slice(0, 7);
  const earned = orders.filter(countsAsRevenue);
  const revenue = sum(earned);
  const pct = (v: number) => (revenue ? Math.round((v / revenue) * 100) : 0);

  const platforms = ORDER_PLATFORMS.map((p) => {
    const value = sum(earned.filter((o) => o.platform === p.name));
    return { ...p, value, pct: pct(value), orders: orders.filter((o) => o.platform === p.name).length };
  });

  const byCategory = new Map<string, number>();
  const byProduct = new Map<string, { name: string; units: number; revenue: number; productId?: string }>();
  for (const o of earned) {
    const category = o.category || 'Others';
    byCategory.set(category, (byCategory.get(category) || 0) + o.amount);
    const key = o.productId || o.productName;
    const row = byProduct.get(key) || { name: o.productName, units: 0, revenue: 0, productId: o.productId };
    row.units += o.quantity || 0;
    row.revenue += o.amount;
    byProduct.set(key, row);
  }
  const sorted = [...byCategory].sort((a, b) => b[1] - a[1]);
  // More than 6 categories: keep the top 5 and group the rest.
  const top = sorted.length > 6 ? sorted.slice(0, 5) : sorted;
  const rest = sorted.slice(top.length).reduce((t, [, v]) => t + v, 0);
  if (rest) top.push(['All other', rest]);

  const delivered = orders.filter((o) => o.status === 'Delivered').length;
  const returned = orders.filter((o) => o.status === 'Returned').length;
  return {
    revenue,
    monthRevenue: sum(earned.filter((o) => o.date.startsWith(month))),
    ordersToday: orders.filter((o) => o.date === today && o.status !== 'Cancelled').length,
    unitsSold: earned.reduce((t, o) => t + (o.quantity || 0), 0),
    returnRate: delivered + returned ? Math.round((returned / (delivered + returned)) * 1000) / 10 : null,
    platforms,
    categories: top.map(([label, value], i) => ({ label, value: pct(value), color: CATEGORY_COLORS[i] })),
    topProducts: [...byProduct.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .map((r) => ({ ...r, emoji: products.find((p) => p.id === r.productId)?.emoji || '📦' })),
  };
}

export function stockAlerts(products: ProductItem[]): AlertItem[] {
  return products
    .filter((p) => p.stock <= LOW_STOCK)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 8)
    .map((p) => ({
      id: `stock-${p.id}`,
      icon: p.stock === 0 ? '⛔' : '⚠️',
      title: p.stock === 0 ? `${p.name} is out of stock` : `${p.name} is running low`,
      description: p.stock === 0 ? 'Restock it before taking more orders.' : `Only ${p.stock} left.`,
      agent: 'Stock check',
      time: 'now',
      borderColor: p.stock === 0 ? '#f56565' : '#f6a623',
    }));
}

export interface StockCover {
  /** Days the stock should last at the recent pace. Null when there's nothing to go on. */
  days: number | null;
  sold: number;
  text: string;
}

/** Works out how long stock should last from the last 30 days of orders. */
export function stockCover(product: ProductItem, orders: OrderItem[], now = new Date()): StockCover {
  if (product.stock === 0) return { days: 0, sold: 0, text: 'Out of stock' };
  const from = dayKey(daysBefore(now, 29));
  const recent = orders.filter((o) => o.productId === product.id && o.status !== 'Cancelled' && o.date >= from);
  const sold = recent.reduce((n, o) => n + (o.quantity || 0), 0);
  if (!sold) return { days: null, sold: 0, text: 'No recent sales' };
  // A product that only just started selling gets judged on its own days, with a week as the least.
  const first = recent.reduce((d, o) => (o.date < d ? o.date : d), dayKey(now));
  let span = 7;
  while (span < 30 && dayKey(daysBefore(now, span - 1)) > first) span++;
  const days = Math.floor(product.stock / (sold / span));
  const text = days < 1 ? 'Less than a day' : days > 60 ? 'Over 2 months' : `About ${days} day${days === 1 ? '' : 's'}`;
  return { days, sold, text };
}
