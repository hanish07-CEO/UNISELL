import React, { useState } from 'react';
import type { MarketplaceFees, OrderItem, OrderPlatform, ProductItem, StoreFees } from '../types';
import { ORDER_PLATFORMS } from '../lib/orders';
import { profitSummary, readAmount, signedRupees, unitProfit } from '../lib/profit';

interface Props {
  orders: OrderItem[];
  products: ProductItem[];
  fees: StoreFees;
  adSpend: number;
  readOnly: boolean;
  onSaveFees: (fees: StoreFees) => void;
  onSaveCosts: (costs: Record<string, ProductCosts>) => void;
  onUseOwnStore: () => void;
  onAddProduct: () => void;
}
export type ProductCosts = Pick<ProductItem, 'costPrice' | 'packagingCost' | 'gstPercent'>;

const cardCls = 'bg-[#0f1420] border border-white/6 rounded-xl p-5';
const inputCls =
  'w-full min-w-20 bg-[#161d2e] border border-white/10 focus:border-[#c9a84c] rounded-lg px-2.5 py-1.5 text-xs text-[#e8e6e0] text-right outline-none';
const thCls = 'py-2 px-2 font-normal text-right';
const saveCls =
  'px-5 py-2 rounded-lg text-xs font-bold text-[#090d18] bg-[#c9a84c] hover:bg-[#e8c97a] border-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
const tone = (n: number) => (n < 0 ? 'text-[#f56565]' : 'text-[#3ecf8e]');

const FEE_FIELDS: { key: keyof MarketplaceFees; label: string; max: number }[] = [
  { key: 'commission', label: 'Commission %', max: 100 },
  { key: 'fixed', label: 'Fixed fee ₹', max: 100_000 },
  { key: 'shipping', label: 'Shipping ₹', max: 100_000 },
  { key: 'returnShipping', label: 'Return shipping ₹', max: 100_000 },
];
const COST_FIELDS: { key: keyof ProductCosts; label: string; max: number }[] = [
  { key: 'costPrice', label: 'Cost of 1 piece ₹', max: 10_000_000 },
  { key: 'packagingCost', label: 'Packing ₹', max: 100_000 },
  { key: 'gstPercent', label: 'GST in price %', max: 100 },
];

/** Typed text by row, so half-typed numbers never touch the saved store. */
type Draft = Record<string, string>;

