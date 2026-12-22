import type { OrderItem, OrderPlatform, OrderStatus, ProductItem } from '../types';
import { dayKey, unitsHeld } from './orders';

// Reads order reports in the browser. Only the fields below are kept: customer names,
// phone numbers and addresses in the file are never stored or sent anywhere.

export interface ReportRow {
  /** Identifies one line of one order, so importing the same file twice never doubles it. */
  lineId: string;
  orderId: string;
  sku: string;
  title: string;
  quantity: number;
  /** Null when the report doesn't give a price. */
  amount: number | null;
  status: OrderStatus;
  date: string;
}
export interface ParsedReport {
  platform: OrderPlatform;
  rows: ReportRow[];
  skipped: string[];
  unknownStatuses: string[];
}

export const MAX_REPORT_MB = 10;
/** One store is one Firestore document, which can't go past 1 MB. */
const MAX_STORE_BYTES = 850_000;

export async function readReportFile(file: File): Promise<string> {
  if (file.size > MAX_REPORT_MB * 1024 * 1024) {
    throw new Error(`That file is over ${MAX_REPORT_MB} MB. Download a shorter date range and try again.`);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if ((bytes[0] === 0x50 && bytes[1] === 0x4b) || (bytes[0] === 0xd0 && bytes[1] === 0xcf)) {
    throw new Error('That\'s an Excel file. Open it, choose "Save as" and pick CSV, then upload the CSV.');
  }
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

export function parseTable(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '');
  const head = src.split(/\r?\n/).slice(0, 20).join('\n');
  const count = (c: string) => head.split(c).length;
  const tab = count('\t') > 5 && count('\t') >= count(',');
  const sep = tab ? '\t' : count(';') > count(',') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '' && !tab) quoted = true; // Amazon's tab files don't use quoting
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim()));
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

type Field = 'orderId' | 'itemId' | 'sku' | 'title' | 'quantity' | 'amount' | 'status' | 'date';
const COLUMNS: Record<'Amazon' | 'Flipkart' | 'Meesho', Record<Field, string[]>> = {
  Amazon: {
    orderId: ['amazonorderid', 'orderid'],
    itemId: [], // only in some Amazon reports, so it can't be used to match between them
    sku: ['sku'],
    title: ['productname'],
    quantity: ['quantity', 'quantitypurchased'],
    amount: ['itemprice'],
    status: ['orderstatus'],
    date: ['purchasedate'],
  },
  Flipkart: {
    orderId: ['orderid'],
    itemId: ['orderitemid'],
    sku: ['sku'],
    title: ['producttitle', 'product', 'productname'],
    quantity: ['quantity', 'itemquantity'],
    amount: ['finalinvoiceamount', 'invoiceamount', 'priceafterdiscount', 'totalprice', 'sellingpriceperitem'],
    status: ['orderstate', 'eventsubtype', 'eventtype', 'orderstatus', 'orderitemstatus'],
    date: ['orderedon', 'orderdate'],
  },
  Meesho: {
    orderId: ['suborderno', 'subordernumber', 'suborderid'],
    itemId: ['suborderno', 'subordernumber', 'suborderid'],
    sku: ['sku', 'suppliersku'],
    title: ['productname'],
    quantity: ['quantity'],
    amount: ['supplierdiscountedprice', 'saleamount', 'supplierlistedprice'],
    status: ['reasonforcreditentry', 'orderstatus', 'liveorderstatus'],
    date: ['orderdate'],
  },
};

function detect(headers: string[]): keyof typeof COLUMNS | null {
  const has = (h: string) => headers.includes(h);
  if (has('amazonorderid') || (has('orderid') && has('quantitypurchased'))) return 'Amazon';
  if (COLUMNS.Meesho.orderId.some(has)) return 'Meesho';
  if (has('orderitemid') && has('orderid')) return 'Flipkart';
  return null;
}