const FeesForm: React.FC<{ fees: StoreFees; onSave: Props['onSaveFees'] }> = ({ fees, onSave }) => {
  const [draft, setDraft] = useState<Draft>({});
  const [error, setError] = useState('');
  const text = (p: OrderPlatform, k: keyof MarketplaceFees) => draft[`${p}.${k}`] ?? (fees[p] ? String(fees[p]![k]) : '');

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const next: StoreFees = {};
    for (const { name } of ORDER_PLATFORMS) {
      const values = FEE_FIELDS.map((f) => readAmount(text(name, f.key), f.max));
      const bad = values.indexOf(null);
      if (bad >= 0) return setError(`Check ${FEE_FIELDS[bad].label} for ${name}.`);
      // A marketplace left completely blank counts as "not filled in", not as free.
      if (values.every((v) => v === undefined)) continue;
      const [commission, fixed, shipping, returnShipping] = values.map((v) => v ?? 0);
      next[name] = { commission, fixed, shipping, returnShipping };
    }
    setError('');
    setDraft({});
    onSave(next);
  };

  return (
    <form onSubmit={save} className={cardCls}>
      <h3 className="text-sm font-semibold text-[#e8e6e0] m-0">What each marketplace charges you</h3>
      <p className="text-xs text-[#a8aab8] mt-1 mb-3">
        Per order. Copy these from your seller account, since they change by category. Include GST on the fees unless you
        claim it back. Leave a row blank if you don't sell there, and use 0 for anything that's free.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-xs border-collapse">
          <thead>
            <tr className="text-[#a8aab8] border-b border-white/6">
              <th className="py-2 px-2 font-normal text-left">Marketplace</th>
              {FEE_FIELDS.map((f) => <th key={f.key} className={thCls}>{f.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {ORDER_PLATFORMS.map((p) => (
              <tr key={p.name}>
                <td className="py-1.5 px-2 font-medium" style={{ color: p.color }}>{p.name}</td>
                {FEE_FIELDS.map((f) => (
                  <td key={f.key} className="py-1.5 px-2">
                    <input
                      aria-label={`${p.name} ${f.label}`}
                      inputMode="decimal"
                      className={inputCls}
                      value={text(p.name, f.key)}
                      onChange={(e) => setDraft({ ...draft, [`${p.name}.${f.key}`]: e.target.value })}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {error && <div role="alert" className="text-xs text-[#f56565] mt-2">{error}</div>}
      <div className="flex justify-end mt-3">
        <button type="submit" className={saveCls} disabled={!Object.keys(draft).length}>Save fees</button>
      </div>
    </form>
  );
};

const CostsForm: React.FC<{ products: ProductItem[]; onSave: Props['onSaveCosts'] }> = ({ products, onSave }) => {
  const [draft, setDraft] = useState<Draft>({});
  const [error, setError] = useState('');
  const text = (p: ProductItem, k: keyof ProductCosts) => draft[`${p.id}.${k}`] ?? (p[k] === undefined ? '' : String(p[k]));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, ProductCosts> = {};
    for (const p of products) {
      if (!COST_FIELDS.some((f) => `${p.id}.${f.key}` in draft)) continue;
      const costs: ProductCosts = {};
      for (const f of COST_FIELDS) {
        const v = readAmount(text(p, f.key), f.max);
        if (v === null) return setError(`Check ${f.label} for ${p.name}.`);
        costs[f.key] = v;
      }
      next[p.id] = costs;
    }
    setError('');
    setDraft({});
    onSave(next);
  };

  return (
    <form onSubmit={save} className={cardCls}>
      <h3 className="text-sm font-semibold text-[#e8e6e0] m-0">What each product costs you</h3>
      <p className="text-xs text-[#a8aab8] mt-1 mb-3">
        If your selling price includes GST, add the rate so it isn't counted as profit. Changing a cost updates past
        orders too.
      </p>
      <div className="overflow-auto max-h-96">
        <table className="w-full min-w-[520px] text-xs border-collapse">
          <thead>
            <tr className="text-[#a8aab8] border-b border-white/6">
              <th className="py-2 px-2 font-normal text-left">Product</th>
              {COST_FIELDS.map((f) => <th key={f.key} className={thCls}>{f.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td className="py-1.5 px-2">
                  {p.name}
                  <div className="text-[#a8aab8]">Sells at ₹{p.price.toLocaleString('en-IN')}</div>
                </td>
                {COST_FIELDS.map((f) => (
                  <td key={f.key} className="py-1.5 px-2">
                    <input
                      aria-label={`${p.name} ${f.label}`}
                      inputMode="decimal"
                      className={inputCls}
                      value={text(p, f.key)}
                      onChange={(e) => setDraft({ ...draft, [`${p.id}.${f.key}`]: e.target.value })}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {error && <div role="alert" className="text-xs text-[#f56565] mt-2">{error}</div>}
      <div className="flex justify-end mt-3">
        <button type="submit" className={saveCls} disabled={!Object.keys(draft).length}>Save costs</button>
      </div>
    </form>
  );
};

export const ProfitScreen: React.FC<Props> = ({
  orders,
  products,
  fees,
  adSpend,
  readOnly,
  onSaveFees,
  onSaveCosts,
  onUseOwnStore,
  onAddProduct,
}) => {
  if (readOnly || !products.length) {
    return (
      <div className={`${cardCls} text-center py-12 unisell-fade-up`}>
        <p className="text-sm text-[#a8aab8] mb-4">
          {readOnly
            ? 'Profit is worked out from your own costs and orders, so it only runs in your own store.'
            : 'Add a product first, then fill in what it costs you.'}
        </p>
        <button type="button" className={saveCls} onClick={readOnly ? onUseOwnStore : onAddProduct}>
          {readOnly ? 'Use my own store' : 'Add a product'}
        </button>
      </div>
    );
  }

  const s = profitSummary(orders, products, fees, adSpend);
  const priced = products.filter((p) => p.costPrice !== undefined);
  const activeFees = ORDER_PLATFORMS.filter((p) => fees[p.name]);
  const ready = priced.length > 0 && activeFees.length > 0;
  const kpis = [
    { label: adSpend > 0 ? 'Profit after ads' : 'Profit', value: s.counted ? signedRupees(s.profit) : '—', cls: s.counted ? tone(s.profit) : 'text-[#c9a84c]' },
    { label: 'Profit margin', value: s.margin === null ? '—' : `${s.margin}%`, cls: s.margin === null ? 'text-[#c9a84c]' : tone(s.margin) },
    { label: 'Lost on returns', value: s.counted ? signedRupees(s.returnLoss) : '—', cls: s.returnLoss > 0 ? 'text-[#f56565]' : 'text-[#c9a84c]' },
    { label: 'Spent on ads', value: signedRupees(adSpend), cls: 'text-[#c9a84c]' },
  ];

  return (
    <div className="unisell-fade-up space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className={cardCls}>
            <div className="text-xs text-[#a8aab8]">{k.label}</div>
            <div className={`text-2xl sm:text-3xl font-bold font-mono-code mt-1.5 ${k.cls}`}>{k.value}</div>
          </div>
        ))}
      </div>
      {(!ready || s.missing > 0) && (
        <p className="text-xs text-[#f6a623]">
          {!ready
            ? 'Fill in your marketplace fees and product costs below to see your profit.'
            : `${s.missing} order${s.missing === 1 ? " isn't" : "s aren't"} counted, because the product, its cost or that marketplace's fees are missing.`}
        </p>
      )}

      {ready && (
        <div className={`${cardCls} overflow-x-auto`}>
          <h3 className="text-sm font-semibold text-[#e8e6e0] m-0">Profit on one piece at today's price</h3>
          <table className="w-full text-xs border-collapse mt-3">
            <thead>
              <tr className="text-[#a8aab8] border-b border-white/6">
                <th className="py-2 px-2 font-normal text-left">Product</th>
                {activeFees.map((p) => <th key={p.name} className={thCls} style={{ color: p.color }}>{p.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {priced.map((p) => (
                <tr key={p.id} className="border-b border-white/[0.03]">
                  <td className="py-2.5 px-2">{p.name}</td>
                  {activeFees.map((m) => {
                    const n = unitProfit(p, m.name, fees) ?? 0;
                    return <td key={m.name} className={`py-2.5 px-2 text-right font-mono-code ${tone(n)}`}>{signedRupees(n)}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {s.products.length > 0 && (
        <div className={`${cardCls} overflow-x-auto`}>
          <h3 className="text-sm font-semibold text-[#e8e6e0] m-0">Profit from your orders</h3>
          <table className="w-full min-w-[480px] text-xs border-collapse mt-3">
            <thead>
              <tr className="text-[#a8aab8] border-b border-white/6">
                <th className="py-2 px-2 font-normal text-left">Product</th>
                <th className={thCls}>Pieces sold</th>
                <th className={thCls}>Returned orders</th>
                <th className={thCls}>Sales</th>
                <th className={thCls}>Profit</th>
              </tr>
            </thead>
            <tbody>
              {s.products.map((r) => (
                <tr key={r.product.id} className="border-b border-white/[0.03]">
                  <td className="py-2.5 px-2">{r.product.name}</td>
                  <td className="py-2.5 px-2 text-right font-mono-code">{r.units}</td>
                  <td className="py-2.5 px-2 text-right font-mono-code">{r.returns}</td>
                  <td className="py-2.5 px-2 text-right font-mono-code">{signedRupees(r.sales)}</td>
                  <td className={`py-2.5 px-2 text-right font-mono-code ${tone(r.profit)}`}>{signedRupees(r.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FeesForm fees={fees} onSave={onSaveFees} />
      <CostsForm products={products} onSave={onSaveCosts} />
      <p className="text-xs text-[#a8aab8] m-0">
        A return counts packing, shipping and return shipping as a loss, and assumes the item comes back fit to sell. Ad
        spend comes from the Ads page. Rent and income tax aren't included, so treat this as an estimate and not your final accounts.
      </p>
    </div>
  );
};