/** Returns null for wording we don't recognise. */
export function readStatus(raw: string): OrderStatus | null {
  const s = raw.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return 'Pending';
  if (/return cancel/.test(s)) return 'Delivered';
  if (/cancel|unfulfillable/.test(s)) return 'Cancelled';
  if (/return|\brto\b|rejected|undeliver|lost|damaged/.test(s)) return 'Returned';
  if (/unshipped|not shipped|ready to|pending dispatch|to ship/.test(s)) return 'Pending';
  if (/deliver/.test(s) && !/out for|out of/.test(s)) return 'Delivered';
  if (/shipped|dispatch|transit|picked up|out for|out of|hand ?over|\bsale\b/.test(s)) return 'In Transit';
  if (/pending|approved|packed|packing|label|hold|new|created|confirmed|unfulfilled|processing/.test(s)) return 'Pending';
  return null;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Gives YYYY-MM-DD in the seller's own time zone, or '' when the date can't be read. */
export function readDate(raw: string): string {
  const s = raw.trim();
  const make = (y: number, m: number, d: number) => {
    const year = y < 100 ? 2000 + y : y;
    const date = new Date(year, m - 1, d);
    return date.getMonth() === m - 1 && date.getDate() === d ? dayKey(date) : '';
  };
  if (/^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$/.test(s)) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? '' : dayKey(d);
  }
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return make(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/);
  // Indian reports write the day first; swap only when that's impossible.
  if (m) return +m[2] > 12 ? make(+m[3], +m[1], +m[2]) : make(+m[3], +m[2], +m[1]);
  m = s.match(/^(\d{1,2})[ -]([a-z]{3})[a-z]*[ ,-]+(\d{4}|\d{2})\b/i);
  if (m) return make(+m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]);
  m = s.match(/^(?:[a-z]{3,9},? )?([a-z]{3})[a-z]* (\d{1,2}),? (\d{4})\b/i);
  if (m) return make(+m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2]);
  return '';
}

function readMoney(raw: string): number | null {
  const s = raw.replace(/[₹,\s]|rs\.?|inr/gi, '');
  if (!s) return null;
  const n = Math.abs(Number(s));
  return Number.isFinite(n) ? n : null;
}

// Orders only move forward, so an older file can't undo a newer status.
const RANK: Record<OrderStatus, number> = { Pending: 0, 'In Transit': 1, Delivered: 2, Returned: 3, Cancelled: 4 };
function laterStatus(a: OrderStatus, b: OrderStatus): OrderStatus {
  if (a === 'Delivered' && b === 'Cancelled') return a;
  return RANK[b] > RANK[a] ? b : a;
}

export function parseReport(text: string, now = new Date()): ParsedReport {
  const table = parseTable(text);
  let platform: keyof typeof COLUMNS | null = null;
  let headerAt = -1;
  for (let i = 0; i < Math.min(20, table.length) && !platform; i++) {
    platform = detect(table[i].map(norm));
    headerAt = i;
  }
  if (!platform) {
    throw new Error("This doesn't look like an Amazon, Flipkart or Meesho order report. Upload the file exactly as you downloaded it.");
  }
  const headers = table[headerAt].map(norm);
  const at = {} as Record<Field, number>;
  for (const field of Object.keys(COLUMNS[platform]) as Field[]) {
    const names = COLUMNS[platform][field];
    const exact = names.map((n) => headers.indexOf(n)).find((i) => i >= 0);
    // Some headers carry a note, like "Supplier Discounted Price (Incl GST and Commission)".
    const loose = names.map((n) => (n.length > 9 ? headers.findIndex((h) => h.startsWith(n)) : -1)).find((i) => i >= 0);
    at[field] = exact ?? loose ?? -1;
  }
  const missing = (['orderId', 'quantity', 'date'] as Field[]).filter((f) => at[f] < 0);
  if (missing.length) {
    const label: Partial<Record<Field, string>> = { orderId: 'order ID', quantity: 'quantity', date: 'order date' };
    throw new Error(`This ${platform} file has no ${missing.map((f) => label[f]).join(' or ')} column, so I can't read orders from it.`);
  }

  const perItem = headers[at.amount] === 'sellingpriceperitem';
  const today = dayKey(now);
  const lines = new Map<string, ReportRow>();
  const skipped: string[] = [];
  const unknown = new Set<string>();
  table.slice(headerAt + 1).forEach((cells, i) => {
    const get = (f: Field) => (at[f] < 0 ? '' : (cells[at[f]] ?? '').trim());
    const cleanId = (v: string) => v.replace(/^[='"`]+|["'`]+$/g, '').replace(/^OI:/i, '').trim();
    const orderId = cleanId(get('orderId'));
    const itemId = cleanId(get('itemId'));
    const rowNo = headerAt + i + 2;
    if (!orderId) return void skipped.push(`Row ${rowNo}: no order ID`);
    if (/^\d(\.\d+)?e\+\d+$/i.test(orderId) || /^\d(\.\d+)?e\+\d+$/i.test(itemId)) {
      throw new Error('Excel has shortened the order numbers in this file (like 4.33E+17). Download it again and upload it without opening it in Excel.');
    }
    const quantity = Number(get('quantity').replace(/,/g, '') || 0);
    const date = readDate(get('date'));
    const status = readStatus(get('status'));
    if (!date) return void skipped.push(`Row ${rowNo}: couldn't read the date "${get('date').slice(0, 30)}"`);
    if (date > today) return void skipped.push(`Row ${rowNo}: the date is in the future`);
    if (!Number.isInteger(quantity) || quantity < 0) return void skipped.push(`Row ${rowNo}: couldn't read the quantity`);
    // Amazon writes 0 units for cancelled orders.
    if (quantity === 0 && status !== 'Cancelled') return void skipped.push(`Row ${rowNo}: quantity is 0`);
    if (!status) unknown.add(get('status').slice(0, 40));
    const sku = cleanId(get('sku')).replace(/^SKU:/i, '').slice(0, 80);
    const price = readMoney(get('amount'));
    const row: ReportRow = {
      lineId: itemId || `${orderId}|${sku.toLowerCase()}`,
      orderId,
      sku,
      title: get('title').slice(0, 120),
      quantity,
      amount: price !== null && perItem ? price * quantity : price,
      status: status ?? 'Pending',
      date,
    };
    const seen = lines.get(row.lineId);
    if (!seen) return void lines.set(row.lineId, row);
    seen.status = laterStatus(seen.status, row.status);
    // Same item ID again means an update (a sale, then its return). Without item IDs it's another unit.
    if (!itemId) {
      seen.quantity += row.quantity;
      seen.amount = seen.amount === null ? row.amount : seen.amount + (row.amount ?? 0);
    }
  });
  return { platform, rows: [...lines.values()], skipped, unknownStatuses: [...unknown] };
}

/** Matches a marketplace SKU to a product, including the size SKUs that UniSell's own export files create. */
export function findProduct(sku: string, products: ProductItem[]): ProductItem | undefined {
  const want = sku.trim().toLowerCase();
  if (!want) return undefined;
  return (
    products.find((p) => p.sku.trim().toLowerCase() === want) ||
    products.find((p) => p.skuAliases?.includes(want)) ||
    products.find((p) =>
      p.details?.sizes?.some((s) => `${p.sku}-${s.replace(/\s+/g, '')}`.toLowerCase() === want)
    )
  );
}

export interface ImportPlan {
  orders: OrderItem[];
  products: ProductItem[];
  added: OrderItem[];
  updated: number;
  unchanged: number;
  /** Orders in the file with no price; the product's own price was used when known. */
  noPrice: number;
  unmatched: { sku: string; title: string; count: number }[];
  shortages: { name: string; units: number }[];
  tooBig: boolean;
}

/** Works out what an import would do, without changing anything. */
export function planImport(
  report: ParsedReport,
  orders: OrderItem[],
  products: ProductItem[],
  /** Marketplace SKU (lower case) to product ID, picked by the seller in the preview. */
  links: Record<string, string>,
  /** Orders placed on or after this day lower the stock. */
  stockFrom: string
): ImportPlan {
  const linked = products.map((p) => {
    const extra = Object.keys(links).filter((sku) => links[sku] === p.id);
    return extra.length ? { ...p, skuAliases: [...new Set([...(p.skuAliases ?? []), ...extra])] } : p;
  });
  const stock = new Map(linked.map((p) => [p.id, p.stock]));
  const next = [...orders];
  const byLine = new Map<string, number>();
  next.forEach((o, i) => o.lineId && byLine.set(`${o.platform}|${o.lineId}`, i));
  const ids = new Set(next.map((o) => o.id));
  const unmatched = new Map<string, { sku: string; title: string; count: number }>();
  const short = new Map<string, number>();
  const added: OrderItem[] = [];
  let updated = 0;
  let unchanged = 0;
  let noPrice = 0;

  // Moves stock from what `before` held to what `after` needs. A real sale is never refused:
  // if there isn't enough stock, it takes what's there and reports the gap.
  const settle = (before: OrderItem | null, after: OrderItem): OrderItem => {
    const id = after.productId;
    if (!id || !stock.has(id)) return after;
    const free = (stock.get(id) ?? 0) + (before ? unitsHeld(before) : 0);
    const need = unitsHeld(after);
    const take = Math.min(need, free);
    stock.set(id, free - take);
    if (take === need) return after;
    short.set(id, (short.get(id) ?? 0) + need - take);
    return { ...after, stockTaken: take };
  };

  for (const row of report.rows) {
    const product = findProduct(row.sku, linked);
    const key = row.sku.toLowerCase();
    if (!product && row.sku) {
      const u = unmatched.get(key) ?? { sku: row.sku, title: row.title, count: 0 };
      u.count++;
      unmatched.set(key, u);
    }
    if (row.amount === null && row.status !== 'Cancelled') noPrice++;
    const guess = product ? product.price * row.quantity : 0;

    let index = byLine.get(`${report.platform}|${row.lineId}`) ?? -1;
    if (index < 0) {
      // The seller may have typed this order in by hand already.
      index = next.findIndex(
        (o) =>
          !o.lineId &&
          o.platform === report.platform &&
          o.id === row.orderId &&
          (!o.productId || o.productId === product?.id)
      );
    }
    if (index >= 0) {
      const before = next[index];
      const after: OrderItem = { ...before, lineId: row.lineId, status: laterStatus(before.status, row.status) };
      if (before.priceEstimated && row.amount !== null) {
        after.amount = row.amount;
        delete after.priceEstimated;
      }
      if (!before.productId && product) {
        Object.assign(after, {
          productId: product.id,
          productName: product.name,
          category: product.category,
          takesStock: row.date >= stockFrom,
        });
        if (before.priceEstimated && row.amount === null) after.amount = guess;
      }
      const changed =
        after.status !== before.status || after.amount !== before.amount || after.productId !== before.productId;
      next[index] = changed ? settle(before, after) : after;
      byLine.set(`${report.platform}|${row.lineId}`, index);
      if (changed) updated++;
      else unchanged++;
      continue;
    }

    let id = row.orderId;
    if (ids.has(id)) id = `${row.orderId} / ${row.sku || 'item'}`;
    for (let n = 2; ids.has(id); n++) id = `${row.orderId} / ${row.sku || 'item'} ${n}`;
    ids.add(id);
    const order = settle(null, {
      id,
      lineId: row.lineId,
      productName: product?.name || row.title || row.sku || 'Unknown product',
      platform: report.platform,
      amount: row.amount ?? guess,
      ...(row.amount === null ? { priceEstimated: true } : {}),
      status: row.status,
      date: row.date,
      quantity: row.quantity,
      ...(product ? { productId: product.id, category: product.category } : {}),
      takesStock: !!product && row.date >= stockFrom,
    });
    byLine.set(`${report.platform}|${row.lineId}`, next.length);
    next.push(order);
    added.push(order);
  }

  const outProducts = linked.map((p) => (stock.get(p.id) === p.stock ? p : { ...p, stock: stock.get(p.id) ?? p.stock }));
  next.sort((a, b) => b.date.localeCompare(a.date));
  return {
    orders: next,
    products: outProducts,
    added,
    updated,
    unchanged,
    noPrice,
    unmatched: [...unmatched.values()].sort((a, b) => b.count - a.count),
    shortages: [...short].map(([id, units]) => ({ name: linked.find((p) => p.id === id)?.name ?? '', units })),
    tooBig: new TextEncoder().encode(JSON.stringify([next, outProducts])).length > MAX_STORE_BYTES,
  };
}

/** Stock already counted up to here, so a first import doesn't empty the shelves for old orders. */
export function defaultStockFrom(orders: OrderItem[], now = new Date()): string {
  const latest = orders.reduce((d, o) => (o.takesStock && o.date > d ? o.date : d), '');
  return latest || dayKey(now);
}
